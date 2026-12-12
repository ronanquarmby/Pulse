-- A succeeded mock image job becomes one draft. No provider is called here.
-- Apply on PULSE project gekfkcocszqqnckyrzsf only. Do not re-apply earlier migrations.

alter table public.generation_jobs
  add column if not exists post_id uuid references public.posts (id);

create unique index if not exists generation_jobs_one_post_idx
  on public.generation_jobs (post_id)
  where post_id is not null;

create or replace function public.draft_from_generation(p_job_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.generation_jobs%rowtype;
  v_org uuid;
  v_rules jsonb;
  v_asset public.assets%rowtype;
  v_caption text;
  v_error text;
  v_post public.posts%rowtype;
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;
  if p_job_id is null then
    raise exception 'validation';
  end if;

  select * into v_job from public.generation_jobs where id = p_job_id for update;
  if v_job.id is null then
    raise exception 'not_found';
  end if;
  if v_job.post_id is not null then
    select * into v_post from public.posts where id = v_job.post_id;
    return jsonb_build_object(
      'id', v_post.id,
      'revision', v_post.revision,
      'state', v_post.state,
      'reused', true
    );
  end if;
  if v_job.status <> 'succeeded' or v_job.kind <> 'image' or v_job.asset_id is null then
    raise exception 'not_ready';
  end if;

  select organization_id, content_rules into v_org, v_rules
  from public.brands
  where id = v_job.brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;

  select * into v_asset
  from public.assets
  where id = v_job.asset_id
    and brand_id = v_job.brand_id;
  if v_asset.id is null or v_asset.state <> 'ready' then
    raise exception 'not_ready';
  end if;

  v_caption := coalesce(nullif(btrim(v_job.result_text), ''), 'Generated draft.');
  v_error := public.caption_rule_error(v_caption, v_rules);
  if v_error is not null then
    v_caption := 'Generated draft.';
    v_error := public.caption_rule_error(v_caption, v_rules);
  end if;
  if v_error is not null then
    raise exception '%', v_error;
  end if;

  insert into public.posts (brand_id, asset_id, caption, state, revision)
  values (v_job.brand_id, v_job.asset_id, v_caption, 'draft', 1)
  returning * into v_post;

  insert into public.post_revisions (post_id, revision, caption, asset_id, edited_by)
  values (v_post.id, 1, v_post.caption, v_post.asset_id, null);

  update public.generation_jobs
  set post_id = v_post.id
  where id = v_job.id;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (
    v_org,
    null,
    'post.created',
    'post',
    v_post.id::text,
    jsonb_build_object('revision', 1, 'generationJobId', v_job.id)
  );

  return jsonb_build_object(
    'id', v_post.id,
    'revision', v_post.revision,
    'state', v_post.state,
    'reused', false
  );
end;
$$;

revoke all on function public.draft_from_generation(uuid) from public;
grant execute on function public.draft_from_generation(uuid) to service_role;
