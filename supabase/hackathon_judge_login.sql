-- Judges sign in with a user ID and password instead of a voting code.
--
-- Run this once, after hackathon.sql, then run hackathon_judge_login_test.sql.
-- Judges, teams, scores and audience codes that already exist are kept, but
-- judge codes stop working. Organiser steps are in docs/hackathon-voting.md.
--
-- How it works: a temporary password can only be used to choose a new one.
-- After that, signing in gives the page a random code that it uses for the
-- ballot, exactly like an audience code. Judges never see it. Signing in again
-- replaces it, so a judge is signed in on one device at a time.

begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.hackathon_logins (
  voter_id integer primary key references public.hackathon_voters on delete cascade,
  user_id text not null unique check (user_id = lower(btrim(user_id)) and user_id <> ''),
  password_hash text not null,
  must_change boolean not null default true,
  failed_attempts integer not null default 0,
  locked_until timestamptz
);
alter table public.hackathon_logins enable row level security;

-- Judge codes would let a judge vote without a password, so none may remain.
drop function public.hackathon_create_judge_code(text);
drop function public.hackathon_replace_judge_code(text);
update public.hackathon_voters
  set code_hash = public.hackathon_hash_code(public.hackathon_new_code())
  where role = 'judge';

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

-- Temporary passwords ignore case, spaces and hyphens, because judges copy
-- them from paper. Passwords that judges choose must match exactly.
create function public.hackathon_plain_password(p_password text)
returns text language sql immutable set search_path = '' as $$
  select upper(regexp_replace(left(p_password, 200), '[^A-Za-z0-9]', '', 'g'));
$$;

-- Returns 'ok', 'login_not_recognised' or 'locked'. Five wrong passwords in a
-- row lock the user ID for two minutes, which makes guessing impractical.
create function public.hackathon_check_password(p_user_id text, p_password text)
returns text language plpgsql set search_path = '' as $$
declare
  v_login public.hackathon_logins;
  v_given text;
begin
  select l.* into v_login from public.hackathon_logins l
    join public.hackathon_voters v on v.id = l.voter_id and v.active
    where l.user_id = lower(btrim(left(p_user_id, 100)))
    for update of l;
  if not found then
    -- Takes as long as a real check, so timing doesn't reveal which IDs exist.
    perform extensions.crypt(coalesce(left(p_password, 200), ''), extensions.gen_salt('bf', 10));
    return 'login_not_recognised';
  end if;
  if v_login.locked_until > clock_timestamp() then
    return 'locked';
  end if;

  v_given := case when v_login.must_change
    then public.hackathon_plain_password(p_password) else left(p_password, 200) end;
  if extensions.crypt(coalesce(v_given, ''), v_login.password_hash) = v_login.password_hash then
    update public.hackathon_logins set failed_attempts = 0, locked_until = null
      where voter_id = v_login.voter_id;
    return 'ok';
  end if;

  if v_login.failed_attempts >= 4 then
    update public.hackathon_logins
      set failed_attempts = 0, locked_until = clock_timestamp() + interval '2 minutes'
      where voter_id = v_login.voter_id;
    return 'locked';
  end if;
  update public.hackathon_logins set failed_attempts = failed_attempts + 1
    where voter_id = v_login.voter_id;
  return 'login_not_recognised';
end $$;

create function public.hackathon_start_session(p_user_id text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_code text := public.hackathon_new_code();
  v_name text;
begin
  update public.hackathon_voters v set code_hash = public.hackathon_hash_code(v_code)
    from public.hackathon_logins l
    where l.voter_id = v.id and l.user_id = lower(btrim(left(p_user_id, 100)))
    returning v.judge_name into strict v_name;
  return jsonb_build_object('status', 'signed_in', 'code', v_code, 'name', v_name);
end $$;

-- ---------------------------------------------------------------------------
-- Functions the website can call
-- ---------------------------------------------------------------------------

create function public.hackathon_judge_login(p_user_id text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_status text := public.hackathon_check_password(p_user_id, p_password);
begin
  if v_status <> 'ok' then
    return jsonb_build_object('status', v_status);
  end if;
  if (select must_change from public.hackathon_logins
      where user_id = lower(btrim(left(p_user_id, 100)))) then
    return jsonb_build_object('status', 'must_change_password');
  end if;
  return public.hackathon_start_session(p_user_id);
end $$;

create function public.hackathon_judge_change_password(
  p_user_id text, p_password text, p_new_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_status text := public.hackathon_check_password(p_user_id, p_password);
begin
  if v_status <> 'ok' then
    return jsonb_build_object('status', v_status);
  end if;
  -- The hash ignores everything after 72 bytes, so longer passwords are refused.
  if p_new_password is null or length(btrim(p_new_password)) < 8
    or octet_length(p_new_password) > 72 then
    return jsonb_build_object('status', 'password_length');
  end if;
  if p_new_password = p_password
    or public.hackathon_plain_password(p_new_password) = public.hackathon_plain_password(p_password)
    or lower(btrim(p_new_password)) = lower(btrim(p_user_id)) then
    return jsonb_build_object('status', 'password_not_new');
  end if;
  update public.hackathon_logins
    set password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf', 10)),
      must_change = false
    where user_id = lower(btrim(left(p_user_id, 100)));
  return public.hackathon_start_session(p_user_id);
end $$;

-- ---------------------------------------------------------------------------
-- Function for organisers (SQL editor only)
-- ---------------------------------------------------------------------------

-- Creates a judge's login, or gives an existing judge a new temporary password.
-- A judge keeps their user ID and any scores they already saved.
create function public.hackathon_set_judge_login(p_name text)
returns table (judge text, user_id text, temporary_password text)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare
  v_voter integer;
  v_secret text := public.hackathon_new_code();
  v_hash text := extensions.crypt(
    public.hackathon_plain_password(v_secret), extensions.gen_salt('bf', 10));
  v_first text;
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so logins can no longer be changed.';
  end if;
  if coalesce(btrim(p_name), '') = '' then
    raise exception 'Give the judge''s name.';
  end if;

  select v.id into v_voter from public.hackathon_voters v
    where v.active and v.role = 'judge' and lower(btrim(v.judge_name)) = lower(btrim(p_name));
  if not found then
    insert into public.hackathon_voters (code_hash, role, judge_name)
      values (public.hackathon_hash_code(public.hackathon_new_code()), 'judge', btrim(p_name))
      returning id into v_voter;
  else
    -- Signs the judge out wherever they are signed in.
    update public.hackathon_voters
      set code_hash = public.hackathon_hash_code(public.hackathon_new_code())
      where id = v_voter;
  end if;

  update public.hackathon_logins l set password_hash = v_hash, must_change = true,
    failed_attempts = 0, locked_until = null where l.voter_id = v_voter;
  if not found then
    v_first := coalesce(nullif(regexp_replace(
      lower(split_part(btrim(p_name), ' ', 1)), '[^a-z0-9]', '', 'g'), ''), 'judge');
    -- The digits stop strangers locking a judge out by guessing the user ID.
    loop
      insert into public.hackathon_logins (voter_id, user_id, password_hash)
        values (v_voter, v_first || '-' || (1000 + floor(random() * 9000))::integer, v_hash)
        on conflict do nothing;
      exit when found;
    end loop;
  end if;

  return query select v.judge_name, l.user_id, v_secret
    from public.hackathon_logins l join public.hackathon_voters v on v.id = l.voter_id
    where l.voter_id = v_voter;
end $$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke all on public.hackathon_logins from public, anon, authenticated, service_role;
revoke all on function
  public.hackathon_plain_password(text),
  public.hackathon_check_password(text, text),
  public.hackathon_start_session(text),
  public.hackathon_judge_login(text, text),
  public.hackathon_judge_change_password(text, text, text),
  public.hackathon_set_judge_login(text)
from public, anon, authenticated, service_role;
grant execute on function
  public.hackathon_judge_login(text, text),
  public.hackathon_judge_change_password(text, text, text)
to anon;

notify pgrst, 'reload schema';

commit;
