-- T2.1 Tables (design.md section 3)
--
-- Money is integer agorot (1 shekel = 100 agorot).
-- Allowed values and text limits here must match lib/domain/order.ts and
-- lib/domain/limits.ts; lib/domain/*.test.ts checks this file against them.
-- Constraint names are read by those tests, so keep them stable.

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  sort_order integer not null default 0,

  constraint categories_name_length
    check (btrim(name) <> '' and char_length(name) <= 50)
);

create table public.menu_items (
  id bigint generated always as identity primary key,
  category_id bigint not null
    references public.categories (id) on delete restrict,
  name text not null,
  description text,
  price_agorot integer not null,
  -- Hidden, not deleted: recorded orders refer to the item (AC10.3).
  is_available boolean not null default true,

  constraint menu_items_name_length
    check (btrim(name) <> '' and char_length(name) <= 100),
  constraint menu_items_description_length
    check (
      description is null
      or (btrim(description) <> '' and char_length(description) <= 300)
    ),
  constraint menu_items_price_positive check (price_agorot > 0)
);

create index menu_items_category_id_idx on public.menu_items (category_id);

-- Order numbers: one sequence from 1 that never resets. A number can be
-- skipped if an insert is rolled back; that is harmless.
create sequence public.order_number_seq as bigint start with 1 no cycle;

create table public.orders (
  id bigint generated always as identity primary key,
  -- Shown to customer and staff. Never opens an order (use tracking_token).
  order_number bigint not null
    default nextval('public.order_number_seq')
    constraint orders_order_number_key unique,
  -- 32 random hex characters from gen_random_uuid() (crypto-strong).
  tracking_token text not null
    default replace(gen_random_uuid()::text, '-', '')
    constraint orders_tracking_token_key unique,
  -- One per order attempt, created by the browser. Unique, so a repeated
  -- submit can never record a second order (AC4.2, AC4.3).
  idempotency_key uuid not null
    constraint orders_idempotency_key_key unique,
  customer_first_name text not null,
  customer_family_name text not null, -- manager only, never to the kitchen
  customer_phone text not null,       -- manager only, never to the kitchen
  order_type text not null,
  status text not null default 'new',
  cancel_reason text,
  total_agorot integer not null,
  created_at timestamptz not null default now(),

  constraint orders_customer_first_name_length
    check (btrim(customer_first_name) <> ''
      and char_length(customer_first_name) <= 50),
  constraint orders_customer_family_name_length
    check (btrim(customer_family_name) <> ''
      and char_length(customer_family_name) <= 50),
  constraint orders_customer_phone_length
    check (btrim(customer_phone) <> ''
      and char_length(customer_phone) <= 20),
  constraint orders_order_type_check
    check (order_type in ('dine_in', 'takeaway')),
  constraint orders_status_check
    check (status in ('new', 'preparing', 'ready', 'delivered', 'cancelled')),
  constraint orders_cancel_reason_check
    check (cancel_reason in (
      'item_unavailable', 'customer_request', 'restaurant_closed',
      'fake_order', 'no_show'
    )),
  -- A cancelled order always has a reason, and only a cancelled one (AC9.2).
  constraint orders_cancel_reason_iff_cancelled
    check ((status = 'cancelled') = (cancel_reason is not null)),
  constraint orders_total_not_negative check (total_agorot >= 0)
);

alter sequence public.order_number_seq owned by public.orders.order_number;

create index orders_status_idx on public.orders (status);
create index orders_created_at_idx on public.orders (created_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null
    references public.orders (id) on delete restrict,
  menu_item_id bigint not null
    references public.menu_items (id) on delete restrict,
  -- Copies at order time, so later menu changes do not affect the order
  -- (AC10.3, AC11.2).
  item_name text not null,
  unit_price_agorot integer not null,
  -- At most 20 per line (AC2.2). The combined limit across lines with
  -- different notes is checked in record_order.
  quantity integer not null,
  note text,

  constraint order_items_quantity_range check (quantity between 1 and 20),
  constraint order_items_unit_price_positive check (unit_price_agorot > 0),
  constraint order_items_note_length
    check (note is null or (btrim(note) <> '' and char_length(note) <= 200))
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_menu_item_id_idx on public.order_items (menu_item_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id bigint not null
    references public.orders (id) on delete restrict,
  -- Null when the customer places the order. Accounts are disabled, not
  -- deleted (D16), so deleting a user with history is blocked.
  changed_by uuid references auth.users (id) on delete restrict,
  status text not null,
  created_at timestamptz not null default now(),

  constraint order_status_history_status_check
    check (status in ('new', 'preparing', 'ready', 'delivered', 'cancelled'))
);

create index order_status_history_order_id_idx
  on public.order_status_history (order_id);
