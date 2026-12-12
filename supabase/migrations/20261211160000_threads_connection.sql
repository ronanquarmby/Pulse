-- Threads login is separate from the Facebook Page.
-- Review before applying. This migration does not publish anything.
-- The Threads token is an app-encrypted envelope. The encryption key is not in Postgres.

create table public.threads_connections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  threads_user_id text not null,
  username text not null,
  name text not null default '',
  token_secret_ref text,
  token_expires_at timestamptz,
  connected_by uuid references auth.users (id),
  connection_state text not null default 'connected' check (connection_state in ('connected', 'reauth_required', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (threads_user_id ~ '^[0-9]{5,40}$'),
  check (username ~ '^[A-Za-z0-9._]{1,30}$'),
  check (char_length(name) <= 80)
);

create unique index threads_connections_active_user_idx
  on public.threads_connections (threads_user_id)
  where connection_state <> 'revoked';

create unique index threads_connections_active_brand_idx
  on public.threads_connections (brand_id)
  where connection_state <> 'revoked';

alter table public.threads_connections enable row level security;
alter table public.threads_connections force row level security;
revoke all on public.threads_connections from anon, authenticated;

grant select (
  id, brand_id, threads_user_id, username, name, token_expires_at, connected_by, connection_state, created_at, updated_at
) on public.threads_connections to authenticated;

revoke select (token_secret_ref) on public.threads_connections from authenticated, anon;

create policy threads_select on public.threads_connections
for select to authenticated using (
  exists (select 1 from public.brands b where b.id = brand_id and public.is_org_member(b.organization_id))
);

create or replace function public.save_threads_connection(
  p_state_hash text,
  p_brand_id uuid,
  p_threads_user_id text,
  p_username text,
  p_name text,
  p_ciphertext text,
  p_expires_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row public.meta_oauth_states%rowtype;
  v_secret uuid;
  v_id uuid;
  v_old uuid;
begin
  if v_user is null then
    raise exception 'unauthorized';
  end if;
  if p_state_hash is null or p_state_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'validation';
  end if;
  if p_threads_user_id is null or p_threads_user_id !~ '^[0-9]{5,40}$' then
    raise exception 'validation';
  end if;
  if p_username is null or p_username !~ '^[A-Za-z0-9._]{1,30}$' then
    raise exception 'validation';
  end if;
  if p_name is null or char_length(p_name) > 80 then
    raise exception 'validation';
  end if;
  if p_ciphertext is null or p_ciphertext !~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' then
    raise exception 'token_refused';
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

  for v_old in
    select id from public.threads_connections
    where brand_id = v_row.brand_id and connection_state <> 'revoked'
  loop
    delete from public.meta_page_secrets
    where id::text = (select token_secret_ref from public.threads_connections where id = v_old);
    update public.threads_connections
    set connection_state = 'revoked', token_secret_ref = null, updated_at = now()
    where id = v_old;
  end loop;

  insert into public.meta_page_secrets (ciphertext) values (p_ciphertext) returning id into v_secret;
  begin
    insert into public.threads_connections (
      brand_id, threads_user_id, username, name, token_secret_ref, token_expires_at, connected_by, connection_state
    ) values (
      v_row.brand_id, p_threads_user_id, p_username, p_name, v_secret::text, p_expires_at, v_user, 'connected'
    )
    returning id into v_id;
  exception
    when unique_violation then
      delete from public.meta_page_secrets where id = v_secret;
      raise exception 'threads_unavailable';
  end;
  update public.meta_oauth_states
  set used_at = now()
  where id = v_row.id;
  return v_id;
end;
$$;

create or replace function public.disconnect_threads_connection(p_brand_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_org uuid;
  v_row public.threads_connections%rowtype;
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
  for v_row in
    select * from public.threads_connections
    where brand_id = p_brand_id and connection_state <> 'revoked'
  loop
    if v_row.token_secret_ref is not null then
      delete from public.meta_page_secrets where id::text = v_row.token_secret_ref;
    end if;
    update public.threads_connections
    set connection_state = 'revoked', token_secret_ref = null, updated_at = now()
    where id = v_row.id;
  end loop;
end;
$$;

revoke all on function public.save_threads_connection(text, uuid, text, text, text, text, timestamptz) from public;
revoke all on function public.disconnect_threads_connection(uuid) from public;
grant execute on function public.save_threads_connection(text, uuid, text, text, text, text, timestamptz) to authenticated;
grant execute on function public.disconnect_threads_connection(uuid) to authenticated;
