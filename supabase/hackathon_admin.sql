-- An admin runs the vote from the website instead of the SQL editor.
--
-- Run this once, after hackathon_judge_login.sql, then run
-- hackathon_admin_test.sql. Everything that already exists is kept, including
-- judges' passwords. Organiser steps are in docs/hackathon-voting.md.
--
-- An admin signs in the same way as a judge, and must also replace a temporary
-- password first. They can add teams, open, close and publish the vote, and
-- give a judge a new temporary password. They can't score or see any scores.
-- Every action is recorded in hackathon_admin_log.

begin;

alter table public.hackathon_voters
  drop constraint hackathon_voters_role_check,
  drop constraint hackathon_voters_check,
  add constraint hackathon_voters_role_check check (role in ('judge', 'audience', 'admin')),
  -- For an admin, judge_name holds the admin's name. Names are unique among
  -- active people, so nobody can be both a judge and an admin.
  add constraint hackathon_voters_check check ((role = 'audience') = (judge_name is null));

create table public.hackathon_admin_log (
  id integer generated always as identity primary key,
  happened_at timestamptz not null default clock_timestamp(),
  admin_name text not null,
  action text not null,
  detail text not null default ''
);
alter table public.hackathon_admin_log enable row level security;

-- ---------------------------------------------------------------------------
-- Logins
-- ---------------------------------------------------------------------------

-- The page needs the role to know which screen to show.
create or replace function public.hackathon_start_session(p_user_id text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_code text := public.hackathon_new_code();
  v_voter public.hackathon_voters;
begin
  update public.hackathon_voters v set code_hash = public.hackathon_hash_code(v_code)
    from public.hackathon_logins l
    where l.voter_id = v.id and l.user_id = lower(btrim(left(p_user_id, 100)))
    returning v.* into strict v_voter;
  return jsonb_build_object('status', 'signed_in', 'code', v_code,
    'name', v_voter.judge_name, 'role', v_voter.role);
end $$;

-- Creates a login, or gives an existing person a new temporary password. They
-- keep their user ID and any scores they already saved.
create function public.hackathon_set_login(p_name text, p_role text)
returns table (person text, user_id text, temporary_password text)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare
  v_person public.hackathon_voters;
  v_secret text := public.hackathon_new_code();
  v_hash text := extensions.crypt(
    public.hackathon_plain_password(v_secret), extensions.gen_salt('bf', 10));
  v_first text;
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so logins can no longer be changed.';
  end if;
  if coalesce(btrim(p_name), '') = '' then
    raise exception 'Give the person''s name.';
  end if;

  select v.* into v_person from public.hackathon_voters v
    where v.active and lower(btrim(v.judge_name)) = lower(btrim(p_name));
  if not found then
    insert into public.hackathon_voters (code_hash, role, judge_name)
      values (public.hackathon_hash_code(public.hackathon_new_code()), p_role, btrim(p_name))
      returning * into v_person;
  elsif v_person.role <> p_role then
    raise exception '% is already a % and cannot also be a %.', v_person.judge_name, v_person.role, p_role;
  else
    -- Signs the person out wherever they are signed in.
    update public.hackathon_voters
      set code_hash = public.hackathon_hash_code(public.hackathon_new_code())
      where id = v_person.id;
  end if;

  update public.hackathon_logins l set password_hash = v_hash, must_change = true,
    failed_attempts = 0, locked_until = null where l.voter_id = v_person.id;
  if not found then
    v_first := coalesce(nullif(regexp_replace(
      lower(split_part(btrim(p_name), ' ', 1)), '[^a-z0-9]', '', 'g'), ''), p_role);
    -- The digits stop strangers locking someone out by guessing the user ID.
    loop
      insert into public.hackathon_logins (voter_id, user_id, password_hash)
        values (v_person.id, v_first || '-' || (1000 + floor(random() * 9000))::integer, v_hash)
        on conflict do nothing;
      exit when found;
    end loop;
  end if;

  return query select v_person.judge_name, l.user_id, v_secret
    from public.hackathon_logins l where l.voter_id = v_person.id;
end $$;

create or replace function public.hackathon_set_judge_login(p_name text)
returns table (judge text, user_id text, temporary_password text)
language sql set search_path = '' as $$
  select * from public.hackathon_set_login(p_name, 'judge');
$$;

create function public.hackathon_set_admin_login(p_name text)
returns table (admin text, user_id text, temporary_password text)
language sql set search_path = '' as $$
  select * from public.hackathon_set_login(p_name, 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Functions the website can call
-- ---------------------------------------------------------------------------

-- Null unless the code belongs to a signed-in admin.
create function public.hackathon_admin_name(p_code text)
returns text language sql stable set search_path = '' as $$
  select judge_name from public.hackathon_voters
    where code_hash = public.hackathon_hash_code(p_code) and active and role = 'admin';
$$;

-- Shows who has finished, never how anyone scored or voted.
create function public.hackathon_admin_overview(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.hackathon_admin_name(p_code) is null then
    return jsonb_build_object('status', 'not_signed_in');
  end if;
  return jsonb_build_object(
    'status', 'ok',
    'state', (select state from public.hackathon_state),
    'teams', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'description', t.description) order by t.id), '[]')
      from public.hackathon_teams t),
    'judges', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', v.judge_name,
        'ready', not coalesce(l.must_change, true),
        'scored', (select count(*) from public.hackathon_scores s where s.voter_id = v.id)
      ) order by v.judge_name), '[]')
      from public.hackathon_voters v
      left join public.hackathon_logins l on l.voter_id = v.id
      where v.active and v.role = 'judge'),
    'audience', (
      select jsonb_build_object('voted', count(f.voter_id), 'codes', count(*))
      from public.hackathon_voters v
      left join public.hackathon_favourites f on f.voter_id = v.id
      where v.active and v.role = 'audience')
  );
end $$;

-- Runs one action. A refusal comes back as a message to show, not an error.
create function public.hackathon_admin_action(
  p_code text,
  p_action text,
  p_name text default null,
  p_description text default null,
  p_team_id integer default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_admin text := public.hackathon_admin_name(p_code);
  v_detail text := '';
  v_login record;
  v_result jsonb := jsonb_build_object('status', 'done');
begin
  if v_admin is null then
    return jsonb_build_object('status', 'not_signed_in');
  end if;

  begin
    case p_action
      when 'open' then perform public.hackathon_open();
      when 'close' then perform public.hackathon_close();
      when 'publish' then perform public.hackathon_publish();
      when 'add_team' then
        if coalesce(btrim(p_name), '') = '' then
          raise exception 'Enter the team''s name.';
        end if;
        if length(p_name) > 100 or length(p_description) > 300 then
          raise exception 'Use at most 100 characters for the name and 300 for the description.';
        end if;
        insert into public.hackathon_teams (name, description)
          values (btrim(p_name), btrim(coalesce(p_description, '')));
        v_detail := btrim(p_name);
      when 'remove_team' then
        delete from public.hackathon_teams where id = p_team_id returning name into v_detail;
        if v_detail is null then
          raise exception 'That team is not in the list any more.';
        end if;
      when 'reset_judge' then
        if not exists (select from public.hackathon_voters
          where active and role = 'judge' and judge_name = p_name) then
          raise exception 'That judge is not in the list any more.';
        end if;
        select * into v_login from public.hackathon_set_login(p_name, 'judge');
        v_result := v_result || jsonb_build_object('judge', v_login.person,
          'user_id', v_login.user_id, 'temporary_password', v_login.temporary_password);
        v_detail := v_login.person;
      else
        raise exception 'Unknown action.';
    end case;
  exception
    when raise_exception then
      return jsonb_build_object('status', 'refused', 'message',
        replace(replace(sqlerrm, ' with hackathon_open()', ''), ', or cancel the judge', ', or ask a site maintainer to remove the judge'));
    when unique_violation then
      return jsonb_build_object('status', 'refused', 'message', 'There is already a team with that name.');
  end;

  insert into public.hackathon_admin_log (admin_name, action, detail)
    values (v_admin, p_action, v_detail);
  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke all on public.hackathon_admin_log from public, anon, authenticated, service_role;
revoke all on function
  public.hackathon_start_session(text),
  public.hackathon_set_login(text, text),
  public.hackathon_set_judge_login(text),
  public.hackathon_set_admin_login(text),
  public.hackathon_admin_name(text),
  public.hackathon_admin_overview(text),
  public.hackathon_admin_action(text, text, text, text, integer)
from public, anon, authenticated, service_role;
grant execute on function
  public.hackathon_admin_overview(text),
  public.hackathon_admin_action(text, text, text, text, integer)
to anon;

notify pgrst, 'reload schema';

commit;
