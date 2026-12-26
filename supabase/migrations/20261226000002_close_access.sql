-- T2.2 Close direct access (AC12.1, AC12.2, ADR-004)
--
-- The browser never reaches the database. Only the Next.js server does, with
-- the secret key (role service_role). anon and authenticated get nothing.
-- Each function file revokes and grants its own execute rights.

-- Row-level security on every table, with no policies: anon and
-- authenticated would see no rows even if a grant slipped in.
alter table public.categories           enable row level security;
alter table public.menu_items           enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;

-- No table or sequence access for the public roles.
revoke all on table
  public.categories,
  public.menu_items,
  public.orders,
  public.order_items,
  public.order_status_history
from public, anon, authenticated;

revoke all on all sequences in schema public from public, anon, authenticated;

-- service_role: start from nothing, then grant only what the server needs.
revoke all on table
  public.categories,
  public.menu_items,
  public.orders,
  public.order_items,
  public.order_status_history
from service_role;

-- Menu: read; managers add and edit items; kitchen and managers hide and
-- restore them. Column lists keep id out of reach.
grant select on table public.categories to service_role;

grant select on table public.menu_items to service_role;
grant insert (category_id, name, description, price_agorot, is_available)
  on table public.menu_items to service_role;
grant update (category_id, name, description, price_agorot, is_available)
  on table public.menu_items to service_role;
-- Inserting into menu_items needs no sequence grant: an identity column
-- draws its value without a privilege check on its sequence.

-- Orders: read only. All writes go through record_order and
-- change_order_status (security definer), so an order, its items, and its
-- history are always saved together, and items never change afterwards.
grant select on table public.orders      to service_role;
grant select on table public.order_items to service_role;

-- order_status_history: no grant. Only the two functions write it, and no
-- screen reads it in this version.
