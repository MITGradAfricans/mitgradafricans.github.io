-- Voting for the Agritech & AI Hackathon.
--
-- Run this once in the SQL editor of an empty Supabase project, then run
-- hackathon_test.sql. Organiser steps are in docs/hackathon-voting.md.
--
-- How it is protected: the public can't touch any table. The website can call
-- only the four functions granted to "anon" at the end of this file, and each
-- of them checks the voting code and the voting state itself.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.hackathon_state (
  only_row boolean primary key default true check (only_row),
  state text not null default 'not_open'
    check (state in ('not_open', 'open', 'closed', 'published')),
  changed_at timestamptz not null default now()
);
insert into public.hackathon_state default values;

create table public.hackathon_teams (
  id integer generated always as identity primary key,
  name text not null check (btrim(name) <> ''),
  description text not null default ''
);
create unique index hackathon_teams_name
  on public.hackathon_teams (lower(btrim(name)));

create table public.hackathon_voters (
  id integer generated always as identity primary key,
  code_hash bytea not null unique,
  role text not null check (role in ('judge', 'audience')),
  -- Judges have a name so organisers can see who is unfinished.
  -- Audience codes never do.
  judge_name text check (btrim(judge_name) <> ''),
  active boolean not null default true,
  check ((role = 'judge') = (judge_name is not null))
);
create unique index hackathon_voters_judge_name
  on public.hackathon_voters (lower(btrim(judge_name))) where active;

create table public.hackathon_scores (
  voter_id integer not null references public.hackathon_voters on delete restrict,
  team_id integer not null references public.hackathon_teams on delete restrict,
  technical_execution smallint not null check (technical_execution between 1 and 10),
  africa_fit smallint not null check (africa_fit between 1 and 10),
  feasibility smallint not null check (feasibility between 1 and 10),
  clarity_of_demo smallint not null check (clarity_of_demo between 1 and 10),
  primary key (voter_id, team_id)
);

create table public.hackathon_favourites (
  voter_id integer primary key references public.hackathon_voters on delete restrict,
  team_id integer not null references public.hackathon_teams on delete restrict
);

-- The final results, copied here once when organisers publish. The website
-- reads only this copy, so later changes can't alter what was published.
create table public.hackathon_published (
  team_name text primary key,
  judge_score numeric not null,
  judge_rank integer not null,
  peoples_choice boolean not null
);

alter table public.hackathon_state enable row level security;
alter table public.hackathon_teams enable row level security;
alter table public.hackathon_voters enable row level security;
alter table public.hackathon_scores enable row level security;
alter table public.hackathon_favourites enable row level security;
alter table public.hackathon_published enable row level security;

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

-- Votes and team changes share this lock; opening, closing, publishing and
-- resetting take it alone. So nothing can be saved while the state changes.
create function public.hackathon_lock_state(p_exclusive boolean default false)
returns text language plpgsql set search_path = '' as $$
declare
  v_state text;
begin
  if p_exclusive then
    select state into strict v_state from public.hackathon_state for update;
  else
    select state into strict v_state from public.hackathon_state for share;
  end if;
  return v_state;
end $$;

create function public.hackathon_set_state(p_state text)
returns void language plpgsql set search_path = '' as $$
begin
  perform set_config('hackathon.changing_state', 'yes', true);
  update public.hackathon_state set state = p_state, changed_at = now() where only_row;
  perform set_config('hackathon.changing_state', '', true);
end $$;

-- Stops someone changing the state by hand in the table editor, which would
-- skip the checks in the organiser functions.
create function public.hackathon_guard_state()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('hackathon.changing_state', true), '') <> 'yes' then
    raise exception 'Do not edit the voting state by hand. Use hackathon_open(), hackathon_close() or hackathon_publish().';
  end if;
  return new;
end $$;

create trigger hackathon_guard_state
  before insert or update or delete on public.hackathon_state
  for each row execute function public.hackathon_guard_state();
create trigger hackathon_guard_state_truncate
  before truncate on public.hackathon_state
  for each statement execute function public.hackathon_guard_state();

create function public.hackathon_guard_teams()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state();
begin
  if tg_op = 'UPDATE' then
    if v_state = 'published' then
      raise exception 'Results are published, so teams can no longer be changed.';
    end if;
    if new.id <> old.id then
      raise exception 'A team''s id cannot be changed.';
    end if;
    return new;
  end if;
  if v_state <> 'not_open' then
    raise exception 'Voting has already opened, so teams can no longer be added or removed.';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;

create trigger hackathon_guard_teams
  before insert or update or delete on public.hackathon_teams
  for each row execute function public.hackathon_guard_teams();

-- Ignores case, spaces, hyphens and anything else that isn't a letter or digit.
create function public.hackathon_hash_code(p_code text)
returns bytea language sql immutable set search_path = '' as $$
  select sha256(convert_to(
    upper(regexp_replace(left(p_code, 100), '[^A-Za-z0-9]', '', 'g')), 'UTF8'));
$$;

-- Ten random characters from 31 that are hard to confuse (no 0, O, 1, I or L).
create function public.hackathon_new_code()
returns text language plpgsql volatile set search_path = '' as $$
declare
  c_alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_byte integer;
  v_code text := '';
begin
  while length(v_code) < 10 loop
    -- gen_random_uuid() is cryptographically random; hashing two of them
    -- spreads that randomness evenly over 32 bytes.
    v_bytes := sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()));
    for i in 0..31 loop
      v_byte := get_byte(v_bytes, i);
      -- 248 = 8 x 31. Skipping higher values keeps every character equally likely.
      if v_byte < 248 and length(v_code) < 10 then
        v_code := v_code || substr(c_alphabet, v_byte % 31 + 1, 1);
      end if;
    end loop;
  end loop;
  return substr(v_code, 1, 5) || '-' || substr(v_code, 6);
end $$;

-- ---------------------------------------------------------------------------
-- Functions the website can call
-- ---------------------------------------------------------------------------

-- What a voter sees after entering a code. Teams and saved votes are returned
-- only while voting is open.
create function public.hackathon_ballot(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_state text;
  v_voter public.hackathon_voters;
begin
  select * into v_voter from public.hackathon_voters
    where code_hash = public.hackathon_hash_code(p_code) and active;
  if not found then
    return jsonb_build_object('status', 'code_not_recognised');
  end if;

  select state into strict v_state from public.hackathon_state;
  if v_state <> 'open' then
    return jsonb_build_object('status', v_state, 'role', v_voter.role);
  end if;

  return jsonb_build_object(
    'status', 'open',
    'role', v_voter.role,
    'teams', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'description', t.description) order by t.id), '[]')
      from public.hackathon_teams t),
    'scores', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'team_id', s.team_id,
        'technical_execution', s.technical_execution,
        'africa_fit', s.africa_fit,
        'feasibility', s.feasibility,
        'clarity_of_demo', s.clarity_of_demo) order by s.team_id), '[]')
      from public.hackathon_scores s where s.voter_id = v_voter.id),
    'favourite_team_id', (
      select f.team_id from public.hackathon_favourites f where f.voter_id = v_voter.id)
  );
end $$;

-- Scores are numeric, not integer, so that 7.5 is reported as an invalid score
-- instead of being rounded.
create function public.hackathon_submit_scores(
  p_code text,
  p_team_id integer,
  p_technical_execution numeric default null,
  p_africa_fit numeric default null,
  p_feasibility numeric default null,
  p_clarity_of_demo numeric default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state();
  v_voter public.hackathon_voters;
  v_invalid jsonb;
begin
  select * into v_voter from public.hackathon_voters
    where code_hash = public.hackathon_hash_code(p_code) and active;
  if not found then
    return jsonb_build_object('status', 'code_not_recognised');
  end if;
  if v_voter.role <> 'judge' then
    return jsonb_build_object('status', 'wrong_role');
  end if;
  if v_state <> 'open' then
    return jsonb_build_object('status', v_state);
  end if;
  if not exists (select from public.hackathon_teams where id = p_team_id) then
    return jsonb_build_object('status', 'unknown_team');
  end if;

  select jsonb_agg(field) into v_invalid
  from (values
    ('technical_execution', p_technical_execution),
    ('africa_fit', p_africa_fit),
    ('feasibility', p_feasibility),
    ('clarity_of_demo', p_clarity_of_demo)
  ) as given (field, score)
  where score is null or score not between 1 and 10 or score <> trunc(score);
  if v_invalid is not null then
    return jsonb_build_object('status', 'invalid_scores', 'fields', v_invalid);
  end if;

  insert into public.hackathon_scores as s
    values (v_voter.id, p_team_id, p_technical_execution, p_africa_fit,
      p_feasibility, p_clarity_of_demo)
  on conflict (voter_id, team_id) do update set
    technical_execution = excluded.technical_execution,
    africa_fit = excluded.africa_fit,
    feasibility = excluded.feasibility,
    clarity_of_demo = excluded.clarity_of_demo;
  return jsonb_build_object('status', 'saved');
end $$;

create function public.hackathon_submit_favourite(p_code text, p_team_id integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state();
  v_voter public.hackathon_voters;
begin
  select * into v_voter from public.hackathon_voters
    where code_hash = public.hackathon_hash_code(p_code) and active;
  if not found then
    return jsonb_build_object('status', 'code_not_recognised');
  end if;
  if v_voter.role <> 'audience' then
    return jsonb_build_object('status', 'wrong_role');
  end if;
  if v_state <> 'open' then
    return jsonb_build_object('status', v_state);
  end if;
  if not exists (select from public.hackathon_teams where id = p_team_id) then
    return jsonb_build_object('status', 'unknown_team');
  end if;

  insert into public.hackathon_favourites values (v_voter.id, p_team_id)
  on conflict (voter_id) do update set team_id = excluded.team_id;
  return jsonb_build_object('status', 'saved');
end $$;

-- Null until organisers publish. Never includes vote counts or single votes.
create function public.hackathon_results()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ranking', (
      select jsonb_agg(jsonb_build_object(
        'team', p.team_name, 'score', round(p.judge_score, 1), 'rank', p.judge_rank)
        order by p.judge_rank, p.team_name)
      from public.hackathon_published p),
    'peoples_choice', (
      select coalesce(jsonb_agg(p.team_name order by p.team_name), '[]')
      from public.hackathon_published p where p.peoples_choice)
  )
  from public.hackathon_state where state = 'published';
$$;

-- ---------------------------------------------------------------------------
-- Functions for organisers (SQL editor only)
-- ---------------------------------------------------------------------------

create function public.hackathon_create_judge_code(p_name text)
returns text language plpgsql set search_path = '' as $$
declare
  v_code text := public.hackathon_new_code();
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so no more codes can be created.';
  end if;
  if coalesce(btrim(p_name), '') = '' then
    raise exception 'Give the judge''s name.';
  end if;
  if exists (select from public.hackathon_voters
    where active and lower(btrim(judge_name)) = lower(btrim(p_name))) then
    raise exception '% already has a code. If it was lost, use hackathon_replace_judge_code().', btrim(p_name);
  end if;
  insert into public.hackathon_voters (code_hash, role, judge_name)
    values (public.hackathon_hash_code(v_code), 'judge', btrim(p_name));
  return v_code;
end $$;

create function public.hackathon_create_audience_codes(p_how_many integer)
returns table (code text) language plpgsql set search_path = '' as $$
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so no more codes can be created.';
  end if;
  if p_how_many is null or p_how_many not between 1 and 100 then
    raise exception 'Ask for between 1 and 100 codes at a time.';
  end if;
  for i in 1..p_how_many loop
    code := public.hackathon_new_code();
    insert into public.hackathon_voters (code_hash, role)
      values (public.hackathon_hash_code(code), 'audience');
    return next;
  end loop;
end $$;

-- Gives a judge a new code and keeps the scores they already saved.
create function public.hackathon_replace_judge_code(p_name text)
returns text language plpgsql set search_path = '' as $$
declare
  v_code text := public.hackathon_new_code();
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so codes can no longer be replaced.';
  end if;
  update public.hackathon_voters set code_hash = public.hackathon_hash_code(v_code)
    where active and lower(btrim(judge_name)) = lower(btrim(p_name));
  if not found then
    raise exception 'There is no active judge called "%".', p_name;
  end if;
  return v_code;
end $$;

-- Removes a judge from the results, including any scores they saved.
create function public.hackathon_cancel_judge(p_name text)
returns text language plpgsql set search_path = '' as $$
declare
  v_left integer;
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so judges can no longer be cancelled.';
  end if;
  update public.hackathon_voters set active = false
    where active and lower(btrim(judge_name)) = lower(btrim(p_name));
  if not found then
    raise exception 'There is no active judge called "%".', p_name;
  end if;
  select count(*) into v_left from public.hackathon_voters where active and role = 'judge';
  return btrim(p_name) || ' is cancelled. Their scores will not count.'
    || case when v_left < 2 then ' You need at least two judges to publish, and now have '
      || v_left || '. Create a code for another judge.' else '' end;
end $$;

create function public.hackathon_cancel_audience_code(p_code text)
returns text language plpgsql set search_path = '' as $$
begin
  if public.hackathon_lock_state() = 'published' then
    raise exception 'Results are published, so codes can no longer be cancelled.';
  end if;
  update public.hackathon_voters set active = false
    where active and role = 'audience'
      and code_hash = public.hackathon_hash_code(p_code);
  if not found then
    raise exception 'That is not an active audience code.';
  end if;
  return 'The code is cancelled. Its vote will not count.';
end $$;

-- Opens voting, or reopens it after closing.
create function public.hackathon_open()
returns text language plpgsql set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state(true);
begin
  if v_state = 'published' then
    raise exception 'Results are published, so voting cannot be reopened.';
  end if;
  if v_state = 'open' then
    raise exception 'Voting is already open.';
  end if;
  if not exists (select from public.hackathon_teams) then
    raise exception 'Add the teams before opening voting.';
  end if;
  perform public.hackathon_set_state('open');
  return 'Voting is open.';
end $$;

create function public.hackathon_close()
returns text language plpgsql set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state(true);
begin
  if v_state <> 'open' then
    raise exception 'Voting is not open. The current state is "%".', v_state;
  end if;
  perform public.hackathon_set_state('closed');
  return 'Voting is closed. Use hackathon_open() if you need to reopen it.';
end $$;

-- One row per judge, showing which teams they still have to score, plus a
-- count of audience votes.
create function public.hackathon_progress()
returns table (who text, done bigint, out_of bigint, still_missing text)
language sql stable set search_path = '' as $$
  (select v.judge_name, count(s.team_id), count(t.id),
      coalesce(string_agg(t.name, ', ' order by t.id) filter (where s.team_id is null), '')
    from public.hackathon_voters v
    left join public.hackathon_teams t on true
    left join public.hackathon_scores s on s.voter_id = v.id and s.team_id = t.id
    where v.active and v.role = 'judge'
    group by v.id, v.judge_name
    order by v.judge_name)
  union all
  select 'Audience votes', count(f.voter_id), count(*), ''
    from public.hackathon_voters v
    left join public.hackathon_favourites f on f.voter_id = v.id
    where v.active and v.role = 'audience';
$$;

create function public.hackathon_publish()
returns text language plpgsql set search_path = '' as $$
declare
  v_state text := public.hackathon_lock_state(true);
  v_missing text;
begin
  if v_state <> 'closed' then
    raise exception 'Close voting before publishing. The current state is "%".', v_state;
  end if;
  if (select count(*) from public.hackathon_voters where active and role = 'judge') < 2 then
    raise exception 'At least two active judges are needed, because one judge''s scores would be identifiable.';
  end if;

  select string_agg(p.who || ' has not scored ' || p.still_missing, '; ') into v_missing
    from public.hackathon_progress() p where p.still_missing <> '';
  if v_missing is not null then
    raise exception 'Not published. %. Reopen voting with hackathon_open(), or cancel the judge.', v_missing;
  end if;

  insert into public.hackathon_published
  with judged as (
    -- Weights: Technical execution 30, Africa Fit 30, Feasibility 25,
    -- Clarity of demo 15. They must match src/constants/hackathon.ts.
    select s.team_id, avg(
      s.technical_execution / 10.0 * 30 + s.africa_fit / 10.0 * 30
      + s.feasibility / 10.0 * 25 + s.clarity_of_demo / 10.0 * 15) as score
    from public.hackathon_scores s
    join public.hackathon_voters v on v.id = s.voter_id and v.active
    group by s.team_id
  ), favourites as (
    select f.team_id, rank() over (order by count(*) desc) as place
    from public.hackathon_favourites f
    join public.hackathon_voters v on v.id = f.voter_id and v.active
    group by f.team_id
  )
  select t.name, j.score, rank() over (order by j.score desc),
    coalesce(f.place = 1, false)
  from public.hackathon_teams t
  join judged j on j.team_id = t.id
  left join favourites f on f.team_id = t.id;

  perform public.hackathon_set_state('published');
  return 'The results are published on the website.';
end $$;

-- Deletes everything and starts again. For clearing the rehearsal, and for
-- removing voter records after the event.
create function public.hackathon_reset(p_confirm text)
returns text language plpgsql set search_path = '' as $$
begin
  if p_confirm is distinct from 'DELETE ALL HACKATHON DATA' then
    raise exception 'Nothing was deleted. To delete all teams, codes, votes and results, run: select hackathon_reset(''DELETE ALL HACKATHON DATA'');';
  end if;
  perform public.hackathon_lock_state(true);
  perform public.hackathon_set_state('not_open');
  delete from public.hackathon_published where true;
  delete from public.hackathon_favourites where true;
  delete from public.hackathon_scores where true;
  delete from public.hackathon_voters where true;
  delete from public.hackathon_teams where true;
  return 'All hackathon data is deleted. Voting is not open.';
end $$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

-- Postgres and Supabase can give new tables and functions to the public by
-- default, so take everything away first, then allow only what is needed.
revoke all on
  public.hackathon_state, public.hackathon_teams, public.hackathon_voters,
  public.hackathon_scores, public.hackathon_favourites, public.hackathon_published
from public, anon, authenticated, service_role;

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'hackathon\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end $$;

grant execute on function
  public.hackathon_ballot(text),
  public.hackathon_submit_scores(text, integer, numeric, numeric, numeric, numeric),
  public.hackathon_submit_favourite(text, integer),
  public.hackathon_results()
to anon;

notify pgrst, 'reload schema';

commit;
