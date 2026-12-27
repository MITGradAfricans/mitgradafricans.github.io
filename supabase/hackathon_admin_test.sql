-- Tests for hackathon_admin.sql. Run before voting opens. Everything happens in
-- a transaction that is rolled back.
--
-- Success: the result is "All admin tests passed".
-- Failure: the editor shows an error that starts with "FAILED".

begin;

create function pg_temp.is_true(p_ok boolean, p_what text)
returns void language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FAILED: %', p_what;
  end if;
end $$;

create function pg_temp.act(p_code text, p_action text, p_name text default null, p_team integer default null)
returns text language sql as $$
  select concat_ws(': ', r ->> 'status', r ->> 'message')
  from public.hackathon_admin_action(p_code, p_action, p_name, null, p_team) r;
$$;

do $$
declare
  a record; j record; k record;
  r jsonb;
  admin text; judge text; other text; aud text; t integer;
  v_action text; v_functions text; v_error text;
begin
  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  delete from public.hackathon_admin_log where true;

  -- Signing in --------------------------------------------------------------
  select * into a from public.hackathon_set_admin_login('Ada Admin');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, a.temporary_password) = '{"status": "must_change_password"}',
    'an admin must replace the temporary password');
  perform pg_temp.is_true(public.hackathon_admin_overview(a.temporary_password) = '{"status": "not_signed_in"}',
    'a temporary password gives no admin access');
  r := public.hackathon_judge_change_password(a.user_id, a.temporary_password, 'Admin-pass-1');
  admin := r ->> 'code';
  perform pg_temp.is_true(r ->> 'role' = 'admin' and r ->> 'name' = 'Ada Admin', 'signing in returns the role');

  select * into j from public.hackathon_set_judge_login('Ann');
  select * into k from public.hackathon_set_judge_login('Ben');
  judge := public.hackathon_judge_change_password(j.user_id, j.temporary_password, 'Judge-pass-1') ->> 'code';
  other := public.hackathon_judge_change_password(k.user_id, k.temporary_password, 'Judge-pass-2') ->> 'code';
  select code into aud from public.hackathon_create_audience_codes(1);
  begin
    perform public.hackathon_set_judge_login('ada admin');
  exception when others then v_error := sqlerrm;
  end;
  perform pg_temp.is_true(v_error like '%cannot also be a judge%', 'an admin cannot also be a judge');

  -- Only an admin gets in -----------------------------------------------------
  foreach v_action in array array['open', 'close', 'publish', 'add_team', 'remove_team', 'reset_judge'] loop
    perform pg_temp.is_true(pg_temp.act(judge, v_action, 'Ann', 1) = 'not_signed_in', 'a judge cannot ' || v_action);
    perform pg_temp.is_true(pg_temp.act(aud, v_action, 'Ann', 1) = 'not_signed_in', 'an audience member cannot ' || v_action);
    perform pg_temp.is_true(pg_temp.act('nonsense', v_action, 'Ann', 1) = 'not_signed_in', 'a stranger cannot ' || v_action);
    perform pg_temp.is_true(pg_temp.act(null, v_action, 'Ann', 1) = 'not_signed_in', 'a missing code cannot ' || v_action);
  end loop;
  perform pg_temp.is_true(public.hackathon_admin_overview(judge) = '{"status": "not_signed_in"}', 'a judge cannot see the overview');
  perform pg_temp.is_true(not exists (select from public.hackathon_admin_log), 'refused callers change nothing');

  -- Running the vote ----------------------------------------------------------
  perform pg_temp.is_true(pg_temp.act(admin, 'open') = 'refused: Add the teams before opening voting.', 'voting needs teams');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', ' ') = 'refused: Enter the team''s name.', 'a team needs a name');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', repeat('x', 101)) like 'refused: Use at most%', 'long names are refused');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', ' Team 1 ') = 'done', 'an admin can add a team');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', 'team 1') = 'refused: There is already a team with that name.', 'team names are unique');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', 'Mistake') = 'done', 'a second team is added');
  select id into t from public.hackathon_teams where name = 'Mistake';
  perform pg_temp.is_true(pg_temp.act(admin, 'remove_team', null, t) = 'done', 'an admin can remove a team');
  perform pg_temp.is_true(pg_temp.act(admin, 'remove_team', null, t) like 'refused: That team%', 'a missing team is reported');
  select id into t from public.hackathon_teams where name = 'Team 1';
  perform pg_temp.is_true(pg_temp.act(admin, 'close') like 'refused: Voting is not open%', 'voting cannot close before it opens');
  perform pg_temp.is_true(pg_temp.act(admin, 'open') = 'done', 'an admin can open voting');
  perform pg_temp.is_true(pg_temp.act(admin, 'add_team', 'Late') like 'refused: Voting has already opened%', 'teams are fixed once voting opens');
  perform pg_temp.is_true(pg_temp.act(admin, 'remove_team', null, t) like 'refused: Voting has already opened%', 'teams stay once voting opens');

  perform pg_temp.is_true(public.hackathon_submit_scores(admin, t, 5, 5, 5, 5) = '{"status": "wrong_role"}', 'an admin cannot score');
  perform pg_temp.is_true(public.hackathon_submit_favourite(admin, t) = '{"status": "wrong_role"}', 'an admin cannot vote');
  perform public.hackathon_submit_scores(judge, t, 8, 9, 6, 10);
  perform public.hackathon_submit_favourite(aud, t);
  r := public.hackathon_admin_overview(admin);
  perform pg_temp.is_true(r ->> 'state' = 'open' and r -> 'judges' =
    '[{"name": "Ann", "ready": true, "scored": 1}, {"name": "Ben", "ready": true, "scored": 0}]', 'the overview shows who has finished');
  perform pg_temp.is_true(r -> 'audience' = '{"voted": 1, "codes": 1}', 'the overview counts audience votes');
  perform pg_temp.is_true(r::text !~ 'technical|favourite|code_hash|password', 'the overview shows no scores or secrets');

  -- A new temporary password for a judge ---------------------------------------
  r := public.hackathon_admin_action(admin, 'reset_judge', 'Ann');
  perform pg_temp.is_true(r ->> 'status' = 'done' and r ->> 'user_id' = j.user_id, 'an admin can reset a judge');
  perform pg_temp.is_true(public.hackathon_ballot(judge) ->> 'status' = 'code_not_recognised', 'the judge is signed out');
  perform pg_temp.is_true(public.hackathon_judge_login(j.user_id, r ->> 'temporary_password') ->> 'status' = 'must_change_password', 'the new password must be changed');
  perform pg_temp.is_true((select count(*) from public.hackathon_scores) = 1, 'the scores are kept');
  perform pg_temp.is_true(pg_temp.act(admin, 'reset_judge', 'Nobody') like 'refused: That judge%', 'a reset cannot create a judge');
  perform pg_temp.is_true(pg_temp.act(admin, 'reset_judge', 'Ada Admin') like 'refused: That judge%', 'an admin cannot be reset this way');
  perform pg_temp.is_true(pg_temp.act(admin, 'reset') = 'refused: Unknown action.', 'an admin cannot delete the data');

  -- Publishing ------------------------------------------------------------------
  perform pg_temp.is_true(pg_temp.act(admin, 'publish') like 'refused: Close voting%', 'voting must close first');
  perform pg_temp.is_true(pg_temp.act(admin, 'close') = 'done', 'an admin can close voting');
  perform pg_temp.is_true(pg_temp.act(admin, 'publish') like 'refused: Not published. Ben has not scored Team 1.%', 'every judge must finish');
  perform pg_temp.is_true(pg_temp.act(admin, 'publish') !~ 'hackathon_', 'messages do not mention commands');
  perform pg_temp.is_true(pg_temp.act(admin, 'open') = 'done', 'an admin can reopen voting');
  perform public.hackathon_submit_scores(other, t, 8, 9, 6, 10);
  perform pg_temp.act(admin, 'close');
  perform pg_temp.is_true(pg_temp.act(admin, 'publish') = 'done', 'an admin can publish');
  perform pg_temp.is_true((public.hackathon_results() #>> '{ranking,0,score}')::numeric = 81, 'the results are right');
  perform pg_temp.is_true(pg_temp.act(admin, 'open') like 'refused: Results are published%', 'publishing is final');

  -- Record, sign-out and permissions ----------------------------------------------
  perform pg_temp.is_true((select string_agg(action, ',' order by id) from public.hackathon_admin_log) =
    'add_team,add_team,remove_team,open,reset_judge,close,open,close,publish', 'every action is recorded, and refusals are not');
  perform pg_temp.is_true((select bool_and(admin_name = 'Ada Admin') from public.hackathon_admin_log), 'the record names the admin');
  perform public.hackathon_judge_login(a.user_id, 'Admin-pass-1');
  perform pg_temp.is_true(public.hackathon_admin_overview(admin) ->> 'status' = 'not_signed_in', 'signing in again ends the earlier session');

  perform pg_temp.is_true((select relrowsecurity from pg_class where oid = 'public.hackathon_admin_log'::regclass), 'the record has row-level security');
  perform pg_temp.is_true(not has_table_privilege(who, 'public.hackathon_admin_log', what), who || ' cannot ' || what || ' the record')
    from unnest(array['anon', 'authenticated']) as who,
      unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) as what;
  select string_agg(p.proname, ', ' order by p.proname) into v_functions from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'hackathon\_%'
      and has_function_privilege('anon', p.oid, 'EXECUTE');
  perform pg_temp.is_true(v_functions = 'hackathon_admin_action, hackathon_admin_overview, hackathon_ballot, hackathon_judge_change_password, hackathon_judge_login, hackathon_results, hackathon_submit_favourite, hackathon_submit_scores',
    'the public can call only the eight website functions, not: ' || coalesce(v_functions, 'none'));
end $$;

-- One person with a judge login and a separate admin login, beside another admin.
do $$
declare
  a record; j record; k record; b record;
  admin text; judge text; second text; t integer; r jsonb;
begin
  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  delete from public.hackathon_admin_log where true;
  select * into a from public.hackathon_set_admin_login('Ada Admin');
  select * into j from public.hackathon_set_judge_login('Ann');
  select * into b from public.hackathon_set_judge_login('Ben');
  admin := public.hackathon_judge_change_password(a.user_id, a.temporary_password, 'Admin-pass-1') ->> 'code';
  judge := public.hackathon_judge_change_password(j.user_id, j.temporary_password, 'Judge-pass-1') ->> 'code';

  select * into k from public.hackathon_set_admin_login('Admin Ann');
  perform pg_temp.is_true(k.user_id like 'admin-%' and j.user_id like 'ann-%', 'the two user IDs are easy to tell apart');
  r := public.hackathon_judge_change_password(k.user_id, k.temporary_password, 'Admin-pass-2');
  second := r ->> 'code';
  perform pg_temp.is_true(r ->> 'role' = 'admin' and r ->> 'name' = 'Admin Ann', 'the second login is an admin');

  perform pg_temp.is_true(pg_temp.act(second, 'add_team', 'Team 1') = 'done', 'the second admin can add a team');
  perform pg_temp.is_true(pg_temp.act(second, 'open') = 'done', 'the second admin can open voting');
  select id into t from public.hackathon_teams;
  perform pg_temp.is_true(pg_temp.act(judge, 'close') = 'not_signed_in', 'the judge login cannot run the vote');
  perform pg_temp.is_true(public.hackathon_submit_scores(second, t, 5, 5, 5, 5) = '{"status": "wrong_role"}', 'the second admin login cannot score');
  perform pg_temp.is_true(public.hackathon_submit_scores(judge, t, 8, 9, 6, 10) ->> 'status' = 'saved', 'the judge login can still score');
  perform pg_temp.is_true(jsonb_array_length(public.hackathon_admin_overview(second) -> 'judges') = 2, 'admins are not listed as judges');
  perform pg_temp.is_true(pg_temp.act(second, 'reset_judge', 'Ben') = 'done', 'the second admin can reset a judge');
  perform pg_temp.is_true(pg_temp.act(admin, 'close') = 'done', 'the first admin is still signed in');
  perform pg_temp.is_true(pg_temp.act(second, 'open') = 'done', 'the second admin can reopen what the first closed');
  perform pg_temp.is_true((select string_agg(admin_name || ' ' || action, ', ' order by id) from public.hackathon_admin_log) =
    'Admin Ann add_team, Admin Ann open, Admin Ann reset_judge, Ada Admin close, Admin Ann open', 'the record shows which admin did what');

  -- Withdrawing the admin login leaves the judge alone.
  perform public.hackathon_cancel_judge('Admin Ann');
  perform pg_temp.is_true(pg_temp.act(second, 'close') = 'not_signed_in', 'a withdrawn admin is signed out');
  perform pg_temp.is_true(public.hackathon_judge_login(k.user_id, 'Admin-pass-2') = '{"status": "login_not_recognised"}', 'a withdrawn admin cannot sign in');
  perform pg_temp.is_true(jsonb_array_length(public.hackathon_ballot(judge) -> 'scores') = 1, 'the judge login and scores are kept');
end $$;

rollback;

select 'All admin tests passed' as result;
