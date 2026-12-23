-- Tests for hackathon.sql. Run in the Supabase SQL editor before adding real
-- teams or codes. Everything happens in a transaction that is rolled back.
--
-- Success: the result is "All hackathon voting tests passed".
-- Failure: the editor shows an error that starts with "FAILED".

begin;

do $$
begin
  if (select state from public.hackathon_state) <> 'not_open'
    or exists (select from public.hackathon_teams)
    or exists (select from public.hackathon_voters) then
    raise exception 'Stopped: this project already has hackathon data. Run the tests on an empty project, or after hackathon_reset().';
  end if;
end $$;

create function pg_temp.is_true(p_ok boolean, p_what text)
returns void language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FAILED: %', p_what;
  end if;
end $$;

-- Checks that a statement is refused, with an error containing p_expected.
create function pg_temp.is_refused(p_sql text, p_expected text, p_what text)
returns void language plpgsql as $$
declare
  v_error text;
begin
  begin
    execute p_sql;
  exception when others then
    v_error := sqlerrm;
  end;
  if v_error is null then
    raise exception 'FAILED: % (it was allowed)', p_what;
  elsif position(p_expected in v_error) = 0 then
    raise exception 'FAILED: % (unexpected error: %)', p_what, v_error;
  end if;
end $$;

create function pg_temp.score(p_code text, p_team integer, a numeric, b numeric, c numeric, d numeric)
returns text language sql as $$
  select public.hackathon_submit_scores(p_code, p_team, a, b, c, d) ->> 'status';
$$;

create function pg_temp.vote(p_code text, p_team integer)
returns text language sql as $$
  select public.hackathon_submit_favourite(p_code, p_team) ->> 'status';
$$;

do $$
declare
  ann text; ben text; ann_old text; cat text;
  aud text[];
  t1 integer; t2 integer; t3 integer;
  r jsonb;
  before_ranking jsonb;
  v_table text;
  v_function text;
begin
  -- Voting codes ------------------------------------------------------------
  ann := public.hackathon_create_judge_code('Ann');
  ben := public.hackathon_create_judge_code('Ben');
  select array_agg(code) into aud from public.hackathon_create_audience_codes(4);
  perform pg_temp.is_true(ann ~ '^[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$', 'codes have ten clear characters');
  perform pg_temp.is_true(cardinality(aud) = 4, 'the requested number of audience codes is created');
  perform pg_temp.is_true(not exists (
    select from public.hackathon_voters v
    where v::text ilike '%' || replace(ann, '-', '') || '%'), 'codes are not stored in readable form');
  perform pg_temp.is_true((select count(*) from public.hackathon_voters
    where role = 'audience' and judge_name is not null) = 0, 'audience codes hold no name');
  perform pg_temp.is_refused('select public.hackathon_create_judge_code('' ann '')',
    'already has a code', 'a judge cannot have two active codes');
  perform pg_temp.is_refused('select public.hackathon_create_audience_codes(0)',
    'between 1 and 100', 'the number of codes is checked');

  -- Before voting opens -----------------------------------------------------
  perform pg_temp.is_refused('select public.hackathon_open()', 'Add the teams', 'voting cannot open without teams');
  insert into public.hackathon_teams (name, description) values ('Team 1', 'First') returning id into t1;
  insert into public.hackathon_teams (name) values ('Team 2') returning id into t2;
  insert into public.hackathon_teams (name) values ('Team 3') returning id into t3;
  perform pg_temp.is_refused('insert into public.hackathon_teams (name) values ('' team 1'')',
    'hackathon_teams_name', 'two teams cannot share a name');

  perform pg_temp.is_true(public.hackathon_ballot(ann) = '{"status": "not_open", "role": "judge"}',
    'before opening, a judge is told so and sees no teams');
  perform pg_temp.is_true(pg_temp.score(ann, t1, 5, 5, 5, 5) = 'not_open', 'scores are refused before opening');
  perform pg_temp.is_true(pg_temp.vote(aud[1], t1) = 'not_open', 'votes are refused before opening');
  perform pg_temp.is_refused('select public.hackathon_close()', 'not open', 'voting cannot close before opening');
  perform pg_temp.is_refused('select public.hackathon_publish()', 'Close voting', 'results cannot be published before opening');
  perform pg_temp.is_refused('update public.hackathon_state set state = ''published''',
    'by hand', 'the state cannot be edited by hand');
  perform pg_temp.is_refused('delete from public.hackathon_state', 'by hand', 'the state cannot be deleted');

  perform public.hackathon_open();
  perform pg_temp.is_refused('select public.hackathon_open()', 'already open', 'voting cannot open twice');

  -- Recognising codes -------------------------------------------------------
  perform pg_temp.is_true(public.hackathon_ballot('  ' || lower(replace(ann, '-', ' - ')) || ' ') ->> 'status' = 'open',
    'a code typed in lower case with spaces works');
  perform pg_temp.is_true(public.hackathon_ballot('WRONG-CODES') = '{"status": "code_not_recognised"}', 'an unknown code is refused');
  perform pg_temp.is_true(public.hackathon_ballot('') = '{"status": "code_not_recognised"}', 'an empty code is refused');
  perform pg_temp.is_true(public.hackathon_ballot(null) = '{"status": "code_not_recognised"}', 'a missing code is refused');
  perform pg_temp.is_true(pg_temp.score('WRONG-CODES', t1, 5, 5, 5, 5) = 'code_not_recognised', 'an unknown code cannot score');
  perform pg_temp.is_true(pg_temp.vote('WRONG-CODES', t1) = 'code_not_recognised', 'an unknown code cannot vote');

  -- Scoring -----------------------------------------------------------------
  r := public.hackathon_ballot(ann);
  perform pg_temp.is_true(r ->> 'role' = 'judge' and jsonb_array_length(r -> 'teams') = 3 and r -> 'scores' = '[]',
    'a judge sees every team and no scores yet');
  perform pg_temp.is_true(pg_temp.score(aud[1], t1, 5, 5, 5, 5) = 'wrong_role', 'an audience code cannot score');
  perform pg_temp.is_true(pg_temp.vote(ann, t1) = 'wrong_role', 'a judge code cannot cast an audience vote');
  perform pg_temp.is_true(pg_temp.score(ann, -1, 5, 5, 5, 5) = 'unknown_team', 'an unknown team cannot be scored');
  perform pg_temp.is_true(pg_temp.vote(aud[1], null) = 'unknown_team', 'a vote needs a team');
  perform pg_temp.is_true(public.hackathon_submit_scores(ann, t1, 0, 11, 7.5, null)
    = '{"status": "invalid_scores", "fields": ["technical_execution", "africa_fit", "feasibility", "clarity_of_demo"]}',
    'every missing or invalid score is named');
  perform pg_temp.is_true(public.hackathon_submit_scores(ann, t1, 8, 9, 'NaN', 10) -> 'fields' = '["feasibility"]',
    'only the invalid score is named');
  perform pg_temp.is_true(not exists (select from public.hackathon_scores)
    and not exists (select from public.hackathon_favourites), 'refused scores and votes store nothing');

  perform pg_temp.is_true(pg_temp.score(ann, t1, 1, 1, 1, 1) = 'saved', 'valid scores are saved');
  perform pg_temp.is_true(pg_temp.score(ann, t1, 8, 9, 6, 10) = 'saved', 'scores can be changed');
  perform pg_temp.is_true((select count(*) from public.hackathon_scores) = 1, 'changed scores replace the old ones');
  perform pg_temp.is_true(public.hackathon_ballot(ann) -> 'scores' = jsonb_build_array(jsonb_build_object(
    'team_id', t1, 'technical_execution', 8, 'africa_fit', 9, 'feasibility', 6, 'clarity_of_demo', 10)),
    'a returning judge sees their saved scores');
  perform pg_temp.is_true(public.hackathon_ballot(ben) -> 'scores' = '[]', 'a judge cannot see another judge''s scores');

  -- Audience votes ----------------------------------------------------------
  perform pg_temp.is_true(pg_temp.vote(aud[1], t1) = 'saved', 'an audience vote is saved');
  perform pg_temp.is_true(pg_temp.vote(aud[1], t2) = 'saved', 'an audience vote can be changed');
  perform pg_temp.is_true(pg_temp.vote(aud[1], t2) = 'saved', 'sending the same vote again works');
  perform pg_temp.is_true((select array_agg(team_id) from public.hackathon_favourites) = array[t2], 'one voter has one vote');
  perform pg_temp.is_true((public.hackathon_ballot(aud[1]) ->> 'favourite_team_id')::integer = t2,
    'a returning audience member sees their choice');

  -- Teams are fixed once voting has opened ----------------------------------
  perform pg_temp.is_refused('insert into public.hackathon_teams (name) values (''Late'')',
    'no longer be added', 'a team cannot be added after opening');
  perform pg_temp.is_refused(format('delete from public.hackathon_teams where id = %s', t3),
    'no longer be added or removed', 'a team cannot be removed after opening');
  update public.hackathon_teams set name = 'Team Three' where id = t3;

  -- Closing, reopening and publishing too early ------------------------------
  perform pg_temp.is_refused('select public.hackathon_publish()', 'Close voting', 'results cannot be published while voting is open');
  perform public.hackathon_close();
  perform pg_temp.is_true(pg_temp.score(ann, t2, 5, 5, 5, 5) = 'closed', 'scores are refused after closing');
  perform pg_temp.is_true(pg_temp.vote(aud[2], t1) = 'closed', 'votes are refused after closing');
  perform pg_temp.is_true(public.hackathon_ballot(ann) = '{"status": "closed", "role": "judge"}', 'after closing, a judge is told so');
  perform pg_temp.is_refused('select public.hackathon_close()', 'not open', 'voting cannot close twice');
  perform pg_temp.is_refused('select public.hackathon_publish()', 'Ben has not scored Team 1, Team 2, Team Three',
    'publishing names the unfinished judge and teams');
  perform pg_temp.is_true(public.hackathon_results() is null, 'there are no results before publishing');
  perform public.hackathon_open();
  perform pg_temp.is_true((select count(*) from public.hackathon_scores) = 1
    and (select count(*) from public.hackathon_favourites) = 1, 'reopening keeps saved votes');

  -- Replaced and cancelled codes --------------------------------------------
  ann_old := ann;
  ann := public.hackathon_replace_judge_code('ann');
  perform pg_temp.is_true(public.hackathon_ballot(ann_old) = '{"status": "code_not_recognised"}', 'a replaced code stops working');
  perform pg_temp.is_true(jsonb_array_length(public.hackathon_ballot(ann) -> 'scores') = 1, 'a replacement code keeps saved scores');
  perform pg_temp.is_refused('select public.hackathon_replace_judge_code(''Nobody'')', 'no active judge', 'only a real judge''s code is replaced');

  -- Ann: 81, 50, 50. Ben: 100, 50, 50. Teams 2 and 3 tie at 50.
  perform pg_temp.score(ann, t2, 5, 5, 5, 5);
  perform pg_temp.score(ann, t3, 5, 5, 5, 5);
  perform pg_temp.score(ben, t1, 10, 10, 10, 10);
  perform pg_temp.score(ben, t2, 5, 5, 5, 5);
  perform pg_temp.score(ben, t3, 5, 5, 5, 5);
  -- Cat scores very low and is then cancelled, so none of it may count.
  cat := public.hackathon_create_judge_code('Cat');
  perform pg_temp.score(cat, t1, 1, 1, 1, 1);
  perform pg_temp.is_true(public.hackathon_cancel_judge('Cat') like 'Cat is cancelled%', 'a judge can be cancelled');
  perform pg_temp.is_true(public.hackathon_ballot(cat) = '{"status": "code_not_recognised"}',
    'a cancelled code looks the same as an unknown one');
  perform pg_temp.is_true(pg_temp.score(cat, t2, 1, 1, 1, 1) = 'code_not_recognised', 'a cancelled judge cannot score');

  -- One vote each for teams 1 and 2. Team 3's two votes are cancelled.
  perform pg_temp.vote(aud[2], t1);
  perform pg_temp.vote(aud[3], t3);
  perform pg_temp.vote(aud[4], t3);
  perform public.hackathon_cancel_audience_code(lower(aud[3]));
  perform public.hackathon_cancel_audience_code(aud[4]);
  perform pg_temp.is_refused(format('select public.hackathon_cancel_audience_code(%L)', ann),
    'not an active audience code', 'a judge code is not cancelled as an audience code');
  perform pg_temp.is_true((select array_agg(who || ' ' || done || '/' || out_of) from public.hackathon_progress())
    = array['Ann 3/3', 'Ben 3/3', 'Audience votes 2/2'], 'progress counts only active codes');

  -- Too few judges ----------------------------------------------------------
  perform public.hackathon_close();
  begin
    perform pg_temp.is_true(public.hackathon_cancel_judge('Ben') like '%now have 1.%', 'cancelling warns when too few judges remain');
    perform pg_temp.is_refused('select public.hackathon_publish()', 'At least two active judges', 'one judge is not enough to publish');
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then raise; end if;
  end;

  -- No audience votes: no People's Choice, and the same judges' ranking ------
  begin
    delete from public.hackathon_favourites;
    perform public.hackathon_publish();
    before_ranking := public.hackathon_results() -> 'ranking';
    perform pg_temp.is_true(public.hackathon_results() -> 'peoples_choice' = '[]', 'without audience votes there is no People''s Choice');
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then raise; end if;
  end;

  -- Published results -------------------------------------------------------
  perform public.hackathon_publish();
  r := public.hackathon_results();
  -- Team 1 is the average of 81 and 100.
  perform pg_temp.is_true(r = '{
    "ranking": [
      {"team": "Team 1", "score": 90.5, "rank": 1},
      {"team": "Team 2", "score": 50.0, "rank": 2},
      {"team": "Team Three", "score": 50.0, "rank": 2}],
    "peoples_choice": ["Team 1", "Team 2"]}', 'results show exact scores, shared ranks and joint winners, and nothing else: ' || r::text);
  perform pg_temp.is_true(r -> 'ranking' = before_ranking, 'audience votes do not change the judges'' ranking');

  perform pg_temp.is_refused('select public.hackathon_open()', 'cannot be reopened', 'voting cannot reopen after publishing');
  perform pg_temp.is_refused('select public.hackathon_close()', 'not open', 'published results cannot go back to closed');
  perform pg_temp.is_refused('select public.hackathon_publish()', 'Close voting', 'results cannot be published twice');
  perform pg_temp.is_refused('select public.hackathon_cancel_judge(''Ben'')', 'no longer be cancelled', 'judges cannot be cancelled after publishing');
  perform pg_temp.is_refused(format('update public.hackathon_teams set name = ''X'' where id = %s', t1),
    'no longer be changed', 'teams cannot be renamed after publishing');
  perform pg_temp.is_true(pg_temp.vote(aud[1], t1) = 'published', 'votes are refused after publishing');
  update public.hackathon_scores set technical_execution = 1 where true;
  update public.hackathon_voters set active = false where true;
  perform pg_temp.is_true(public.hackathon_results() = r, 'later changes do not alter published results');

  -- The worked example from the specification ---------------------------------
  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  ann := public.hackathon_create_judge_code('Ann');
  ben := public.hackathon_create_judge_code('Ben');
  insert into public.hackathon_teams (name) values ('Example') returning id into t1;
  perform public.hackathon_open();
  perform pg_temp.score(ann, t1, 8, 9, 6, 10);
  perform pg_temp.score(ben, t1, 8, 9, 6, 10);
  perform public.hackathon_close();
  perform public.hackathon_publish();
  perform pg_temp.is_true((public.hackathon_results() #>> '{ranking,0,score}')::numeric = 81, 'scores of 8, 9, 6 and 10 total 81');

  -- Reset -------------------------------------------------------------------
  perform pg_temp.is_refused('select public.hackathon_reset(''yes'')', 'Nothing was deleted', 'reset needs the exact phrase');
  perform pg_temp.is_refused('select public.hackathon_reset(null)', 'Nothing was deleted', 'reset needs a phrase');
  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  perform pg_temp.is_true((select state from public.hackathon_state) = 'not_open'
    and public.hackathon_results() is null
    and not exists (select from public.hackathon_teams)
    and not exists (select from public.hackathon_voters)
    and not exists (select from public.hackathon_scores)
    and not exists (select from public.hackathon_favourites)
    and not exists (select from public.hackathon_published), 'reset removes everything');

  -- Public permissions --------------------------------------------------------
  foreach v_table in array array['state', 'teams', 'voters', 'scores', 'favourites', 'published'] loop
    perform pg_temp.is_true((select relrowsecurity from pg_class
      where oid = ('public.hackathon_' || v_table)::regclass), v_table || ' has row-level security');
    perform pg_temp.is_true(not has_table_privilege(who, 'public.hackathon_' || v_table, what),
        who || ' cannot ' || what || ' ' || v_table)
      from unnest(array['anon', 'authenticated']) as who,
        unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) as what;
  end loop;
  select string_agg(p.proname, ', ' order by p.proname) into v_function from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'hackathon\_%'
      and has_function_privilege('anon', p.oid, 'EXECUTE');
  perform pg_temp.is_true(v_function = 'hackathon_ballot, hackathon_results, hackathon_submit_favourite, hackathon_submit_scores',
    'the public can call only the four website functions, not: ' || coalesce(v_function, 'none'));
end $$;

rollback;

select 'All hackathon voting tests passed' as result;
