-- Stage 10 Meta connection.
-- Review before applying. Do not run this against a remote database until the owner asks.
-- Page tokens are stored as app-encrypted envelopes. The encryption key is not in Postgres.
-- This migration does not publish anything.

create table public.meta_oauth_states (
  id uuid primary key default gen_random_uuid(),
  state_hash text not null unique,
  user_id uuid not null references auth.users (id),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  expires_at timestamptz not null,
  exchanged_at timestamptz,
  used_at timestamptz,
  candidates_ciphertext text,
  created_at timestamptz not null default now(),
  check (state_hash ~ '^[a-f0-9]{64}$'),
  check (candidates_ciphertext is null or candidates_ciphertext ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$')
);

create table public.meta_page_secrets (
  id uuid primary key default gen_random_uuid(),
  ciphertext text not null,
  created_at timestamptz not null default now(),
  check (ciphertext ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$')
);

alter table public.meta_oauth_states enable row level security;
alter table public.meta_page_secrets enable row level security;
alter table public.meta_oauth_states force row level security;
alter table public.meta_page_secrets force row level security;
revoke all on public.meta_oauth_states, public.meta_page_secrets from anon, authenticated;

create or replace function public.begin_meta_oauth(p_brand_id uuid, p_state_hash text, p_expires_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_state_hash is null or p_state_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'validation';
  end if;
  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '15 minutes' then
    raise exception 'validation';
  end if;
  select organization_id into v_org from public.brands where id = p_brand_id;
  if v_org is null then
    raise exception 'not_found';
  end if;
  if not public.can_edit_org(v_org) then
    raise exception 'forbidden';
  end if;
  insert into public.meta_oauth_states (state_hash, user_id, organization_id, brand_id, expires_at)
  values (p_state_hash, v_user, v_org, p_brand_id, p_expires_at)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.open_meta_oauth(p_state_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.meta_oauth_states%rowtype;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select * into v_row from public.meta_oauth_states where state_hash = p_state_hash;
  if v_row.id is null then
    raise exception 'state_not_found';
  end if;
  if v_row.user_id <> v_user then
    raise exception 'state_mismatch';
  end if;
  if v_row.used_at is not null or v_row.exchanged_at is not null then
    raise exception 'state_replayed';
  end if;
  if v_row.expires_at <= now() then
    raise exception 'state_expired';
  end if;
  update public.meta_oauth_states set exchanged_at = now() where id = v_row.id;
  return jsonb_build_object('brandId', v_row.brand_id, 'organizationId', v_row.organization_id);
end;
$$;

create or replace function public.save_meta_candidates(p_state_hash text, p_ciphertext text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.meta_oauth_states%rowtype;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_ciphertext is null or p_ciphertext !~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then
    raise exception 'token_refused';
  end if;
  select * into v_row from public.meta_oauth_states where state_hash = p_state_hash;
  if v_row.id is null then
    raise exception 'state_not_found';
  end if;
  if v_row.user_id <> v_user then
    raise exception 'state_mismatch';
  end if;
  if v_row.used_at is not null or v_row.exchanged_at is null then
    raise exception 'state_replayed';
  end if;
  if v_row.expires_at <= now() then
    raise exception 'state_expired';
  end if;
  update public.meta_oauth_states set candidates_ciphertext = p_ciphertext where id = v_row.id;
end;
$$;

create or replace function public.read_meta_candidates(p_state_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.meta_oauth_states%rowtype;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  select * into v_row from public.meta_oauth_states where state_hash = p_state_hash;
  if v_row.id is null or v_row.user_id <> v_user or v_row.used_at is not null or v_row.expires_at <= now() then
    raise exception 'state_not_found';
  end if;
  return v_row.candidates_ciphertext;
end;
$$;

create or replace function public.select_meta_page(
  p_state_hash text,
  p_brand_id uuid,
  p_meta_page_id text,
  p_name text,
  p_tasks jsonb,
  p_permissions jsonb,
  p_ciphertext text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.meta_oauth_states%rowtype;
  v_secret uuid;
  v_page uuid;
  v_old uuid;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_meta_page_id is null or p_meta_page_id !~ '^[0-9]{5,32}$' then
    raise exception 'validation';
  end if;
  if p_name is null or length(btrim(p_name)) < 1 or length(btrim(p_name)) > 200 then
    raise exception 'validation';
  end if;
  if p_ciphertext is null or p_ciphertext !~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then
    raise exception 'token_refused';
  end if;
  if p_tasks is null or not (p_tasks @> '["CREATE_CONTENT"]'::jsonb) then
    raise exception 'insufficient_page_task';
  end if;
  select * into v_row from public.meta_oauth_states where state_hash = p_state_hash for update;
  if v_row.id is null then
    raise exception 'state_not_found';
  end if;
  if v_row.user_id <> v_user or v_row.brand_id <> p_brand_id then
    raise exception 'state_mismatch';
  end if;
  if v_row.used_at is not null or v_row.exchanged_at is null then
    raise exception 'state_replayed';
  end if;
  if v_row.expires_at <= now() then
    raise exception 'state_expired';
  end if;
  if not public.can_edit_org(v_row.organization_id) then
    raise exception 'forbidden';
  end if;
  if exists (
    select 1
    from public.facebook_pages fp
    join public.brands b on b.id = fp.brand_id
    where b.organization_id = v_row.organization_id
      and fp.brand_id <> v_row.brand_id
      and fp.connection_state = 'connected'
  ) then
    raise exception 'one_page_only';
  end if;

  for v_old in
    select id from public.facebook_pages
    where brand_id = v_row.brand_id and connection_state <> 'revoked'
  loop
    delete from public.meta_page_secrets
    where id::text = (select token_secret_ref from public.facebook_pages where id = v_old);
    update public.facebook_pages
    set connection_state = 'revoked', token_secret_ref = null, updated_at = now()
    where id = v_old;
  end loop;

  insert into public.meta_page_secrets (ciphertext) values (p_ciphertext) returning id into v_secret;
  begin
    insert into public.facebook_pages (
      brand_id, meta_page_id, name, token_secret_ref, token_expires_at, connected_by,
      permissions, page_tasks, connection_state
    ) values (
      v_row.brand_id, p_meta_page_id, btrim(p_name), v_secret::text, p_expires_at, v_user,
      coalesce(p_permissions, '[]'::jsonb), p_tasks, 'connected'
    )
    returning id into v_page;
  exception
    when unique_violation then
      delete from public.meta_page_secrets where id = v_secret;
      raise exception 'page_unavailable';
  end;
  update public.meta_oauth_states
  set used_at = now(), candidates_ciphertext = null
  where id = v_row.id;
  return v_page;
end;
$$;

create or replace function public.disconnect_meta_page(p_brand_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_page public.facebook_pages%rowtype;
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
  for v_page in
    select * from public.facebook_pages
    where brand_id = p_brand_id and connection_state <> 'revoked'
  loop
    if v_page.token_secret_ref is not null then
      delete from public.meta_page_secrets where id::text = v_page.token_secret_ref;
    end if;
    update public.facebook_pages
    set connection_state = 'revoked', token_secret_ref = null, updated_at = now()
    where id = v_page.id;
  end loop;
end;
$$;

revoke all on function public.begin_meta_oauth(uuid, text, timestamptz) from public;
revoke all on function public.open_meta_oauth(text) from public;
revoke all on function public.save_meta_candidates(text, text) from public;
revoke all on function public.read_meta_candidates(text) from public;
revoke all on function public.select_meta_page(text, uuid, text, text, jsonb, jsonb, text, timestamptz) from public;
revoke all on function public.disconnect_meta_page(uuid) from public;

grant execute on function public.begin_meta_oauth(uuid, text, timestamptz) to authenticated;
grant execute on function public.open_meta_oauth(text) to authenticated;
grant execute on function public.save_meta_candidates(text, text) to authenticated;
grant execute on function public.read_meta_candidates(text) to authenticated;
grant execute on function public.select_meta_page(text, uuid, text, text, jsonb, jsonb, text, timestamptz) to authenticated;
grant execute on function public.disconnect_meta_page(uuid) to authenticated;
