-- PULSE Facebook-first lean MVP: PostgreSQL / Supabase
-- Version 0.1; designed for Supabase Auth. Apply with migration tooling.
create extension if not exists pgcrypto;

create type public.member_role as enum ('owner','editor','viewer');
create type public.asset_state as enum ('pending','ready','failed','archived');
create type public.post_state as enum ('draft','review','approved','scheduled','publishing','published','failed','needs_review','cancelled');
create type public.job_state as enum ('queued','running','succeeded','retry','dead');
create type public.ledger_kind as enum ('grant','reserve','capture','release','adjustment');

create table public.organizations (
  id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 120),
  owner_user_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'viewer', created_at timestamptz not null default now(),
  primary key(organization_id,user_id)
);
create table public.brands (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, niche text, audience_description text, tone text, timezone text not null default 'UTC',
  content_rules jsonb not null default '{}'::jsonb, default_hashtags text[] not null default '{}',
  created_at timestamptz not null default now(), unique(organization_id,name)
);
create table public.facebook_pages (
  id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
  meta_page_id text not null unique, name text not null,
  -- DO NOT store plaintext Meta tokens. Reference an external secret/vault record only.
  token_secret_ref text not null, token_expires_at timestamptz, connected_by uuid references auth.users(id),
  permissions jsonb not null default '[]'::jsonb, page_tasks jsonb not null default '[]'::jsonb,
  connection_state text not null default 'connected' check(connection_state in ('connected','reauth_required','revoked')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.content_ideas (
  id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
  topic text not null, angle text, audience_hook text, evidence_urls text[] not null default '{}',
  status text not null default 'new' check(status in ('new','selected','rejected','used')),
  created_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table public.assets (
  id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
  idea_id uuid references public.content_ideas(id) on delete set null,
  storage_key text unique, mime_type text, width integer check(width is null or width > 0),
  height integer check(height is null or height > 0), sha256 text,
  state public.asset_state not null default 'pending', generation_model text,
  prompt text, estimated_cost_usd numeric(12,6) not null default 0 check(estimated_cost_usd>=0),
  actual_cost_usd numeric(12,6) check(actual_cost_usd>=0),
  failure_reason text, created_at timestamptz not null default now()
);
create table public.posts (
  id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
  facebook_page_id uuid references public.facebook_pages(id) on delete set null,
  idea_id uuid references public.content_ideas(id) on delete set null,
  asset_id uuid references public.assets(id) on delete set null,
  caption text not null default '', state public.post_state not null default 'draft',
  revision integer not null default 1 check(revision > 0),
  approved_by uuid references auth.users(id), approved_at timestamptz,
  scheduled_for timestamptz, publish_started_at timestamptz,
  published_at timestamptz, meta_post_id text unique, meta_photo_id text,
  permalink_url text, last_error text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint publishing_requires_approved check (
    state not in ('approved','scheduled','publishing','published') or approved_at is not null
  ),
  constraint scheduling_requires_time check(state <> 'scheduled' or scheduled_for is not null)
);
create table public.post_revisions (
  id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
  revision integer not null, caption text not null, asset_id uuid references public.assets(id),
  edited_by uuid references auth.users(id), created_at timestamptz not null default now(),
  unique(post_id,revision)
);
create table public.publish_jobs (
  id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade,
  idempotency_key text not null unique, status public.job_state not null default 'queued',
  due_at timestamptz not null, attempts integer not null default 0,
  lease_owner text, lease_until timestamptz, next_attempt_at timestamptz,
  last_http_status integer, last_error_code text, last_error_text text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(post_id)
);
create index publish_due_idx on public.publish_jobs(due_at,next_attempt_at) where status in ('queued','retry');
create index posts_brand_time_idx on public.posts(brand_id,scheduled_for);
create table public.publish_attempts (
  id uuid primary key default gen_random_uuid(), job_id uuid not null references public.publish_jobs(id) on delete cascade,
  attempted_at timestamptz not null default now(), response_status integer,
  meta_request_id text, outcome text not null, details jsonb not null default '{}'::jsonb
);
create table public.post_metric_snapshots (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  captured_at timestamptz not null default now(), reactions_count bigint,
  comments_count bigint, shares_count bigint, views_count bigint,
  views_supported boolean not null default false,
  raw_metrics jsonb not null default '{}'::jsonb,
  source_api_version text, unique(post_id,captured_at)
);
create table public.credit_wallets (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  credit_balance integer not null default 0 check(credit_balance>=0),
  credits_reserved integer not null default 0 check(credits_reserved>=0),
  updated_at timestamptz not null default now()
);
create table public.credit_ledger (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  kind public.ledger_kind not null, amount integer not null check(amount > 0),
  job_ref text, idempotency_key text not null unique, created_at timestamptz not null default now()
);
create table public.generation_jobs (
  id uuid primary key default gen_random_uuid(), brand_id uuid not null references public.brands(id) on delete cascade,
  asset_id uuid not null references public.assets(id), status public.job_state not null default 'queued',
  request_key text not null unique, provider text not null, model text not null,
  estimated_cost_usd numeric(12,6) not null default 0, actual_cost_usd numeric(12,6),
  attempt_count integer not null default 0, error text, created_at timestamptz not null default now()
);
create table public.audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id), action text not null, target_type text not null,
  target_id text, details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

-- Centralized tenant access. No publicly readable rows by default.
create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.organization_members m
  where m.organization_id=p_org and m.user_id=(select auth.uid()));
$$;
create or replace function public.can_edit_org(p_org uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.organization_members m
  where m.organization_id=p_org and m.user_id=(select auth.uid())
    and m.role in ('owner','editor'));
$$;
revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.can_edit_org(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.can_edit_org(uuid) to authenticated;

-- RLS on every public schema table. Privileged writes run through server-side services.
do $$ declare t text; begin
 foreach t in array array['organizations','organization_members','brands','facebook_pages','content_ideas','assets','posts','post_revisions','publish_jobs','publish_attempts','post_metric_snapshots','credit_wallets','credit_ledger','generation_jobs','audit_events'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;
create policy org_select on public.organizations for select to authenticated using (public.is_org_member(id));
create policy member_select on public.organization_members for select to authenticated using (public.is_org_member(organization_id));
create policy brand_select on public.brands for select to authenticated using (public.is_org_member(organization_id));
create policy idea_select on public.content_ideas for select to authenticated using (
 exists(select 1 from public.brands b where b.id=brand_id and public.is_org_member(b.organization_id)));
create policy asset_select on public.assets for select to authenticated using (
 exists(select 1 from public.brands b where b.id=brand_id and public.is_org_member(b.organization_id)));
create policy post_select on public.posts for select to authenticated using (
 exists(select 1 from public.brands b where b.id=brand_id and public.is_org_member(b.organization_id)));
create policy fbpage_select on public.facebook_pages for select to authenticated using (
 exists(select 1 from public.brands b where b.id=brand_id and public.is_org_member(b.organization_id)));
create policy postrevision_select on public.post_revisions for select to authenticated using (
 exists(select 1 from public.posts p join public.brands b on b.id=p.brand_id
 where p.id=post_id and public.is_org_member(b.organization_id)));
create policy publishjob_select on public.publish_jobs for select to authenticated using (
 exists(select 1 from public.posts p join public.brands b on b.id=p.brand_id
 where p.id=post_id and public.is_org_member(b.organization_id)));
create policy attempts_select on public.publish_attempts for select to authenticated using (
 exists(select 1 from public.publish_jobs j join public.posts p on p.id=j.post_id
 join public.brands b on b.id=p.brand_id where j.id=job_id and public.is_org_member(b.organization_id)));
create policy metrics_select on public.post_metric_snapshots for select to authenticated using (
 exists(select 1 from public.posts p join public.brands b on b.id=p.brand_id
 where p.id=post_id and public.is_org_member(b.organization_id)));
create policy wallet_select on public.credit_wallets for select to authenticated using(public.is_org_member(organization_id));
create policy ledger_select on public.credit_ledger for select to authenticated using(public.is_org_member(organization_id));
create policy generation_select on public.generation_jobs for select to authenticated using (
 exists(select 1 from public.brands b where b.id=brand_id and public.is_org_member(b.organization_id)));
create policy audit_select on public.audit_events for select to authenticated using(public.is_org_member(organization_id));

-- Deliberately no browser-client INSERT/UPDATE/DELETE policies.
-- Server authorizes roles + tenant membership before writes using service role,
-- and persists an audit entry in the same transaction when possible.
-- Never expose service-role or Meta page secrets to the browser.
-- Production hardening: also revoke exposed EXECUTE and privileges as appropriate;
-- test SECURITY DEFINER functions, role changes, quotas and org-creation transaction.
