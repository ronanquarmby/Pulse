-- PULSE tenant foundation. Replaces reference/PULSE_schema.sql. Do not apply that file.
-- Target project ref: gekfkcocszqqnckyrzsf. Review before any remote push. Never remote-reset.

create extension if not exists pgcrypto;

create type public.member_role as enum ('owner', 'editor', 'viewer');
create type public.asset_state as enum ('pending', 'ready', 'failed', 'archived');
create type public.post_state as enum (
  'draft', 'review', 'approved', 'scheduled', 'publishing', 'published', 'failed', 'needs_review', 'cancelled'
);
create type public.job_state as enum ('queued', 'running', 'succeeded', 'retry', 'dead', 'needs_review', 'cancelled');
create type public.ledger_kind as enum ('grant', 'reserve', 'capture', 'release', 'adjustment');
create type public.ledger_direction as enum ('credit', 'debit');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 120),
  owner_user_id uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index organization_members_user_idx on public.organization_members (user_id);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  niche text,
  audience_description text,
  tone text,
  timezone text not null default 'UTC' check (timezone ~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$'),
  content_rules jsonb not null default '{}'::jsonb,
  default_hashtags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (organization_id, name),
  unique (id, organization_id)
);

create table public.facebook_pages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  meta_page_id text not null,
  name text not null,
  token_secret_ref text,
  token_expires_at timestamptz,
  connected_by uuid references auth.users (id),
  permissions jsonb not null default '[]'::jsonb,
  page_tasks jsonb not null default '[]'::jsonb,
  connection_state text not null default 'connected' check (connection_state in ('connected', 'reauth_required', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, brand_id)
);

create unique index facebook_pages_active_meta_idx
  on public.facebook_pages (meta_page_id)
  where connection_state <> 'revoked';

create table public.content_ideas (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  topic text not null,
  angle text,
  audience_hook text,
  evidence_urls text[] not null default '{}',
  status text not null default 'new' check (status in ('new', 'selected', 'rejected', 'used')),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (id, brand_id)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  idea_id uuid,
  storage_key text unique,
  mime_type text,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  sha256 text,
  state public.asset_state not null default 'pending',
  generation_model text,
  prompt text,
  estimated_cost_usd numeric(12, 6) not null default 0 check (estimated_cost_usd >= 0),
  actual_cost_usd numeric(12, 6) check (actual_cost_usd >= 0),
  failure_reason text,
  created_at timestamptz not null default now(),
  unique (id, brand_id),
  foreign key (idea_id, brand_id) references public.content_ideas (id, brand_id) on delete set null (idea_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  facebook_page_id uuid,
  idea_id uuid,
  asset_id uuid,
  caption text not null default '',
  state public.post_state not null default 'draft',
  revision integer not null default 1 check (revision > 0),
  approved_by uuid references auth.users (id),
  approved_at timestamptz,
  scheduled_for timestamptz,
  publish_started_at timestamptz,
  published_at timestamptz,
  meta_post_id text unique,
  meta_photo_id text,
  permalink_url text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, brand_id),
  foreign key (facebook_page_id, brand_id) references public.facebook_pages (id, brand_id),
  foreign key (idea_id, brand_id) references public.content_ideas (id, brand_id) on delete set null (idea_id),
  foreign key (asset_id, brand_id) references public.assets (id, brand_id) on delete restrict,
  constraint publishing_requires_approved check (
    state not in ('approved', 'scheduled', 'publishing', 'published') or approved_at is not null
  ),
  constraint scheduling_requires_time check (state <> 'scheduled' or scheduled_for is not null)
);

create index posts_brand_time_idx on public.posts (brand_id, scheduled_for);

create table public.post_revisions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  brand_id uuid not null,
  revision integer not null check (revision > 0),
  caption text not null,
  asset_id uuid,
  edited_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (post_id, revision),
  foreign key (post_id, brand_id) references public.posts (id, brand_id) on delete cascade,
  foreign key (asset_id, brand_id) references public.assets (id, brand_id)
);

create table public.publish_jobs (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  idempotency_key text not null unique,
  content_sha256 text,
  status public.job_state not null default 'queued',
  due_at timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  lease_owner text,
  lease_until timestamptz,
  next_attempt_at timestamptz,
  last_http_status integer,
  last_error_code text,
  last_error_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index publish_jobs_one_active_idx
  on public.publish_jobs (post_id)
  where status in ('queued', 'running', 'retry');

create index publish_due_idx on public.publish_jobs (due_at, next_attempt_at)
  where status in ('queued', 'retry');

create table public.publish_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.publish_jobs (id) on delete cascade,
  attempted_at timestamptz not null default now(),
  response_status integer,
  meta_request_id text,
  outcome text not null check (outcome in ('sent', 'ambiguous', 'failed', 'needs_review', 'reconciled')),
  details jsonb not null default '{}'::jsonb
);

create table public.post_metric_snapshots (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts (id) on delete cascade,
  captured_at timestamptz not null default now(),
  reactions_count bigint,
  comments_count bigint,
  shares_count bigint,
  views_count bigint,
  views_supported boolean not null default false,
  raw_metrics jsonb not null default '{}'::jsonb,
  source_api_version text,
  unique (post_id, captured_at)
);

create table public.credit_wallets (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  credit_balance integer not null default 0 check (credit_balance >= 0),
  credits_reserved integer not null default 0 check (credits_reserved >= 0),
  updated_at timestamptz not null default now()
);

create table public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  kind public.ledger_kind not null,
  direction public.ledger_direction not null,
  amount integer not null check (amount > 0),
  job_ref uuid,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

create table public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  asset_id uuid,
  status public.job_state not null default 'queued',
  request_key text not null unique,
  provider text not null,
  model text not null,
  estimated_cost_usd numeric(12, 6) not null default 0 check (estimated_cost_usd >= 0),
  actual_cost_usd numeric(12, 6) check (actual_cost_usd >= 0),
  attempt_count integer not null default 0 check (attempt_count between 0 and 5),
  error text,
  created_at timestamptz not null default now(),
  foreign key (asset_id, brand_id) references public.assets (id, brand_id)
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete restrict,
  actor_user_id uuid references auth.users (id),
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger facebook_pages_touch before update on public.facebook_pages
for each row execute function public.touch_updated_at();
create trigger posts_touch before update on public.posts
for each row execute function public.touch_updated_at();
create trigger publish_jobs_touch before update on public.publish_jobs
for each row execute function public.touch_updated_at();
create trigger wallets_touch before update on public.credit_wallets
for each row execute function public.touch_updated_at();

create or replace function public.stamp_revision_brand()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_brand uuid;
begin
  select brand_id into v_brand from public.posts where id = new.post_id;
  if v_brand is null then
    raise exception 'post not found for revision';
  end if;
  new.brand_id = v_brand;
  return new;
end;
$$;

create trigger post_revisions_brand before insert on public.post_revisions
for each row execute function public.stamp_revision_brand();

create or replace function public.block_silent_approved_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.caption is distinct from old.caption or new.asset_id is distinct from old.asset_id then
    if old.state in ('approved', 'scheduled', 'publishing', 'published') and new.state = old.state then
      raise exception 'editing approved content requires a new review state';
    end if;
  end if;
  return new;
end;
$$;

create trigger posts_block_silent_edit before update on public.posts
for each row execute function public.block_silent_approved_edit();

create or replace function public.assert_org_owner_member()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.organization_members
    where organization_id = new.id and user_id = new.owner_user_id and role = 'owner'
  ) then
    raise exception 'organization owner must be an owner member';
  end if;
  return null;
end;
$$;

create constraint trigger organizations_owner_member
after insert or update of owner_user_id on public.organizations
deferrable initially deferred
for each row execute function public.assert_org_owner_member();

create or replace function public.is_org_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org and user_id = (select auth.uid())
  );
$$;

create or replace function public.can_edit_org(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org
      and user_id = (select auth.uid())
      and role in ('owner', 'editor')
  );
$$;

revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.can_edit_org(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.can_edit_org(uuid) to authenticated;

create or replace function public.create_organization(p_name text, p_timezone text default 'UTC')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
begin
  if v_user is null then
    raise exception 'sign in required';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(btrim(p_name)) > 120 then
    raise exception 'organization name must be 2 to 120 characters';
  end if;
  if p_timezone is null or p_timezone !~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$' then
    raise exception 'timezone is not valid';
  end if;
  if exists (
    select 1 from public.organization_members
    where user_id = v_user and role = 'owner'
  ) then
    raise exception 'this account already owns an organization';
  end if;

  insert into public.organizations (name, owner_user_id)
  values (btrim(p_name), v_user)
  returning id into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org, v_user, 'owner');

  insert into public.credit_wallets (organization_id)
  values (v_org);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, v_user, 'organization.created', 'organization', v_org::text);

  return v_org;
end;
$$;

revoke all on function public.create_organization(text, text) from public;
grant execute on function public.create_organization(text, text) to authenticated;

create or replace function public.apply_credit_entry(
  p_organization_id uuid,
  p_kind public.ledger_kind,
  p_direction public.ledger_direction,
  p_amount integer,
  p_idempotency_key text,
  p_job_ref uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_balance integer;
  v_reserved integer;
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'credit changes are server-only';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'amount must be positive';
  end if;
  if p_kind <> 'adjustment' and (
    (p_kind in ('grant', 'release') and p_direction <> 'credit')
    or (p_kind in ('reserve', 'capture') and p_direction <> 'debit')
  ) then
    raise exception 'ledger direction does not match kind';
  end if;

  insert into public.credit_ledger (organization_id, kind, direction, amount, job_ref, idempotency_key)
  values (p_organization_id, p_kind, p_direction, p_amount, p_job_ref, p_idempotency_key)
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.credit_ledger where idempotency_key = p_idempotency_key;
    return v_id;
  end if;

  select credit_balance, credits_reserved
    into v_balance, v_reserved
  from public.credit_wallets
  where organization_id = p_organization_id
  for update;

  if v_balance is null then
    raise exception 'wallet not found';
  end if;

  if p_kind = 'grant' or (p_kind = 'adjustment' and p_direction = 'credit') then
    v_balance := v_balance + p_amount;
  elsif p_kind = 'reserve' then
    if v_balance < p_amount then
      raise exception 'insufficient credits';
    end if;
    v_balance := v_balance - p_amount;
    v_reserved := v_reserved + p_amount;
  elsif p_kind = 'capture' then
    if v_reserved < p_amount then
      raise exception 'insufficient reserved credits';
    end if;
    v_reserved := v_reserved - p_amount;
  elsif p_kind = 'release' then
    if v_reserved < p_amount then
      raise exception 'insufficient reserved credits';
    end if;
    v_reserved := v_reserved - p_amount;
    v_balance := v_balance + p_amount;
  elsif p_kind = 'adjustment' and p_direction = 'debit' then
    if v_balance < p_amount then
      raise exception 'insufficient credits';
    end if;
    v_balance := v_balance - p_amount;
  end if;

  update public.credit_wallets
  set credit_balance = v_balance, credits_reserved = v_reserved
  where organization_id = p_organization_id;

  return v_id;
end;
$$;

revoke all on function public.apply_credit_entry(uuid, public.ledger_kind, public.ledger_direction, integer, text, uuid) from public;
grant execute on function public.apply_credit_entry(uuid, public.ledger_kind, public.ledger_direction, integer, text, uuid) to service_role;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.brands enable row level security;
alter table public.facebook_pages enable row level security;
alter table public.content_ideas enable row level security;
alter table public.assets enable row level security;
alter table public.posts enable row level security;
alter table public.post_revisions enable row level security;
alter table public.publish_jobs enable row level security;
alter table public.publish_attempts enable row level security;
alter table public.post_metric_snapshots enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.audit_events enable row level security;

alter table public.organizations force row level security;
alter table public.organization_members force row level security;
alter table public.brands force row level security;
alter table public.facebook_pages force row level security;
alter table public.content_ideas force row level security;
alter table public.assets force row level security;
alter table public.posts force row level security;
alter table public.post_revisions force row level security;
alter table public.publish_jobs force row level security;
alter table public.publish_attempts force row level security;
alter table public.post_metric_snapshots force row level security;
alter table public.credit_wallets force row level security;
alter table public.credit_ledger force row level security;
alter table public.generation_jobs force row level security;
alter table public.audit_events force row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select on public.organizations, public.organization_members, public.brands, public.content_ideas,
  public.assets, public.posts, public.post_revisions, public.publish_jobs, public.publish_attempts,
  public.post_metric_snapshots, public.credit_wallets, public.credit_ledger, public.generation_jobs,
  public.audit_events to authenticated;

grant select (
  id, brand_id, meta_page_id, name, token_expires_at, connected_by, permissions, page_tasks,
  connection_state, created_at, updated_at
) on public.facebook_pages to authenticated;

revoke select (token_secret_ref) on public.facebook_pages from authenticated, anon;

create policy org_select on public.organizations
for select to authenticated using (public.is_org_member(id));
create policy member_select on public.organization_members
for select to authenticated using (public.is_org_member(organization_id));
create policy brand_select on public.brands
for select to authenticated using (public.is_org_member(organization_id));
create policy idea_select on public.content_ideas
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);
create policy asset_select on public.assets
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);
create policy post_select on public.posts
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);
create policy fbpage_select on public.facebook_pages
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);
create policy postrevision_select on public.post_revisions
for select to authenticated using (
  exists (
    select 1 from public.posts p
    join public.brands b on b.id = p.brand_id
    where p.id = post_id and public.is_org_member(b.organization_id)
  )
);
create policy publishjob_select on public.publish_jobs
for select to authenticated using (
  exists (
    select 1 from public.posts p
    join public.brands b on b.id = p.brand_id
    where p.id = post_id and public.is_org_member(b.organization_id)
  )
);
create policy attempts_select on public.publish_attempts
for select to authenticated using (
  exists (
    select 1 from public.publish_jobs j
    join public.posts p on p.id = j.post_id
    join public.brands b on b.id = p.brand_id
    where j.id = job_id and public.is_org_member(b.organization_id)
  )
);
create policy metrics_select on public.post_metric_snapshots
for select to authenticated using (
  exists (
    select 1 from public.posts p
    join public.brands b on b.id = p.brand_id
    where p.id = post_id and public.is_org_member(b.organization_id)
  )
);
create policy wallet_select on public.credit_wallets
for select to authenticated using (public.is_org_member(organization_id));
create policy ledger_select on public.credit_ledger
for select to authenticated using (public.is_org_member(organization_id));
create policy generation_select on public.generation_jobs
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);
create policy audit_select on public.audit_events
for select to authenticated using (
  public.is_org_member(organization_id) and exists (
    select 1 from public.organization_members m
    where m.organization_id = audit_events.organization_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  )
);
