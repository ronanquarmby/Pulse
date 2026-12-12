-- Stage 08 generation credits. Review before applying to gekfkcocszqqnckyrzsf.
-- Holds are integer credits where 1 credit is $0.01. A mock success releases the hold.

alter table public.generation_jobs
  add column kind text not null default 'caption' check (kind in ('caption', 'image')),
  add column prompt text not null default '',
  add column result_text text,
  add column result_url text,
  add column origin text not null default 'generated' check (origin in ('generated', 'uploaded')),
  add column next_attempt_at timestamptz,
  add column lease_owner text,
  add column lease_until timestamptz;

create table public.ai_budget (
  id integer primary key check (id = 1),
  total_cap_usd numeric(12, 2) not null default 120 check (total_cap_usd >= 0 and total_cap_usd <= 120),
  daily_cap_usd numeric(12, 2) not null default 4 check (daily_cap_usd >= 0 and daily_cap_usd <= 4),
  org_daily_cap_usd numeric(12, 2) not null default 2 check (org_daily_cap_usd >= 0 and org_daily_cap_usd <= 4),
  monthly_cap_usd numeric(12, 2) not null default 120 check (monthly_cap_usd >= 0 and monthly_cap_usd <= 120),
  killed boolean not null default false,
  requests_per_minute integer not null default 6 check (requests_per_minute > 0)
);

insert into public.ai_budget (id) values (1);

alter table public.ai_budget enable row level security;
alter table public.ai_budget force row level security;
revoke all on public.ai_budget from anon, authenticated;

create or replace function public.ai_committed_usd(p_org uuid, p_since timestamptz)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(
    case
      when j.status in ('queued', 'running', 'retry') then j.estimated_cost_usd
      else coalesce(j.actual_cost_usd, 0)
    end
  ), 0)
  from public.generation_jobs j
  join public.brands b on b.id = j.brand_id
  where (p_org is null or b.organization_id = p_org)
    and (p_since is null or j.created_at >= p_since);
$$;

revoke all on function public.ai_committed_usd(uuid, timestamptz) from public;

create or replace function public.enqueue_generation(
  p_brand_id uuid,
  p_kind text,
  p_prompt text,
  p_request_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_existing public.generation_jobs%rowtype;
  v_budget public.ai_budget%rowtype;
  v_balance integer;
  v_reserved integer;
  v_cost numeric(12, 6);
  v_credits integer;
  v_model text;
  v_asset uuid;
  v_job uuid;
  v_recent integer;
  v_org_day numeric;
  v_project_day numeric;
  v_month numeric;
  v_total numeric;
  v_day timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  v_month_start timestamptz := date_trunc('month', now() at time zone 'UTC') at time zone 'UTC';
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_kind not in ('caption', 'image') or p_request_key is null or length(btrim(p_request_key)) < 8 then
    raise exception 'validation';
  end if;
  if p_prompt is null or length(btrim(p_prompt)) < 1 or length(p_prompt) > 2000 then
    raise exception 'validation';
  end if;

  select organization_id into v_org from public.brands where id = p_brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;

  select * into v_existing from public.generation_jobs where request_key = p_request_key;
  if v_existing.id is not null then
    if v_existing.brand_id <> p_brand_id then
      raise exception 'duplicate_request';
    end if;
    return jsonb_build_object(
      'id', v_existing.id,
      'status', v_existing.status,
      'kind', v_existing.kind,
      'reused', true,
      'estimatedUsd', v_existing.estimated_cost_usd
    );
  end if;

  if p_kind = 'caption' then
    v_cost := 0.02;
    v_model := 'gpt-5.4-mini';
  else
    v_cost := 0.20;
    v_model := 'gpt-image-2.6-flare';
  end if;
  v_credits := round(v_cost * 100)::integer;

  select * into v_budget from public.ai_budget where id = 1 for update;
  if v_budget.killed then
    raise exception 'kill_switch';
  end if;

  select credit_balance, credits_reserved
    into v_balance, v_reserved
  from public.credit_wallets
  where organization_id = v_org
  for update;
  if v_balance is null then
    raise exception 'not_found';
  end if;
  if v_balance < v_credits then
    raise exception 'insufficient_credits';
  end if;

  select count(*) into v_recent
  from public.generation_jobs j
  join public.brands b on b.id = j.brand_id
  where b.organization_id = v_org
    and j.created_at > now() - interval '1 minute';
  if v_recent >= v_budget.requests_per_minute then
    raise exception 'rate_limited';
  end if;

  v_org_day := public.ai_committed_usd(v_org, v_day);
  v_project_day := public.ai_committed_usd(null, v_day);
  v_month := public.ai_committed_usd(null, v_month_start);
  v_total := public.ai_committed_usd(null, null);
  if v_org_day + v_cost > v_budget.org_daily_cap_usd then
    raise exception 'org_daily_cap';
  end if;
  if v_project_day + v_cost > v_budget.daily_cap_usd then
    raise exception 'project_daily_cap';
  end if;
  if v_month + v_cost > v_budget.monthly_cap_usd then
    raise exception 'monthly_cap';
  end if;
  if v_total + v_cost > v_budget.total_cap_usd then
    raise exception 'project_total_cap';
  end if;

  if p_kind = 'image' then
    insert into public.assets (brand_id, state, mime_type, generation_model, prompt)
    values (p_brand_id, 'pending', 'image/svg+xml', v_model, btrim(p_prompt))
    returning id into v_asset;
  end if;

  insert into public.generation_jobs (
    brand_id, asset_id, status, request_key, provider, model, estimated_cost_usd,
    kind, prompt, origin, attempt_count
  ) values (
    p_brand_id, v_asset, 'queued', p_request_key, 'mock', v_model, v_cost,
    p_kind, btrim(p_prompt), 'generated', 0
  ) returning id into v_job;

  update public.credit_wallets
  set credit_balance = credit_balance - v_credits,
      credits_reserved = credits_reserved + v_credits
  where organization_id = v_org;

  insert into public.credit_ledger (organization_id, kind, direction, amount, job_ref, idempotency_key)
  values (v_org, 'reserve', 'debit', v_credits, v_job, 'reserve:' || p_request_key);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, v_user, 'generation.queued', 'generation_job', v_job::text);

  return jsonb_build_object(
    'id', v_job,
    'status', 'queued',
    'kind', p_kind,
    'reused', false,
    'estimatedUsd', v_cost,
    'estimatedCredits', v_credits
  );
end;
$$;

create or replace function public.claim_generation()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_job public.generation_jobs%rowtype;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;

  with picked as (
    select j.id
    from public.generation_jobs j
    join public.brands b on b.id = j.brand_id
    where j.status in ('queued', 'retry')
      and public.can_edit_org(b.organization_id)
      and (j.next_attempt_at is null or j.next_attempt_at <= now())
    order by j.created_at
    for update of j skip locked
    limit 1
  )
  update public.generation_jobs as job
  set status = 'running',
      attempt_count = job.attempt_count + 1,
      lease_owner = v_user::text,
      lease_until = now() + interval '2 minutes',
      next_attempt_at = null
  from picked
  where job.id = picked.id
  returning job.* into v_job;

  if v_job.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_job.id,
    'brandId', v_job.brand_id,
    'kind', v_job.kind,
    'prompt', v_job.prompt,
    'attemptCount', v_job.attempt_count,
    'estimatedUsd', v_job.estimated_cost_usd,
    'assetId', v_job.asset_id
  );
end;
$$;

create or replace function public.settle_generation(
  p_job_id uuid,
  p_outcome text,
  p_actual_usd numeric,
  p_result_text text,
  p_result_url text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.generation_jobs%rowtype;
  v_org uuid;
  v_held integer;
  v_capture integer;
  v_release integer;
  v_actual numeric(12, 6);
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;
  if p_outcome not in ('succeeded', 'failed', 'billed_failure', 'timeout', 'unavailable') then
    raise exception 'validation';
  end if;

  select * into v_job from public.generation_jobs where id = p_job_id for update;
  if v_job.id is null then
    raise exception 'not_found';
  end if;
  if v_job.status <> 'running' then
    raise exception 'not_running';
  end if;

  select organization_id into v_org from public.brands where id = v_job.brand_id;
  select credits_reserved into v_held from public.credit_wallets where organization_id = v_org for update;
  v_held := round(v_job.estimated_cost_usd * 100)::integer;
  v_actual := greatest(coalesce(p_actual_usd, 0), 0);
  if v_actual > v_job.estimated_cost_usd then
    raise exception 'project_total_cap';
  end if;

  if p_outcome = 'timeout' and v_job.attempt_count < 2 then
    update public.generation_jobs
    set status = 'retry',
        next_attempt_at = now() + interval '30 seconds',
        error = 'timeout',
        lease_until = null
    where id = v_job.id;
    return jsonb_build_object('id', v_job.id, 'status', 'retry');
  end if;

  if p_outcome in ('failed', 'unavailable', 'timeout') then
    v_actual := 0;
  end if;
  if p_outcome = 'billed_failure' and v_actual <= 0 then
    raise exception 'validation';
  end if;

  v_capture := least(v_held, round(v_actual * 100)::integer);
  v_release := v_held - v_capture;

  update public.credit_wallets
  set credits_reserved = credits_reserved - v_held,
      credit_balance = credit_balance + v_release
  where organization_id = v_org;

  if v_capture > 0 then
    insert into public.credit_ledger (organization_id, kind, direction, amount, job_ref, idempotency_key)
    values (v_org, 'capture', 'debit', v_capture, v_job.id, 'capture:' || v_job.id::text);
  end if;
  if v_release > 0 then
    insert into public.credit_ledger (organization_id, kind, direction, amount, job_ref, idempotency_key)
    values (v_org, 'release', 'credit', v_release, v_job.id, 'release:' || v_job.id::text);
  end if;

  update public.generation_jobs
  set status = case
        when p_outcome = 'succeeded' then 'succeeded'::public.job_state
        when p_outcome = 'billed_failure' then 'needs_review'::public.job_state
        else 'dead'::public.job_state
      end,
      actual_cost_usd = v_actual,
      result_text = p_result_text,
      result_url = p_result_url,
      error = case when p_outcome = 'succeeded' then null else p_outcome end,
      lease_until = null
  where id = v_job.id;

  if v_job.asset_id is not null and p_outcome = 'succeeded' then
    update public.assets
    set state = 'ready',
        mime_type = 'image/svg+xml'
    where id = v_job.asset_id;
  elsif v_job.asset_id is not null then
    update public.assets set state = 'failed', failure_reason = p_outcome where id = v_job.asset_id;
  end if;

  return jsonb_build_object('id', v_job.id, 'status', p_outcome, 'actualUsd', v_actual);
end;
$$;

create or replace function public.claim_generation_service()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.generation_jobs%rowtype;
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;

  with picked as (
    select j.id
    from public.generation_jobs j
    where j.status in ('queued', 'retry')
      and (j.next_attempt_at is null or j.next_attempt_at <= now())
    order by j.created_at
    for update of j skip locked
    limit 1
  )
  update public.generation_jobs as job
  set status = 'running',
      attempt_count = job.attempt_count + 1,
      lease_owner = 'worker',
      lease_until = now() + interval '2 minutes',
      next_attempt_at = null
  from picked
  where job.id = picked.id
  returning job.* into v_job;

  if v_job.id is null then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_job.id,
    'brandId', v_job.brand_id,
    'kind', v_job.kind,
    'prompt', v_job.prompt,
    'attemptCount', v_job.attempt_count,
    'estimatedUsd', v_job.estimated_cost_usd,
    'assetId', v_job.asset_id
  );
end;
$$;

revoke all on function public.enqueue_generation(uuid, text, text, text) from public;
revoke all on function public.claim_generation() from public;
revoke all on function public.claim_generation_service() from public;
revoke all on function public.settle_generation(uuid, text, numeric, text, text) from public;
grant execute on function public.enqueue_generation(uuid, text, text, text) to authenticated;
grant execute on function public.claim_generation() to authenticated;
grant execute on function public.claim_generation_service() to service_role;
grant execute on function public.settle_generation(uuid, text, numeric, text, text) to service_role;
