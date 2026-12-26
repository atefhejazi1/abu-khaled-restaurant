-- T2.3 Function: record an order (design.md section 5, ADR-005, ADR-006)
--
-- Saves the order, its items, and the first history entry in one call, so
-- either all are saved or none.
--
-- p_items is a JSON array of lines:
--   [{"menu_item_id": 1, "quantity": 2, "note": "بدون بصل", "seen_price_agorot": 4500}]
-- seen_price_agorot is the price the customer saw; it is used only to detect
-- a price change, never to compute the total.
--
-- Returns jsonb with an "outcome":
--   created            {order}
--   existing           {order}                   known idempotency key
--   item_unavailable   {menu_item_ids}           hidden or unknown items
--   quantity_exceeded  {menu_item_ids, max_quantity}
--   price_changed      {items: [{menu_item_id, price_agorot}]}
-- where order = {id, order_number, tracking_token, status, total_agorot}.
-- Malformed input (no lines, missing fields, quantity below 1, empty names)
-- raises an exception; the server validates with Zod before calling.

create function public.record_order(
  p_idempotency_key uuid,
  p_customer_first_name text,
  p_customer_family_name text,
  p_customer_phone text,
  p_order_type text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_quantity constant integer := 20;
  v_order public.orders%rowtype;
  v_ids bigint[];
  v_quantities integer[];
  v_notes text[];
  v_seen_prices integer[];
  v_bad_ids bigint[];
  v_price_changes jsonb;
  v_total bigint;
begin
  if p_idempotency_key is null then
    raise exception 'record_order: idempotency key is required';
  end if;

  -- AC4.2: a known key returns the original order and records nothing new,
  -- even if the cart changed since the first attempt (ADR-006).
  select * into v_order
  from public.orders
  where idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'outcome', 'existing',
      'order', jsonb_build_object(
        'id', v_order.id,
        'order_number', v_order.order_number,
        'tracking_token', v_order.tracking_token,
        'status', v_order.status,
        'total_agorot', v_order.total_agorot
      )
    );
  end if;

  -- Parse the lines once, keeping their order.
  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) = 0
  then
    raise exception 'record_order: at least one line is required';
  end if;

  select
    array_agg((e.line ->> 'menu_item_id')::bigint order by e.ord),
    array_agg((e.line ->> 'quantity')::integer order by e.ord),
    array_agg(nullif(btrim(e.line ->> 'note'), '') order by e.ord),
    array_agg((e.line ->> 'seen_price_agorot')::integer order by e.ord)
  into v_ids, v_quantities, v_notes, v_seen_prices
  from jsonb_array_elements(p_items) with ordinality as e (line, ord);

  if array_position(v_ids, null) is not null
    or array_position(v_quantities, null) is not null
    or array_position(v_seen_prices, null) is not null
  then
    raise exception 'record_order: each line needs menu_item_id, quantity, and seen_price_agorot';
  end if;

  if exists (select 1 from unnest(v_quantities) as q (quantity) where q.quantity < 1) then
    raise exception 'record_order: quantity must be at least 1';
  end if;

  -- Lock the ordered menu rows until this call ends, so a price or
  -- availability change cannot slip in between the checks and the insert.
  perform 1
  from public.menu_items as m
  where m.id = any (v_ids)
  order by m.id
  for share;

  -- AC2.3, AC10.1: a hidden or unknown item blocks the order. The customer
  -- is asked to remove it.
  select array_agg(distinct l.menu_item_id order by l.menu_item_id)
  into v_bad_ids
  from unnest(v_ids) as l (menu_item_id)
  left join public.menu_items as m on m.id = l.menu_item_id
  where m.id is null or not m.is_available;

  if v_bad_ids is not null then
    return jsonb_build_object(
      'outcome', 'item_unavailable',
      'menu_item_ids', to_jsonb(v_bad_ids)
    );
  end if;

  -- AC2.2, D15: at most 20 of one item per order, added across lines with
  -- different notes.
  select array_agg(s.menu_item_id order by s.menu_item_id)
  into v_bad_ids
  from (
    select l.menu_item_id
    from unnest(v_ids, v_quantities) as l (menu_item_id, quantity)
    group by l.menu_item_id
    having sum(l.quantity) > c_max_quantity
  ) as s;

  if v_bad_ids is not null then
    return jsonb_build_object(
      'outcome', 'quantity_exceeded',
      'menu_item_ids', to_jsonb(v_bad_ids),
      'max_quantity', c_max_quantity
    );
  end if;

  -- AC2.4, ADR-005: if a price differs from the one the customer saw,
  -- record nothing and return the current prices for the customer to
  -- confirm. The browser then retries with the same key.
  select jsonb_agg(
    jsonb_build_object('menu_item_id', p.id, 'price_agorot', p.price_agorot)
    order by p.id
  )
  into v_price_changes
  from (
    select m.id, m.price_agorot
    from unnest(v_ids, v_seen_prices) as l (menu_item_id, seen_price_agorot)
    join public.menu_items as m on m.id = l.menu_item_id
    group by m.id, m.price_agorot
    having bool_or(l.seen_price_agorot <> m.price_agorot)
  ) as p;

  if v_price_changes is not null then
    return jsonb_build_object(
      'outcome', 'price_changed',
      'items', v_price_changes
    );
  end if;

  -- The total comes from current prices only.
  select sum(m.price_agorot::bigint * l.quantity)
  into v_total
  from unnest(v_ids, v_quantities) as l (menu_item_id, quantity)
  join public.menu_items as m on m.id = l.menu_item_id;

  -- AC4.3: two calls with the same key at the same moment. Both pass the
  -- first check; the unique key lets only one insert through. The other
  -- waits, inserts nothing, and returns the order the first one saved.
  insert into public.orders (
    idempotency_key,
    customer_first_name,
    customer_family_name,
    customer_phone,
    order_type,
    total_agorot
  )
  values (
    p_idempotency_key,
    btrim(p_customer_first_name),
    btrim(p_customer_family_name),
    btrim(p_customer_phone),
    p_order_type,
    v_total
  )
  on conflict (idempotency_key) do nothing
  returning * into v_order;

  if not found then
    select * into v_order
    from public.orders
    where idempotency_key = p_idempotency_key;

    return jsonb_build_object(
      'outcome', 'existing',
      'order', jsonb_build_object(
        'id', v_order.id,
        'order_number', v_order.order_number,
        'tracking_token', v_order.tracking_token,
        'status', v_order.status,
        'total_agorot', v_order.total_agorot
      )
    );
  end if;

  -- Items keep a copy of the name and price at order time (D13, AC11.2).
  insert into public.order_items (
    order_id, menu_item_id, item_name, unit_price_agorot, quantity, note
  )
  select v_order.id, m.id, m.name, m.price_agorot, l.quantity, l.note
  from unnest(v_ids, v_quantities, v_notes)
    with ordinality as l (menu_item_id, quantity, note, ord)
  join public.menu_items as m on m.id = l.menu_item_id
  order by l.ord;

  -- First history entry: placed by the customer, so no account (AC8.5).
  insert into public.order_status_history (order_id, changed_by, status)
  values (v_order.id, null, v_order.status);

  return jsonb_build_object(
    'outcome', 'created',
    'order', jsonb_build_object(
      'id', v_order.id,
      'order_number', v_order.order_number,
      'tracking_token', v_order.tracking_token,
      'status', v_order.status,
      'total_agorot', v_order.total_agorot
    )
  );
end;
$$;

-- New functions are executable by PUBLIC by default. Close that, then allow
-- only the server.
revoke all on function public.record_order(uuid, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.record_order(uuid, text, text, text, text, jsonb)
  to service_role;
