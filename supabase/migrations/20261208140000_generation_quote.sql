-- Store the chosen model and options, and reserve the quoted credits.
-- The worker still settles these jobs as mock. No provider call is made here.

alter table public.generation_jobs
  add column if not exists settings jsonb not null default '{}'::jsonb;

alter table public.generation_jobs drop constraint if exists generation_jobs_kind_check;
alter table public.generation_jobs
  add constraint generation_jobs_kind_check check (kind in ('caption', 'image', 'video'));

create or replace function public.enqueue_priced_generation(
  p_actor uuid,
  p_brand_id uuid,
  p_kind text,
  p_prompt text,
  p_request_key text,
  p_model text,
  p_settings jsonb,
  p_credits integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_existing public.generation_jobs%rowtype;
  v_budget public.ai_budget%rowtype;
  v_balance integer;
  v_cost numeric(12, 6);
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
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;
  if p_actor is null or p_kind not in ('image', 'video') then
    raise exception 'validation';
  end if;
  if p_request_key is null or length(btrim(p_request_key)) < 8 or length(p_request_key) > 80 then
    raise exception 'validation';
  end if;
  if p_prompt is null or length(btrim(p_prompt)) < 1 or length(p_prompt) > 5000 then
    raise exception 'validation';
  end if;
  if p_model is null or length(btrim(p_model)) < 1 or length(p_model) > 40 then
    raise exception 'validation';
  end if;
  if p_credits is null or p_credits < 1 or p_credits > 20000 then
    raise exception 'validation';
  end if;

  select organization_id into v_org from public.brands where id = p_brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;
  if not exists (
    select 1 from public.organization_members
    where organization_id = v_org
      and user_id = p_actor
      and role in ('owner', 'editor')
  ) then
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
      'estimatedUsd', v_existing.estimated_cost_usd,
      'estimatedCredits', round(v_existing.estimated_cost_usd * 100)::integer
    );
  end if;

  v_cost := p_credits / 100.0;

  select * into v_budget from public.ai_budget where id = 1 for update;
  if v_budget.killed then
    raise exception 'kill_switch';
  end if;

  select credit_balance into v_balance
  from public.credit_wallets
  where organization_id = v_org
  for update;
  if v_balance is null then
    raise exception 'not_found';
  end if;
  if v_balance < p_credits then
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
    insert into public.assets (brand_id, state, mime_type, generation_model, prompt, origin)
    values (p_brand_id, 'pending', 'image/svg+xml', btrim(p_model), btrim(p_prompt), 'generated')
    returning id into v_asset;
  end if;

  insert into public.generation_jobs (
    brand_id, asset_id, status, request_key, provider, model, estimated_cost_usd,
    kind, prompt, origin, attempt_count, settings
  ) values (
    p_brand_id, v_asset, 'queued', p_request_key, 'mock', btrim(p_model), v_cost,
    p_kind, btrim(p_prompt), 'generated', 0, coalesce(p_settings, '{}'::jsonb)
  ) returning id into v_job;

  update public.credit_wallets
  set credit_balance = credit_balance - p_credits,
      credits_reserved = credits_reserved + p_credits
  where organization_id = v_org;

  insert into public.credit_ledger (organization_id, kind, direction, amount, job_ref, idempotency_key)
  values (v_org, 'reserve', 'debit', p_credits, v_job, 'reserve:' || p_request_key);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, p_actor, 'generation.queued', 'generation_job', v_job::text);

  return jsonb_build_object(
    'id', v_job,
    'status', 'queued',
    'kind', p_kind,
    'reused', false,
    'estimatedUsd', v_cost,
    'estimatedCredits', p_credits
  );
end;
$$;

revoke all on function public.enqueue_priced_generation(uuid, uuid, text, text, text, text, jsonb, integer) from public;
grant execute on function public.enqueue_priced_generation(uuid, uuid, text, text, text, text, jsonb, integer) to service_role;
