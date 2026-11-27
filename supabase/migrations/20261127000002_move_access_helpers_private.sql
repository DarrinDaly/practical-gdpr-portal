-- Keep RLS helper functions out of the exposed API schema.
-- Policies reference functions by OID, so they keep working after the move.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

alter function public.is_dpo() set schema private;
alter function public.is_member(uuid) set schema private;
alter function public.can_edit(uuid) set schema private;

-- Supabase's auto-RLS event-trigger helper should not be callable over the API
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
