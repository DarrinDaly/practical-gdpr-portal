-- The server-side admin client (used only in DPO-only invitation actions) needs to
-- look up an existing login by email and link a login to an organisation.
-- Least privilege: nothing else.
grant select on public.profiles to service_role;
grant select, insert, update on public.memberships to service_role;
