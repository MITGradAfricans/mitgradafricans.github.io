-- Tests for hackathon_judge_login.sql. Safe to run at any time before results
-- are published: everything happens in a transaction that is rolled back.
--
-- Success: the result is "All judge login tests passed".
-- Failure: the editor shows an error that starts with "FAILED".

begin;

create function pg_temp.is_true(p_ok boolean, p_what text)
returns void language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FAILED: %', p_what;
  end if;
end $$;

do $$
declare
  a record; b record; again record;
  r jsonb; c1 text; c2 text; t integer;
  v_functions text;
begin
  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  insert into public.hackathon_teams (name) values ('Login test team') returning id into t;
  select * into a from public.hackathon_set_judge_login('Ann Test');
  select * into b from public.hackathon_set_judge_login('Ann Other');
  perform pg_temp.is_true(a.user_id ~ '^ann-[0-9]{4}$' and a.user_id <> b.user_id, 'each judge has their own user ID');
  perform pg_temp.is_true(not exists (select from public.hackathon_logins l
    where l::text ilike '%' || replace(a.temporary_password, '-', '') || '%'
      or l::text ilike '%' || a.temporary_password || '%'), 'passwords are not stored in readable form');

  -- A temporary password can't be used to vote.
  perform public.hackathon_open();
  r := public.hackathon_judge_login(a.user_id, a.temporary_password);
  perform pg_temp.is_true(r = '{"status": "must_change_password"}', 'the temporary password gives no access to the ballot');
  perform pg_temp.is_true(public.hackathon_ballot(a.temporary_password) ->> 'status' = 'code_not_recognised',
    'the temporary password is not a voting code');
  perform pg_temp.is_true(public.hackathon_judge_login(' ' || upper(a.user_id) || ' ',
    lower(replace(a.temporary_password, '-', ' '))) ->> 'status' = 'must_change_password', 'case, spaces and hyphens do not matter in a temporary password');

  -- Choosing a new password.
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, 'wrong', 'Good-pass-1') = '{"status": "login_not_recognised"}', 'changing needs the current password');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, a.temporary_password, 'short12') = '{"status": "password_length"}', 'short passwords are refused');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, a.temporary_password, null) = '{"status": "password_length"}', 'a missing password is refused');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, a.temporary_password, repeat('x', 73)) = '{"status": "password_length"}', 'overlong passwords are refused');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, a.temporary_password, lower(a.temporary_password)) = '{"status": "password_not_new"}', 'the temporary password cannot be kept');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, a.temporary_password, a.user_id) ->> 'status' = 'password_not_new', 'the user ID cannot be the password');
  r := public.hackathon_judge_change_password(a.user_id, a.temporary_password, 'Good-pass-1');
  c1 := r ->> 'code';
  perform pg_temp.is_true(r ->> 'status' = 'signed_in' and r ->> 'name' = 'Ann Test', 'a new password signs the judge in');
  perform pg_temp.is_true(public.hackathon_ballot(c1) ->> 'role' = 'judge', 'a signed-in judge gets the judge ballot');
  perform pg_temp.is_true(public.hackathon_submit_scores(c1, t, 5, 5, 5, 5) ->> 'status' = 'saved', 'a signed-in judge can score');

  -- Signing in again.
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, a.temporary_password) ->> 'status' = 'login_not_recognised', 'the temporary password stops working');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'good-pass-1') ->> 'status' = 'login_not_recognised', 'a chosen password must match exactly');
  r := public.hackathon_judge_login(a.user_id, 'Good-pass-1');
  c2 := r ->> 'code';
  perform pg_temp.is_true(r ->> 'status' = 'signed_in' and c2 <> c1, 'the new password works');
  perform pg_temp.is_true(public.hackathon_submit_scores(c1, t, 1, 1, 1, 1) ->> 'status' = 'code_not_recognised', 'the earlier session ends');
  perform pg_temp.is_true(jsonb_array_length(public.hackathon_ballot(c2) -> 'scores') = 1, 'saved scores are still there');

  -- Unknown IDs and lockout.
  perform pg_temp.is_true(public.hackathon_judge_login('nobody-0000', 'x') = '{"status": "login_not_recognised"}', 'unknown IDs get the same answer');
  perform pg_temp.is_true(public.hackathon_judge_login(null, null) = '{"status": "login_not_recognised"}', 'missing values are refused');
  for i in 1..4 loop
    perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'wrong') ->> 'status' = 'login_not_recognised', 'four wrong passwords do not lock');
  end loop;
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'wrong') ->> 'status' = 'locked', 'the fifth wrong password locks the ID');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'Good-pass-1') ->> 'status' = 'locked', 'a locked ID refuses the right password');
  perform pg_temp.is_true(public.hackathon_judge_change_password(a.user_id, 'Good-pass-1', 'Other-pass-2') ->> 'status' = 'locked', 'a locked ID cannot change its password');
  perform pg_temp.is_true(public.hackathon_ballot(c2) ->> 'status' = 'open', 'a lock does not sign the judge out');
  perform pg_temp.is_true(public.hackathon_judge_login(b.user_id, b.temporary_password) ->> 'status' = 'must_change_password', 'other judges are not locked');
  update public.hackathon_logins set locked_until = clock_timestamp() - interval '1 second' where user_id = a.user_id;
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'Good-pass-1') ->> 'status' = 'signed_in', 'the lock ends');

  -- An organiser gives a new temporary password.
  c1 := public.hackathon_judge_login(a.user_id, 'Good-pass-1') ->> 'code';
  select * into again from public.hackathon_set_judge_login(' ann test ');
  perform pg_temp.is_true(again.user_id = a.user_id and again.temporary_password <> a.temporary_password, 'a reset keeps the user ID');
  perform pg_temp.is_true(public.hackathon_ballot(c1) ->> 'status' = 'code_not_recognised', 'a reset signs the judge out');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, 'Good-pass-1') ->> 'status' = 'login_not_recognised', 'a reset ends the old password');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, again.temporary_password) ->> 'status' = 'must_change_password', 'a reset password must be changed too');
  perform pg_temp.is_true((select count(*) from public.hackathon_scores) = 1, 'a reset keeps saved scores');

  perform public.hackathon_cancel_judge('Ann Test');
  perform pg_temp.is_true(public.hackathon_judge_login(a.user_id, again.temporary_password) ->> 'status' = 'login_not_recognised', 'a cancelled judge cannot sign in');

  -- Public permissions.
  perform pg_temp.is_true((select relrowsecurity from pg_class where oid = 'public.hackathon_logins'::regclass), 'logins has row-level security');
  perform pg_temp.is_true(not has_table_privilege(who, 'public.hackathon_logins', what), who || ' cannot ' || what || ' logins')
    from unnest(array['anon', 'authenticated']) as who,
      unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) as what;
  select string_agg(p.proname, ', ' order by p.proname) into v_functions from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'hackathon\_%'
      and p.proname not like 'hackathon\_admin\_%' -- checked in hackathon_admin_test.sql
      and has_function_privilege('anon', p.oid, 'EXECUTE');
  perform pg_temp.is_true(v_functions = 'hackathon_ballot, hackathon_judge_change_password, hackathon_judge_login, hackathon_results, hackathon_submit_favourite, hackathon_submit_scores',
    'the public can call only the six website functions, not: ' || coalesce(v_functions, 'none'));

  perform public.hackathon_reset('DELETE ALL HACKATHON DATA');
  perform pg_temp.is_true(not exists (select from public.hackathon_logins), 'reset removes the logins');
end $$;

rollback;

select 'All judge login tests passed' as result;
