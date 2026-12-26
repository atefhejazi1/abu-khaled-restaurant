-- T2.4 Function: change a status (design.md sections 6 to 8, D24, D33, D42, D44)
--
-- Moves an order one step forward or cancels it, and writes the history
-- entry in the same call.
--
-- The database enforces status and reason rules only. Who may do what
-- (kitchen vs manager, which reasons each role may choose) is checked on the
-- server: lib/domain rules (T3.2) and the access check (T3.11).
--
-- Returns jsonb with an "outcome":
--   changed             {status}   the new status
--   conflict            {status}   the order is no longer in p_expected_status
--   invalid_transition  {status}   the step or reason is not allowed
--   not_found
-- Unknown status or reason codes, or a missing p_changed_by, raise an
-- exception.

create function public.change_order_status(
  p_order_id bigint,
  p_expected_status text,
  p_new_status text,
  p_cancel_reason text,
  p_changed_by uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed boolean;
  v_status text;
begin
  if p_order_id is null or p_changed_by is null then
    raise exception 'change_order_status: order id and changed_by are required';
  end if;

  if p_expected_status is null
    or p_expected_status not in ('new', 'preparing', 'ready', 'delivered', 'cancelled')
    or p_new_status is null
    or p_new_status not in ('new', 'preparing', 'ready', 'delivered', 'cancelled')
  then
    raise exception 'change_order_status: unknown status';
  end if;

  if p_cancel_reason is not null and p_cancel_reason not in (
    'item_unavailable', 'customer_request', 'restaurant_closed',
    'fake_order', 'no_show'
  ) then
    raise exception 'change_order_status: unknown cancel reason';
  end if;

  if p_new_status = 'cancelled' then
    -- AC9.2: a reason is always required. Each reason has its own start
    -- statuses (design.md section 7, D33, D44).
    v_allowed := case p_cancel_reason
      when 'item_unavailable'  then p_expected_status in ('new', 'preparing')
      when 'customer_request'  then p_expected_status in ('new', 'preparing')
      when 'restaurant_closed' then p_expected_status in ('new', 'preparing')
      when 'fake_order'        then p_expected_status in ('new', 'preparing', 'ready')
      when 'no_show'           then p_expected_status = 'ready'
      else false -- no reason given
    end;
  else
    -- AC8.4: forward one step at a time, no undo and no skipping.
    -- AC19.6: nothing leaves delivered or cancelled, since neither appears
    -- on the left side below.
    v_allowed := p_cancel_reason is null and (
      (p_expected_status = 'new'       and p_new_status = 'preparing') or
      (p_expected_status = 'preparing' and p_new_status = 'ready') or
      (p_expected_status = 'ready'     and p_new_status = 'delivered')
    );
  end if;

  if not v_allowed then
    select o.status into v_status
    from public.orders as o
    where o.id = p_order_id;

    if not found then
      return jsonb_build_object('outcome', 'not_found');
    end if;

    return jsonb_build_object('outcome', 'invalid_transition', 'status', v_status);
  end if;

  -- AC8.6, D42: the change succeeds only if the order is still in the
  -- status the employee saw. Of two changes at the same moment, the second
  -- waits for the first, then matches no row.
  update public.orders as o
  set status = p_new_status,
      cancel_reason = p_cancel_reason
  where o.id = p_order_id
    and o.status = p_expected_status
  returning o.status into v_status;

  if not found then
    select o.status into v_status
    from public.orders as o
    where o.id = p_order_id;

    if not found then
      return jsonb_build_object('outcome', 'not_found');
    end if;

    -- The second person sees the current status.
    return jsonb_build_object('outcome', 'conflict', 'status', v_status);
  end if;

  -- AC8.5: every change is logged with its time and account, in the same
  -- call as the change itself.
  insert into public.order_status_history (order_id, changed_by, status)
  values (p_order_id, p_changed_by, v_status);

  return jsonb_build_object('outcome', 'changed', 'status', v_status);
end;
$$;

-- New functions are executable by PUBLIC by default. Close that, then allow
-- only the server.
revoke all on function public.change_order_status(bigint, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.change_order_status(bigint, text, text, text, uuid)
  to service_role;
