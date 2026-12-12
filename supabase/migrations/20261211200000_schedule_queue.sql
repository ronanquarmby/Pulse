-- Stage 12: schedule an approved post and claim the publish job once.
-- Mock settlement does not call Facebook. An ambiguous result is not retried.

alter table public.posts add column if not exists schedule_timezone text;

create or replace function public.schedule_post(
  p_post_id uuid,
  p_expected_revision integer,
  p_due_at timestamptz,
  p_timezone text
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
  v_asset public.assets;
  v_job public.publish_jobs;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_timezone is null or p_timezone !~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$' then
    raise exception 'invalid_timezone';
  end if;
  if p_due_at is null or p_due_at <= now() + interval '30 seconds' then
    raise exception 'due_in_past';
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
  if v_post.state = 'scheduled' or exists (
    select 1 from public.publish_jobs
    where post_id = v_post.id and status in ('queued', 'running', 'retry')
  ) then
    raise exception 'already_scheduled';
  end if;
  if v_post.state <> 'approved' then
    raise exception 'not_approved';
  end if;
  select * into v_asset from public.assets where id = v_post.asset_id and brand_id = v_post.brand_id;
  if v_asset.id is null or v_asset.state <> 'ready' then
    raise exception 'asset_not_ready';
  end if;

  update public.posts
  set state = 'scheduled',
      scheduled_for = p_due_at,
      schedule_timezone = p_timezone,
      last_error = null
  where id = v_post.id
  returning * into v_post;

  insert into public.publish_jobs (post_id, idempotency_key, status, due_at)
  values (
    v_post.id,
    'post:' || v_post.id::text || ':rev:' || v_post.revision::text || ':' || gen_random_uuid()::text,
    'queued',
    p_due_at
  )
  returning * into v_job;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (
    v_org, v_user, 'post.scheduled', 'post', v_post.id::text,
    jsonb_build_object('revision', v_post.revision, 'dueAt', p_due_at, 'timezone', p_timezone)
  );

  return jsonb_build_object(
    'id', v_post.id,
    'state', v_post.state,
    'revision', v_post.revision,
    'scheduledFor', v_post.scheduled_for,
    'timezone', v_post.schedule_timezone,
    'jobId', v_job.id
  );
end;
$$;

create or replace function public.cancel_schedule(p_post_id uuid, p_expected_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_post public.posts;
  v_org uuid;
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
  if v_post.state <> 'scheduled' then
    raise exception 'not_scheduled';
  end if;

  update public.publish_jobs
  set status = 'cancelled',
      lease_owner = null,
      lease_until = null,
      next_attempt_at = null
  where post_id = v_post.id
    and status in ('queued', 'retry');

  update public.posts
  set state = 'approved',
      scheduled_for = null,
      schedule_timezone = null
  where id = v_post.id
  returning * into v_post;

  insert into public.audit_events (organization_id, actor_user_id, action, target_type, target_id, details)
  values (
    v_org, v_user, 'post.unscheduled', 'post', v_post.id::text,
    jsonb_build_object('revision', v_post.revision)
  );

  return jsonb_build_object('id', v_post.id, 'state', v_post.state, 'revision', v_post.revision);
end;
$$;

create or replace function public.claim_publish_service()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.publish_jobs;
  v_post public.posts;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;

  update public.publish_jobs job
  set status = 'needs_review',
      lease_owner = null,
      lease_until = null
  where job.status = 'running'
    and job.lease_until < now()
    and job.attempts >= 3;
  update public.posts post
  set state = 'needs_review',
      last_error = 'The publish lease expired and was not sent again.'
  where post.state = 'publishing'
    and exists (
      select 1 from public.publish_jobs job
      where job.post_id = post.id and job.status = 'needs_review' and job.lease_until is null and job.attempts >= 3
    );

  update public.publish_jobs job
  set status = 'retry',
      lease_owner = null,
      lease_until = null,
      next_attempt_at = now()
  where job.status = 'running'
    and job.lease_until < now()
    and job.attempts < 3;

  select * into v_job
  from public.publish_jobs
  where status in ('queued', 'retry')
    and due_at <= now()
    and (next_attempt_at is null or next_attempt_at <= now())
    and attempts < 3
  order by due_at
  limit 1
  for update skip locked;
  if v_job.id is null then
    return null;
  end if;

  update public.publish_jobs
  set status = 'running',
      attempts = attempts + 1,
      lease_owner = 'pulse-worker',
      lease_until = now() + interval '2 minutes',
      next_attempt_at = null
  where id = v_job.id
  returning * into v_job;

  update public.posts
  set state = 'publishing'
  where id = v_job.post_id
    and state = 'scheduled'
  returning * into v_post;

  return jsonb_build_object(
    'id', v_job.id,
    'postId', v_job.post_id,
    'attempts', v_job.attempts,
    'dueAt', v_job.due_at
  );
end;
$$;

create or replace function public.settle_publish_mock(p_job_id uuid, p_outcome text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.publish_jobs;
  v_post public.posts;
  v_wait integer;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'unauthorized';
  end if;
  if p_outcome not in ('published', 'retryable', 'ambiguous') then
    raise exception 'validation';
  end if;
  select * into v_job from public.publish_jobs where id = p_job_id for update;
  if v_job.id is null then
    raise exception 'not_found';
  end if;
  if v_job.status = 'succeeded' or v_job.status = 'needs_review' then
    raise exception 'not_running';
  end if;
  if v_job.status <> 'running' then
    raise exception 'not_running';
  end if;
  select * into v_post from public.posts where id = v_job.post_id for update;

  if p_outcome = 'published' then
    update public.publish_jobs
    set status = 'succeeded',
        lease_owner = null,
        lease_until = null,
        last_error_code = 'mock',
        last_error_text = 'Mock mode. Nothing was sent to Facebook.'
    where id = v_job.id;
    update public.posts
    set state = 'published',
        published_at = now(),
        last_error = null
    where id = v_post.id
      and state in ('publishing', 'scheduled');
    insert into public.publish_attempts (job_id, outcome, details)
    values (v_job.id, 'reconciled', jsonb_build_object('mode', 'mock'));
  elsif p_outcome = 'ambiguous' then
    update public.publish_jobs
    set status = 'needs_review',
        lease_owner = null,
        lease_until = null,
        last_error_code = 'ambiguous',
        last_error_text = 'The result was unclear, so this post was not sent again.'
    where id = v_job.id;
    update public.posts
    set state = 'needs_review',
        last_error = 'The result was unclear, so this post was not sent again.'
    where id = v_post.id;
    insert into public.publish_attempts (job_id, outcome, details)
    values (v_job.id, 'ambiguous', jsonb_build_object('retry', false));
  else
    if v_job.attempts >= 3 then
      update public.publish_jobs
      set status = 'needs_review',
          lease_owner = null,
          lease_until = null,
          last_error_code = 'retry_exhausted',
          last_error_text = 'Mock publish failed and was not retried again.'
      where id = v_job.id;
      update public.posts
      set state = 'needs_review',
          last_error = 'Mock publish failed and was not retried again.'
      where id = v_post.id;
      insert into public.publish_attempts (job_id, outcome, details)
      values (v_job.id, 'needs_review', jsonb_build_object('retry', false));
    else
      v_wait := v_job.attempts * 30 + (floor(extract(epoch from now()))::integer % 15);
      update public.publish_jobs
      set status = 'retry',
          lease_owner = null,
          lease_until = null,
          next_attempt_at = now() + make_interval(secs => v_wait),
          last_error_code = 'retryable',
          last_error_text = 'A retry-safe mock failure will wait before another attempt.'
      where id = v_job.id;
      update public.posts
      set state = 'scheduled',
          last_error = 'A retry-safe mock failure will wait before another attempt.'
      where id = v_post.id
        and state = 'publishing';
      insert into public.publish_attempts (job_id, outcome, details)
      values (v_job.id, 'failed', jsonb_build_object('retry', true, 'waitSeconds', v_wait));
    end if;
  end if;

  return jsonb_build_object('id', v_job.id, 'outcome', p_outcome);
end;
$$;

revoke all on function public.schedule_post(uuid, integer, timestamptz, text) from public;
revoke all on function public.cancel_schedule(uuid, integer) from public;
revoke all on function public.claim_publish_service() from public;
revoke all on function public.settle_publish_mock(uuid, text) from public;
grant execute on function public.schedule_post(uuid, integer, timestamptz, text) to authenticated;
grant execute on function public.cancel_schedule(uuid, integer) to authenticated;
grant execute on function public.claim_publish_service() to service_role;
grant execute on function public.settle_publish_mock(uuid, text) to service_role;

notify pgrst, 'reload schema';
