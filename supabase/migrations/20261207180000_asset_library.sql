-- Stage 09 asset library. Review before applying to gekfkcocszqqnckyrzsf.
-- Signed media URLs last 900 seconds. Uploads are JPEG, PNG, or WebP.

alter table public.assets
  add column origin text not null default 'uploaded' check (origin in ('generated', 'uploaded')),
  add column rights_confirmed boolean not null default false,
  add column byte_size integer check (byte_size is null or (byte_size > 0 and byte_size <= 8388608)),
  add column overlay jsonb,
  add column overlay_revision integer not null default 0 check (overlay_revision >= 0),
  add column export_key text,
  add column export_mime text,
  add column export_sha256 text;

create unique index assets_brand_sha_idx on public.assets (brand_id, sha256) where sha256 is not null;

alter table public.posts add column overlay jsonb;
alter table public.post_revisions add column overlay jsonb;

create or replace function public.register_asset(
  p_brand_id uuid,
  p_storage_key text,
  p_mime text,
  p_width integer,
  p_height integer,
  p_sha256 text,
  p_byte_size integer,
  p_rights boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_existing uuid;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select organization_id into v_org from public.brands where id = p_brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if p_rights is distinct from true then
    raise exception 'rights_required';
  end if;
  if p_mime not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'invalid_image';
  end if;
  if p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' then
    raise exception 'validation';
  end if;
  if p_storage_key is null or p_storage_key !~ ('^org/' || v_org::text || '/brand/' || p_brand_id::text || '/[A-Za-z0-9._-]+$') or p_storage_key like '%..%' then
    raise exception 'validation';
  end if;
  if p_width is null or p_height is null or p_width < 1 or p_height < 1 or p_width > 8192 or p_height > 8192 then
    raise exception 'validation';
  end if;
  if p_byte_size is null or p_byte_size < 1 or p_byte_size > 8388608 then
    raise exception 'file_too_large';
  end if;

  select id into v_existing from public.assets where brand_id = p_brand_id and sha256 = p_sha256;
  if v_existing is not null then
    return jsonb_build_object('id', v_existing, 'reused', true);
  end if;

  begin
    insert into public.assets (
      brand_id, storage_key, mime_type, width, height, sha256, state, origin, rights_confirmed, byte_size
    )
    values (
      p_brand_id, p_storage_key, p_mime, p_width, p_height, p_sha256, 'ready', 'uploaded', true, p_byte_size
    )
    returning id into v_id;
  exception
    when unique_violation then
      select id into v_existing from public.assets where brand_id = p_brand_id and sha256 = p_sha256;
      if v_existing is null then
        raise;
      end if;
      return jsonb_build_object('id', v_existing, 'reused', true);
  end;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, v_user, 'asset.uploaded', 'asset', v_id::text);

  return jsonb_build_object('id', v_id, 'reused', false);
end;
$$;

create or replace function public.attach_generated_file(
  p_asset_id uuid,
  p_storage_key text,
  p_sha256 text,
  p_mime text,
  p_width integer,
  p_height integer,
  p_byte_size integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_brand uuid;
  v_org uuid;
begin
  if coalesce(auth.role(), '') is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;
  select brand_id into v_brand from public.assets where id = p_asset_id;
  if v_brand is null then
    raise exception 'not_found';
  end if;
  select organization_id into v_org from public.brands where id = v_brand;
  if p_storage_key is null or p_storage_key !~ ('^org/' || v_org::text || '/brand/' || v_brand::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'validation';
  end if;
  update public.assets
  set storage_key = p_storage_key,
      sha256 = p_sha256,
      mime_type = p_mime,
      width = p_width,
      height = p_height,
      byte_size = p_byte_size,
      origin = 'generated',
      state = 'ready'
  where id = p_asset_id;
  return p_asset_id;
end;
$$;

create or replace function public.save_asset_overlay(
  p_asset_id uuid,
  p_overlay jsonb,
  p_export_key text,
  p_export_mime text,
  p_export_sha text,
  p_rights boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_brand uuid;
  v_org uuid;
  v_revision integer;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_rights is distinct from true then
    raise exception 'rights_required';
  end if;
  if p_overlay is null or jsonb_typeof(p_overlay) <> 'object' then
    raise exception 'validation';
  end if;
  if coalesce(p_overlay->>'aspect', '') not in ('4:5', '1:1') then
    raise exception 'validation';
  end if;
  if length(coalesce(p_overlay->>'title', '')) > 80 or length(coalesce(p_overlay->>'footer', '')) > 120 then
    raise exception 'overlay_too_long';
  end if;
  select brand_id, overlay_revision into v_brand, v_revision from public.assets where id = p_asset_id for update;
  if v_brand is null then
    raise exception 'not_found';
  end if;
  select organization_id into v_org from public.brands where id = v_brand;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if p_export_key is null or p_export_key !~ ('^org/' || v_org::text || '/brand/' || v_brand::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'validation';
  end if;

  update public.assets
  set overlay = p_overlay,
      overlay_revision = v_revision + 1,
      export_key = p_export_key,
      export_mime = p_export_mime,
      export_sha256 = p_export_sha,
      rights_confirmed = true,
      state = 'ready'
  where id = p_asset_id
  returning overlay_revision into v_revision;

  return jsonb_build_object('id', p_asset_id, 'overlayRevision', v_revision, 'title', p_overlay->>'title', 'footer', p_overlay->>'footer');
end;
$$;

create or replace function public.link_post_asset(
  p_post_id uuid,
  p_asset_id uuid,
  p_expected_revision integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_post public.posts;
  v_org uuid;
  v_overlay jsonb;
  v_rights boolean;
  v_state public.asset_state;
  v_next integer;
  v_post_state public.post_state;
  v_approved_at timestamptz;
  v_approved_by uuid;
  v_scheduled timestamptz;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if v_post.id is null then
    raise exception 'not_found';
  end if;
  select organization_id into v_org from public.brands where id = v_post.brand_id;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if v_post.revision is distinct from p_expected_revision then
    raise exception 'revision_conflict';
  end if;
  if v_post.state in ('publishing', 'published') then
    raise exception 'immutable_post';
  end if;
  select overlay, rights_confirmed, state into v_overlay, v_rights, v_state
  from public.assets
  where id = p_asset_id and brand_id = v_post.brand_id;
  if v_state is null then
    raise exception 'cross_brand_asset';
  end if;
  if v_state <> 'ready' or v_rights is distinct from true then
    raise exception 'asset_not_ready';
  end if;

  v_next := v_post.revision + 1;
  v_post_state := v_post.state;
  v_approved_at := v_post.approved_at;
  v_approved_by := v_post.approved_by;
  v_scheduled := v_post.scheduled_for;
  if v_post.state in ('approved', 'scheduled') then
    update public.publish_jobs
    set status = 'cancelled'
    where post_id = v_post.id and status in ('queued', 'retry');
    v_post_state := 'draft';
    v_approved_at := null;
    v_approved_by := null;
    v_scheduled := null;
  end if;

  update public.posts
  set asset_id = p_asset_id,
      overlay = v_overlay,
      state = v_post_state,
      revision = v_next,
      approved_at = v_approved_at,
      approved_by = v_approved_by,
      scheduled_for = v_scheduled
  where id = v_post.id;

  insert into public.post_revisions (post_id, brand_id, revision, caption, asset_id, edited_by, overlay)
  values (v_post.id, v_post.brand_id, v_next, v_post.caption, p_asset_id, v_user, v_overlay);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (v_org, v_user, 'post.overlay', 'post', v_post.id::text, jsonb_build_object('revision', v_next));

  return jsonb_build_object('id', v_post.id, 'revision', v_next, 'state', v_post_state, 'assetId', p_asset_id);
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
  v_org uuid;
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

  select organization_id into v_org from public.brands where id = v_job.brand_id;
  return jsonb_build_object(
    'id', v_job.id,
    'brandId', v_job.brand_id,
    'organizationId', v_org,
    'kind', v_job.kind,
    'prompt', v_job.prompt,
    'attemptCount', v_job.attempt_count,
    'estimatedUsd', v_job.estimated_cost_usd,
    'assetId', v_job.asset_id
  );
end;
$$;

revoke all on function public.register_asset(uuid, text, text, integer, integer, text, integer, boolean) from public;
revoke all on function public.attach_generated_file(uuid, text, text, text, integer, integer, integer) from public;
revoke all on function public.save_asset_overlay(uuid, jsonb, text, text, text, boolean) from public;
revoke all on function public.link_post_asset(uuid, uuid, integer) from public;
grant execute on function public.register_asset(uuid, text, text, integer, integer, text, integer, boolean) to authenticated;
grant execute on function public.save_asset_overlay(uuid, jsonb, text, text, text, boolean) to authenticated;
grant execute on function public.link_post_asset(uuid, uuid, integer) to authenticated;
grant execute on function public.attach_generated_file(uuid, text, text, text, integer, integer, integer) to service_role;
