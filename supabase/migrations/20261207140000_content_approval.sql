-- Stage 07 content writes. Browser roles still have no table insert, update, or delete.
-- These functions run as the migration owner and check the signed-in member themselves.
-- Do not push to gekfkcocszqqnckyrzsf until the owner reviews this file with Stage 06.

create or replace function public.caption_rule_error(p_caption text, p_rules jsonb)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_limit integer := coalesce((p_rules ->> 'captionLimit')::integer, 120);
  v_word text;
begin
  if p_caption is null then
    return 'validation';
  end if;
  if v_limit < 20 or v_limit > 2200 then
    return 'validation';
  end if;
  if length(p_caption) > v_limit then
    return 'caption_too_long';
  end if;
  if jsonb_typeof(p_rules -> 'forbiddenWords') = 'array' then
    for v_word in
      select jsonb_array_elements_text(p_rules -> 'forbiddenWords')
    loop
      if length(btrim(v_word)) > 0 and position(lower(btrim(v_word)) in lower(p_caption)) > 0 then
        return 'forbidden_words';
      end if;
    end loop;
  end if;
  return null;
end;
$$;

create or replace function public.aspect_matches(p_rules jsonb, p_width integer, p_height integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_width is null or p_height is null or p_height = 0 then false
    when coalesce(p_rules ->> 'aspectRatio', '4:5') = '1:1'
      then abs((p_width::numeric / p_height) - 1) <= 0.02
    else abs((p_width::numeric / p_height) - 0.8) <= 0.02
  end;
$$;

create or replace function public.create_brand(
  p_organization_id uuid,
  p_name text,
  p_niche text,
  p_audience_description text,
  p_tone text,
  p_timezone text,
  p_rules jsonb,
  p_hashtags text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if not public.can_edit_org(p_organization_id) then
    raise exception 'forbidden';
  end if;
  if length(v_name) < 1 or length(v_name) > 120 then
    raise exception 'validation';
  end if;
  if p_timezone is null or p_timezone !~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$' then
    raise exception 'validation';
  end if;
  if p_rules is null or jsonb_typeof(p_rules) <> 'object' then
    raise exception 'validation';
  end if;

  insert into public.brands (
    organization_id, name, niche, audience_description, tone, timezone, content_rules, default_hashtags
  )
  values (
    p_organization_id, v_name, nullif(btrim(coalesce(p_niche, '')), ''),
    nullif(btrim(coalesce(p_audience_description, '')), ''),
    nullif(btrim(coalesce(p_tone, '')), ''),
    p_timezone, p_rules, coalesce(p_hashtags, '{}')
  )
  returning id into v_id;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (p_organization_id, v_user, 'brand.created', 'brand', v_id::text);

  return v_id;
end;
$$;

create or replace function public.update_brand(
  p_brand_id uuid,
  p_name text,
  p_niche text,
  p_audience_description text,
  p_tone text,
  p_timezone text,
  p_rules jsonb,
  p_hashtags text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_name text := btrim(coalesce(p_name, ''));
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
  if length(v_name) < 1 or length(v_name) > 120 or p_timezone !~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$' then
    raise exception 'validation';
  end if;
  if p_rules is null or jsonb_typeof(p_rules) <> 'object' then
    raise exception 'validation';
  end if;

  update public.brands
  set name = v_name,
      niche = nullif(btrim(coalesce(p_niche, '')), ''),
      audience_description = nullif(btrim(coalesce(p_audience_description, '')), ''),
      tone = nullif(btrim(coalesce(p_tone, '')), ''),
      timezone = p_timezone,
      content_rules = p_rules,
      default_hashtags = coalesce(p_hashtags, '{}')
  where id = p_brand_id;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, v_user, 'brand.updated', 'brand', p_brand_id::text);

  return p_brand_id;
end;
$$;

create or replace function public.create_idea(
  p_brand_id uuid,
  p_topic text,
  p_angle text,
  p_audience_hook text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_id uuid;
  v_topic text := btrim(coalesce(p_topic, ''));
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
  if length(v_topic) < 2 or length(v_topic) > 160 then
    raise exception 'validation';
  end if;

  insert into public.content_ideas (brand_id, topic, angle, audience_hook, created_by)
  values (
    p_brand_id, v_topic,
    nullif(btrim(coalesce(p_angle, '')), ''),
    nullif(btrim(coalesce(p_audience_hook, '')), ''),
    v_user
  )
  returning id into v_id;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id)
  values (v_org, v_user, 'idea.created', 'idea', v_id::text);

  return v_id;
end;
$$;

create or replace function public.create_post(
  p_brand_id uuid,
  p_asset_id uuid,
  p_caption text,
  p_idea_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_rules jsonb;
  v_error text;
  v_post public.posts;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select organization_id, content_rules into v_org, v_rules from public.brands where id = p_brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if p_asset_id is not null and not exists (
    select 1 from public.assets where id = p_asset_id and brand_id = p_brand_id
  ) then
    raise exception 'cross_brand_asset';
  end if;
  if p_idea_id is not null and not exists (
    select 1 from public.content_ideas where id = p_idea_id and brand_id = p_brand_id
  ) then
    raise exception 'cross_brand_asset';
  end if;
  v_error := public.caption_rule_error(coalesce(p_caption, ''), v_rules);
  if v_error is not null then
    raise exception '%', v_error;
  end if;

  insert into public.posts (brand_id, asset_id, idea_id, caption, state, revision)
  values (p_brand_id, p_asset_id, p_idea_id, coalesce(p_caption, ''), 'draft', 1)
  returning * into v_post;

  insert into public.post_revisions (post_id, revision, caption, asset_id, edited_by)
  values (v_post.id, 1, v_post.caption, v_post.asset_id, v_user);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (v_org, v_user, 'post.created', 'post', v_post.id::text, jsonb_build_object('revision', 1));

  return jsonb_build_object(
    'id', v_post.id,
    'brandId', v_post.brand_id,
    'assetId', v_post.asset_id,
    'caption', v_post.caption,
    'state', v_post.state,
    'revision', v_post.revision
  );
end;
$$;

create or replace function public.update_post(
  p_post_id uuid,
  p_caption text,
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
  v_rules jsonb;
  v_error text;
  v_state public.post_state;
  v_revision integer;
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
  select organization_id, content_rules into v_org, v_rules from public.brands where id = v_post.brand_id;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if v_post.revision is distinct from p_expected_revision then
    raise exception 'revision_conflict';
  end if;
  if v_post.state in ('publishing', 'published') then
    raise exception 'immutable_post';
  end if;
  if p_asset_id is not null and not exists (
    select 1 from public.assets where id = p_asset_id and brand_id = v_post.brand_id
  ) then
    raise exception 'cross_brand_asset';
  end if;
  v_error := public.caption_rule_error(coalesce(p_caption, ''), v_rules);
  if v_error is not null then
    raise exception '%', v_error;
  end if;

  if v_post.caption is not distinct from coalesce(p_caption, '') and v_post.asset_id is not distinct from p_asset_id then
    return jsonb_build_object(
      'id', v_post.id, 'brandId', v_post.brand_id, 'assetId', v_post.asset_id,
      'caption', v_post.caption, 'state', v_post.state, 'revision', v_post.revision
    );
  end if;

  v_state := v_post.state;
  v_revision := v_post.revision + 1;
  v_approved_at := v_post.approved_at;
  v_approved_by := v_post.approved_by;
  v_scheduled := v_post.scheduled_for;
  if v_post.state in ('approved', 'scheduled') then
    update public.publish_jobs
    set status = 'cancelled'
    where post_id = v_post.id and status in ('queued', 'retry');
    v_state := 'draft';
    v_approved_at := null;
    v_approved_by := null;
    v_scheduled := null;
  end if;

  update public.posts
  set caption = coalesce(p_caption, ''),
      asset_id = p_asset_id,
      state = v_state,
      revision = v_revision,
      approved_at = v_approved_at,
      approved_by = v_approved_by,
      scheduled_for = v_scheduled
  where id = v_post.id
  returning * into v_post;

  insert into public.post_revisions (post_id, revision, caption, asset_id, edited_by)
  values (v_post.id, v_post.revision, v_post.caption, v_post.asset_id, v_user);

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (
    v_org, v_user, 'post.revised', 'post', v_post.id::text,
    jsonb_build_object('revision', v_post.revision, 'state', v_post.state)
  );

  return jsonb_build_object(
    'id', v_post.id, 'brandId', v_post.brand_id, 'assetId', v_post.asset_id,
    'caption', v_post.caption, 'state', v_post.state, 'revision', v_post.revision
  );
end;
$$;

create or replace function public.approve_post(p_post_id uuid, p_expected_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_post public.posts;
  v_org uuid;
  v_rules jsonb;
  v_asset public.assets;
  v_error text;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select * into v_post from public.posts where id = p_post_id for update;
  if v_post.id is null then
    raise exception 'not_found';
  end if;
  select organization_id, content_rules into v_org, v_rules from public.brands where id = v_post.brand_id;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  if v_post.revision is distinct from p_expected_revision then
    raise exception 'revision_conflict';
  end if;
  if v_post.state not in ('draft', 'review') then
    raise exception 'not_approvable';
  end if;
  v_error := public.caption_rule_error(v_post.caption, v_rules);
  if v_error is not null then
    raise exception '%', v_error;
  end if;
  if v_post.asset_id is null then
    raise exception 'asset_required';
  end if;
  select * into v_asset from public.assets where id = v_post.asset_id and brand_id = v_post.brand_id;
  if v_asset.id is null then
    raise exception 'cross_brand_asset';
  end if;
  if v_asset.state <> 'ready' then
    raise exception 'asset_not_ready';
  end if;
  if not public.aspect_matches(v_rules, v_asset.width, v_asset.height) then
    raise exception 'aspect_mismatch';
  end if;

  update public.posts
  set state = 'approved',
      approved_by = v_user,
      approved_at = now()
  where id = v_post.id
  returning * into v_post;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (
    v_org, v_user, 'post.approved', 'post', v_post.id::text,
    jsonb_build_object('revision', v_post.revision)
  );

  return jsonb_build_object(
    'id', v_post.id, 'brandId', v_post.brand_id, 'assetId', v_post.asset_id,
    'caption', v_post.caption, 'state', v_post.state, 'revision', v_post.revision,
    'approvedAt', v_post.approved_at
  );
end;
$$;

revoke all on function public.caption_rule_error(text, jsonb) from public;
revoke all on function public.aspect_matches(jsonb, integer, integer) from public;
revoke all on function public.create_brand(uuid, text, text, text, text, text, jsonb, text[]) from public;
revoke all on function public.update_brand(uuid, text, text, text, text, text, jsonb, text[]) from public;
revoke all on function public.create_idea(uuid, text, text, text) from public;
revoke all on function public.create_post(uuid, uuid, text, uuid) from public;
revoke all on function public.update_post(uuid, text, uuid, integer) from public;
revoke all on function public.approve_post(uuid, integer) from public;

grant execute on function public.create_brand(uuid, text, text, text, text, text, jsonb, text[]) to authenticated;
grant execute on function public.update_brand(uuid, text, text, text, text, text, jsonb, text[]) to authenticated;
grant execute on function public.create_idea(uuid, text, text, text) to authenticated;
grant execute on function public.create_post(uuid, uuid, text, uuid) to authenticated;
grant execute on function public.update_post(uuid, text, uuid, integer) to authenticated;
grant execute on function public.approve_post(uuid, integer) to authenticated;
