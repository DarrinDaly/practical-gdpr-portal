-- Practical GDPR Portal — Phase 1: organisations, users, ROPA, risks, actions
-- Multi-tenant: every client row carries org_id, and row-level security (RLS)
-- limits each user to the organisations they belong to. The platform DPO
-- (profiles.is_dpo = true) can see and manage every organisation.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'editor', 'viewer');
create type public.action_status as enum ('not_started', 'in_progress', 'done');

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Organisations (one per client)
-- ---------------------------------------------------------------------------
create table public.organisations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profiles (one per login, linked to Supabase Auth)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text,
  is_dpo      boolean not null default false,  -- platform admin (Practical GDPR)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Create a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Memberships (which users belong to which organisation, and their role)
-- ---------------------------------------------------------------------------
create table public.memberships (
  org_id      uuid not null references public.organisations (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.member_role not null default 'viewer',
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

-- ---------------------------------------------------------------------------
-- Access helpers (security definer so policies don't recurse through RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_dpo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_dpo from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

create or replace function public.is_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = target_org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_edit(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = target_org
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'editor')
  );
$$;

-- ---------------------------------------------------------------------------
-- ROPA: processing activities (Article 30)
-- ---------------------------------------------------------------------------
create table public.ropa_activities (
  id                        uuid primary key default gen_random_uuid(),
  org_id                    uuid not null references public.organisations (id) on delete cascade,
  ref                       text,                 -- e.g. PA-01
  name                      text not null check (length(trim(name)) > 0),
  department                text,
  owner_name                text,                 -- business owner of the activity
  purpose                   text,
  lawful_basis              text,                 -- Article 6
  special_category_basis    text,                 -- Article 9 / 10, where relevant
  data_subjects             text,
  data_categories           text,
  recipients                text,
  processors                text,
  international_transfers   text,
  retention                 text,
  security_measures         text,
  last_reviewed             date,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (id, org_id)                             -- lets child rows pin org_id
);
create index ropa_activities_org_idx on public.ropa_activities (org_id);

-- ---------------------------------------------------------------------------
-- Risks, each linked to one ROPA activity
-- Likelihood and impact are scored 1–5; score = likelihood × impact.
-- ---------------------------------------------------------------------------
create table public.risks (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null,
  activity_id   uuid not null,
  title         text not null check (length(trim(title)) > 0),
  description   text,
  likelihood    smallint not null check (likelihood between 1 and 5),
  impact        smallint not null check (impact between 1 and 5),
  score         smallint generated always as (likelihood * impact) stored,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, org_id),
  -- a risk must belong to an activity in the SAME organisation
  foreign key (activity_id, org_id)
    references public.ropa_activities (id, org_id) on delete cascade
);
create index risks_activity_idx on public.risks (activity_id);
create index risks_org_idx on public.risks (org_id);

-- ---------------------------------------------------------------------------
-- Actions, each linked to one risk
-- ---------------------------------------------------------------------------
create table public.actions (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null,
  risk_id       uuid not null,
  title         text not null check (length(trim(title)) > 0),
  owner_name    text,
  due_date      date,
  status        public.action_status not null default 'not_started',
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- an action must belong to a risk in the SAME organisation
  foreign key (risk_id, org_id)
    references public.risks (id, org_id) on delete cascade
);
create index actions_risk_idx on public.actions (risk_id);
create index actions_org_due_idx on public.actions (org_id, due_date);

-- Record when an action is completed (and clear it if reopened)
create or replace function public.set_action_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' and (old is null or old.status <> 'done') then
    new.completed_at = now();
  elsif new.status <> 'done' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger actions_completed_at
  before insert or update of status on public.actions
  for each row execute function public.set_action_completed_at();

-- updated_at triggers
create trigger organisations_updated_at before update on public.organisations
  for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger ropa_activities_updated_at before update on public.ropa_activities
  for each row execute function public.set_updated_at();
create trigger risks_updated_at before update on public.risks
  for each row execute function public.set_updated_at();
create trigger actions_updated_at before update on public.actions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.organisations   enable row level security;
alter table public.profiles        enable row level security;
alter table public.memberships     enable row level security;
alter table public.ropa_activities enable row level security;
alter table public.risks           enable row level security;
alter table public.actions         enable row level security;

-- Organisations: members read their own; only the DPO creates/changes/deletes
create policy "orgs_select" on public.organisations for select to authenticated
  using (public.is_dpo() or public.is_member(id));
create policy "orgs_insert" on public.organisations for insert to authenticated
  with check (public.is_dpo());
create policy "orgs_update" on public.organisations for update to authenticated
  using (public.is_dpo()) with check (public.is_dpo());
create policy "orgs_delete" on public.organisations for delete to authenticated
  using (public.is_dpo());

-- Profiles: you see yourself, people in your organisations, and the DPO sees all
create policy "profiles_select" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or public.is_dpo()
    or exists (
      select 1 from public.memberships mine
      join public.memberships theirs on theirs.org_id = mine.org_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
    )
  );
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Memberships: you see memberships of your organisations; only the DPO manages them
create policy "memberships_select" on public.memberships for select to authenticated
  using (public.is_dpo() or public.is_member(org_id));
create policy "memberships_insert" on public.memberships for insert to authenticated
  with check (public.is_dpo());
create policy "memberships_update" on public.memberships for update to authenticated
  using (public.is_dpo()) with check (public.is_dpo());
create policy "memberships_delete" on public.memberships for delete to authenticated
  using (public.is_dpo());

-- ROPA, risks and actions: members read; owners/editors and the DPO write
create policy "ropa_select" on public.ropa_activities for select to authenticated
  using (public.is_dpo() or public.is_member(org_id));
create policy "ropa_insert" on public.ropa_activities for insert to authenticated
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "ropa_update" on public.ropa_activities for update to authenticated
  using (public.is_dpo() or public.can_edit(org_id))
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "ropa_delete" on public.ropa_activities for delete to authenticated
  using (public.is_dpo() or public.can_edit(org_id));

create policy "risks_select" on public.risks for select to authenticated
  using (public.is_dpo() or public.is_member(org_id));
create policy "risks_insert" on public.risks for insert to authenticated
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "risks_update" on public.risks for update to authenticated
  using (public.is_dpo() or public.can_edit(org_id))
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "risks_delete" on public.risks for delete to authenticated
  using (public.is_dpo() or public.can_edit(org_id));

create policy "actions_select" on public.actions for select to authenticated
  using (public.is_dpo() or public.is_member(org_id));
create policy "actions_insert" on public.actions for insert to authenticated
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "actions_update" on public.actions for update to authenticated
  using (public.is_dpo() or public.can_edit(org_id))
  with check (public.is_dpo() or public.can_edit(org_id));
create policy "actions_delete" on public.actions for delete to authenticated
  using (public.is_dpo() or public.can_edit(org_id));

-- ---------------------------------------------------------------------------
-- API grants (auto-grant is off on this project, so grant explicitly).
-- Logged-in users only; nothing is exposed to anonymous visitors.
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.organisations, public.memberships,
  public.ropa_activities, public.risks, public.actions
  to authenticated;

-- Profiles: users may read, and may change only their name (never is_dpo)
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant execute on function public.is_dpo(), public.is_member(uuid), public.can_edit(uuid)
  to authenticated;
revoke execute on function public.is_dpo(), public.is_member(uuid), public.can_edit(uuid)
  from anon, public;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
