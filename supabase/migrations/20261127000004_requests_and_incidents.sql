-- Phase 2: data subject requests (Articles 12, 15–22) and breach/incident log (Articles 33–34)
--
-- Who can do what:
--   * any member of the organisation can LOG a request or REPORT an incident
--     (staff must be able to raise a breach even with read-only access);
--   * owners/editors and the DPO can update and delete;
--   * everyone in the organisation can read.

create type public.request_type as enum
  ('access', 'erasure', 'rectification', 'restriction', 'portability', 'objection', 'other');
create type public.request_status as enum ('open', 'completed', 'refused', 'withdrawn');
create type public.incident_risk as enum ('not_assessed', 'unlikely', 'risk', 'high_risk');
create type public.incident_status as enum ('open', 'closed');

-- ---------------------------------------------------------------------------
-- Data subject requests
-- ---------------------------------------------------------------------------
create table public.dsar_requests (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organisations (id) on delete cascade,
  ref                 text,
  requester_name      text not null check (length(trim(requester_name)) > 0),
  requester_contact   text,
  request_type        public.request_type not null default 'access',
  details             text,
  received_on         date not null default current_date,
  -- One month from receipt (Art. 12(3)); +2 months if extended.
  due_on              date not null,
  extended            boolean not null default false,
  extension_reason    text,
  identity_verified   boolean not null default false,
  status              public.request_status not null default 'open',
  closed_on           date,
  outcome_notes       text,
  created_by          uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index dsar_requests_org_idx on public.dsar_requests (org_id, status, due_on);

-- Keep the deadline in step with receipt date and extension.
-- date + interval '1 month' gives the same day next month, or the month's
-- last day where that doesn't exist (31 Jan -> 28/29 Feb).
create or replace function public.set_dsar_due_on()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.due_on := (new.received_on + case when new.extended then interval '3 months' else interval '1 month' end)::date;
  if new.status = 'open' then
    new.closed_on := null;
  elsif new.closed_on is null then
    new.closed_on := current_date;
  end if;
  return new;
end;
$$;

create trigger dsar_requests_due_on
  before insert or update of received_on, extended, status on public.dsar_requests
  for each row execute function public.set_dsar_due_on();

-- ---------------------------------------------------------------------------
-- Breaches and incidents
-- ---------------------------------------------------------------------------
create table public.incidents (
  id                        uuid primary key default gen_random_uuid(),
  org_id                    uuid not null references public.organisations (id) on delete cascade,
  ref                       text,
  title                     text not null check (length(trim(title)) > 0),
  description               text,
  discovered_at             timestamptz not null default now(),   -- when the organisation became aware
  occurred_at               timestamptz,
  data_affected             text,
  people_affected           integer check (people_affected is null or people_affected >= 0),
  containment               text,
  risk_level                public.incident_risk not null default 'not_assessed',
  assessment_notes          text,
  dpc_notified_at           timestamptz,
  dpc_reference             text,
  individuals_notified_at   timestamptz,
  status                    public.incident_status not null default 'open',
  closed_at                 timestamptz,
  reported_by               uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create index incidents_org_idx on public.incidents (org_id, status, discovered_at desc);

create or replace function public.set_incident_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'closed' and new.closed_at is null then
    new.closed_at := now();
  elsif new.status = 'open' then
    new.closed_at := null;
  end if;
  return new;
end;
$$;

create trigger incidents_closed_at
  before insert or update of status on public.incidents
  for each row execute function public.set_incident_closed_at();

create trigger dsar_requests_updated_at before update on public.dsar_requests
  for each row execute function public.set_updated_at();
create trigger incidents_updated_at before update on public.incidents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.dsar_requests enable row level security;
alter table public.incidents     enable row level security;

create policy "dsar_select" on public.dsar_requests for select to authenticated
  using (private.is_dpo() or private.is_member(org_id));
create policy "dsar_insert" on public.dsar_requests for insert to authenticated
  with check (private.is_dpo() or private.is_member(org_id));
create policy "dsar_update" on public.dsar_requests for update to authenticated
  using (private.is_dpo() or private.can_edit(org_id))
  with check (private.is_dpo() or private.can_edit(org_id));
create policy "dsar_delete" on public.dsar_requests for delete to authenticated
  using (private.is_dpo() or private.can_edit(org_id));

create policy "incidents_select" on public.incidents for select to authenticated
  using (private.is_dpo() or private.is_member(org_id));
create policy "incidents_insert" on public.incidents for insert to authenticated
  with check (private.is_dpo() or private.is_member(org_id));
create policy "incidents_update" on public.incidents for update to authenticated
  using (private.is_dpo() or private.can_edit(org_id))
  with check (private.is_dpo() or private.can_edit(org_id));
create policy "incidents_delete" on public.incidents for delete to authenticated
  using (private.is_dpo() or private.can_edit(org_id));

grant select, insert, update, delete on public.dsar_requests, public.incidents to authenticated;
