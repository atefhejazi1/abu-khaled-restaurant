-- T2.5 Set staff roles in app_metadata (ADR-007, D10).
-- Not a migration. The accounts must already exist (Authentication > Users).
--
-- In the Supabase SQL Editor only: replace the two placeholders with the real
-- emails, run, then discard the edited query. Never commit real emails.
-- Users must log in again before the new role appears in their session.

do $$
declare
  v_count integer;
begin
  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "kitchen"}'::jsonb
  where lower(email) = lower('KITCHEN_EMAIL_PLACEHOLDER');

  get diagnostics v_count = row_count;
  if v_count <> 1 then
    raise exception 'kitchen email matched % users, expected 1', v_count;
  end if;

  update auth.users
  set raw_app_meta_data =
    coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "manager"}'::jsonb
  where lower(email) = lower('MANAGER_EMAIL_PLACEHOLDER');

  get diagnostics v_count = row_count;
  if v_count <> 1 then
    raise exception 'manager email matched % users, expected 1', v_count;
  end if;
end;
$$;

-- Check: both accounts with the right role.
select email, raw_app_meta_data ->> 'role' as role
from auth.users
where lower(email) in (
  lower('KITCHEN_EMAIL_PLACEHOLDER'),
  lower('MANAGER_EMAIL_PLACEHOLDER')
)
order by role;
