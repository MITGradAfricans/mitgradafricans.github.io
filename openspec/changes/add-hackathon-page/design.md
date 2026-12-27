# Design

## Context

See proposal.md for motivation and the specs for required behavior. These facts shape the approach:

- The site is a static React app on GitHub Pages. It has no server, so anything in the page or its build is public, and rules can only be enforced in the database.
- Routing uses `HashRouter`, so shareable addresses look like `https://aga.mit.edu/#/hackathon`.
- There is no shared layout. Each page renders its own `HeroSection` (which contains the navbar) and `Footer`.
- There is no automated test suite. Type check, build and manual checks are the current gates.
- The deploy builds with Node 20.
- The event starts on December 26, 2026, and voters will mostly be on phones, possibly with a weak connection.

## Goals / Non-Goals

**Goals:**

- Get the event page live before voting is finished.
- Keep votes private and valid even if someone calls the database directly.
- Leave organisers with a simple routine on the day, and a fallback that needs no code.

**Non-Goals:**

- Managing people from the website. Organisers create judges, the admin and audience codes in the Supabase dashboard.
- Team sign-up or project uploads on the site.
- Registration on the site. It stays in the organisers' form.
- Support for future hackathons. The data model covers this one event.
- A Kirundi version, or a French version of the event page. The voting, admin and results screens are in French and English.

## Decisions

### 1. Supabase as the hosted database

Supabase provides Postgres with an HTTP interface, so rules live next to the data and no server has to be run. The free plan is enough for about 30 attendees.

*Alternatives:* Firebase can do this too, but weighted averages, completeness checks and ranking are simpler in SQL. A custom server means more to build and operate in three days.

### 2. Voting codes instead of email accounts

Organisers create a random 10-character code per voter and hand it out on paper. Codes leave out look-alike characters (`0/O`, `1/I/L`). The database stores only a SHA-256 hash, so codes can't be read back after they are created. With about 31 possible characters per position, a code has roughly 8 × 10^14 possibilities, which makes guessing impractical. The database converts codes to upper case and strips spaces and hyphens before hashing, both when creating and when checking them.

Replacing a judge's code changes the hash on the same voter record, so saved scores are kept. Lost audience codes are not replaced: nothing links them to a person, so the old one could not be cancelled and might be used for a second vote. Slips tell the audience to take a photo of their code.

*Alternative:* email sign-in. Supabase's built-in email is currently limited to 2 messages an hour for the whole project, so it would need a separate mail provider. It would also collect personal data and fail for anyone who can't open their inbox at the venue.

**Judges have since moved to a user ID and password**, at the organisers' request. The first password is temporary and must be replaced. This lives in the same database (`supabase/hackathon_judge_login.sql`) instead of Supabase Auth, which needs an email address for each judge and the project's secret key to create accounts.

- Passwords are stored as bcrypt hashes. Five wrong passwords lock the user ID for two minutes, and each ID ends in four random digits so strangers can't easily lock a judge out.
- A temporary password returns only "must change password". The database gives access to the ballot after the change, so the rule can't be skipped by calling it directly.
- Signing in creates a fresh random code on the judge's existing voter record. The page uses it for the ballot functions, which did not have to change. The previous code stops working, so a judge is signed in on one device at a time.
- The page keeps the code in memory only. Reloading the page means signing in again.
- Judge codes stop working, and the functions that created them are removed.

Audience members keep their paper codes: no account is needed for a single vote.

**An admin runs the vote from the website**, at `/#/hackathon/admin`, at the organisers' request (`supabase/hackathon_admin.sql`). The admin is another role on the voter record and signs in exactly like a judge. Two functions serve the page: one returns the overview, and one runs an action by calling the existing organiser functions, so the same rules apply as in the SQL editor. Names are unique among active people, so one login can't be both judge and admin.

**Jonas is a judge and the second admin**, as an exception the organisers asked for. Jonas gets a second login, created with the existing `hackathon_set_admin_login('Admin Jonas')`. Nothing else changes: the database already accepts several admins, and the website already sends each login to its own page.

- The name "Admin Jonas" gives a user ID that starts with `admin-`, so it isn't confused with the judge's ID, which starts with `jonas-`. It also keeps the two apart in `hackathon_admin_log`.
- The logins have separate passwords and sessions, so using one doesn't sign Jonas out of the other.
- Rejected: one login with both roles. It would mean changing the sign-in, permission and scoring functions on the day of the vote, and signing in to one page would sign Jonas out of the other.
- Rejected: Jonas as admin only. It avoids the conflict of interest, but the organisers want Jonas to keep judging.

The database can't tell that both logins belong to one person, so the conflict of interest is handled by the organisers (see Risks).

An admin never sees a score. They could still give a judge a new temporary password and sign in as that judge. This is accepted because a judge must be able to get back in during the event; every action is recorded in `hackathon_admin_log`, and the judge is signed out, so it doesn't go unnoticed.

**The voting, sign-in, admin and results screens are in French and English**, at the organisers' request. All their text is in `src/constants/hackathonText.ts`, where the type check fails if one language misses an entry. The first language is the browser's; the visitor's own choice is kept in `localStorage`, which holds nothing else. The database still explains a refused admin action in English, and the page translates the known messages. An unknown message is shown in English with a French introduction, so changing the wording in the SQL files means changing it there too.

### 3. The database is reachable only through eight functions

The tables have row-level security on with no policies, and the public roles `anon` and `authenticated` have no rights on them. The page can call only these functions:

| Function | Purpose |
| --- | --- |
| `hackathon_ballot(code)` | Returns the role, voting state, teams and the voter's own saved ballot |
| `hackathon_judge_login(user ID, password)` | Signs a judge in, or asks for a new password |
| `hackathon_judge_change_password(user ID, password, new password)` | Replaces the password and signs the judge in |
| `hackathon_admin_overview(code)` | Returns the state, teams, which judges have finished, and the number of audience votes |
| `hackathon_admin_action(code, action, …)` | Runs one admin action, or returns the reason it was refused |
| `hackathon_submit_scores(code, team, four scores)` | Saves or replaces one judge's scores for one team |
| `hackathon_submit_favourite(code, team)` | Saves or replaces one audience vote |
| `hackathon_results()` | Returns team names, judge scores, ranks and the People's Choice winner names, or nothing until published. Never returns vote counts |

They run as `security definer` with an empty `search_path` and fully qualified names. Execute rights are revoked from `public`, `anon` and `authenticated` for every function first, because Postgres and Supabase grant them by default. Then `anon` gets execute on these eight only. Each function checks the code, role and voting state itself.

Organiser functions (create, replace or cancel codes, open, close, publish, check progress, reset) get no public grant and run only from the dashboard.

### 4. Plain `fetch`, no client library

The page makes four kinds of request, which `fetch` handles in one small service file, like `src/services/googleCalendar.ts`. The current `@supabase/supabase-js` also asks for Node 22, while the deploy uses Node 20.

### 5. Data model

- `hackathon_state`: a single row with `not_open`, `open`, `closed` or `published`
- `hackathon_teams`: name, short description
- `hackathon_voters`: code hash, role, active flag, and a label for judges only
- `hackathon_logins`: one row per judge with the user ID, password hash, whether it must be changed, and failed attempts
- `hackathon_scores`: voter, team and four whole-number columns, each checked to be 1–10; unique on voter and team
- `hackathon_favourites`: voter and team; unique on voter
- `hackathon_published`: the final results, written once at publication

Voting can only move in these ways, and every other move is refused:

```
not_open → open → closed → published
             ↑       │
             └───────┘  reopen
```

The one exception is `hackathon_reset`, which deletes all teams, codes, scores, votes and results and returns to `not_open`. It is for clearing the rehearsal and requires typing a confirmation phrase.

Publishing checks that there are at least two active judges and no missing scores, then writes the final results in the same transaction. `hackathon_results()` reads only that copy, so later changes can't alter what was published. A database trigger blocks adding or deleting teams once voting has opened.

The unique constraints make a retry or a changed vote replace the old one instead of adding to it. Votes lock the state row while saving, so a vote can't slip in after closing.

Averages keep full precision for ranking. The page rounds to one decimal. Scores from cancelled judge codes and votes from cancelled audience codes are left out of the results. If the audience vote is tied, all tied teams are shown as joint winners.

### 6. Published results are also saved in the site

The page reads results from the database at first, so they appear as soon as organisers publish. A follow-up pull request then copies them to `src/constants/hackathonResults.ts`, which takes priority. This is needed because Supabase pauses free projects after about a week of low activity.

### 7. Link from the Events page, not the navbar

A sixth navbar link makes labels wrap at around 800 pixels wide. The event is also temporary, so it gets a feature card at the top of the Events page.

### 8. Content in one constants file

Trainers, sessions, criteria and the online sessions live in `src/constants/hackathon.ts`, following `teamMembers.ts`. The criteria weights also exist in the database, where the totals are calculated, so the database test checks the worked example from the spec.

The online sessions are a list, and each entry has its own title, date, link and end time and disappears on its own. Only the closing session is listed: organisers asked to remove the questions and recap session of December 26. The closing session is not added to the training program, because it is not training and takes place on the second day.

The flyer gives 08:00 AM – 5:00 PM for both days, but the Teams event for the closing session runs until 6:00 PM on December 27. The plan follows the Teams event for that day, because the page would otherwise say the event has ended during the prize-giving. December 26 keeps the flyer's hours.

### 9. Images are prepared before they are added

The trainer card shows a centered square, which would cut off the top of the head in a tall photo. Each photo is therefore cropped to a square around the face, resized to at most 640 pixels, and saved without metadata. At the organisers' request, the backgrounds of Dally's and Hori's photos are replaced with plain white. The people themselves are never retouched.

- **Josué Jitimay:** the portrait from the trainer's portfolio (https://portfolio-steel-one-91.vercel.app/). It is copied into the repo, because a link to the image would break if the portfolio changed. The card does not link to the portfolio.
- **Carmel, Dally and Hori:** the photos supplied by the organisers.

The logo has white lettering on its own teal background, so it keeps that background and is shown as a rounded tile in the hero, beside the partnership line. The text already names the partner, so the image has empty alternative text to stop screen readers saying the name twice.

## Risks / Trade-offs

- **Voting is not ready in time** → The event page ships first. Voting must pass a full rehearsal by the evening of December 26. If it doesn't, use paper score sheets with the same four criteria and a spreadsheet for the totals.
- **Weak internet at the venue** → Entries stay on screen when saving fails, and retries are safe. Keep paper score sheets on hand in any case.
- **A lost or shared code** → Organisers give a judge a new temporary password, or cancel any code they can identify. A lost audience code is a lost vote. Anyone holding a code can use it, so judges' slips are handed over in person.
- **The rehearsal shows made-up results on the live site** → Name the teams "TEST 1" and so on, publish only long enough to check, then reset straight away.
- **Code guessing** → Codes are too long to guess in practice. There is no separate rate limit.
- **Teams vote for themselves in People's Choice** → Accepted. It is a separate award, and organisers can announce that rule.
- **A dashboard user can read and change votes** → Limit dashboard access to two named organisers who are not judges. The published copy is protected from later mistakes, but not from someone with this access who changes it on purpose.
- **Jonas both judges and can run the vote** → With the admin login, Jonas could give another judge a new temporary password and sign in as that judge, or see who has finished and choose when to close. Jonas can't see anyone's scores. The organisers accept this: Jonas has the same admin role as Kaneza Marie Stessy, not only as a backup. The two agree who opens, closes and publishes, so they don't act at the same moment. The other judges are told beforehand. Before publishing, an organiser who is not a judge checks `hackathon_admin_log` for actions by "Admin Jonas", because published results can't be changed.
- **A wrong permission exposes votes** → An SQL test acts as the public role and confirms that tables and organiser functions are refused. Repeat the check with real HTTP requests before the event.
- **GitGuardian** → If PR #12 is merged before its API key is added, every deploy is blocked, including this one.

## Migration Plan

1. Merge the event page. It works without the database.
2. Create the Supabase project, run the SQL file and its test, then add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to GitHub Actions. Both are public by design. The secret key never goes into the repo or GitHub.
3. Merge the voting page and rehearse on the live site with test codes. Then clear the test data.
4. On the day: add teams, create codes, open voting, check that every judge has finished, close voting, publish. If a judge is unfinished after closing, reopen.
5. Afterwards: save the results into the site, export a backup, then delete the voter and vote records.

**Rollback:** revert the pull request. The event page and the voting page can be reverted separately. To withdraw Jonas's admin login, run `select hackathon_cancel_judge('Admin Jonas');`, which works for any login by name and leaves the judge login "Jonas" alone.

## Open Questions

None of these change what gets built:

- Who are the judges? If trainers mentor teams, organisers should decide whether they may also judge.
- Does the training program repeat on December 27? All the training Teams events are for December 26, and the flyer doesn't say. The page therefore labels the training links as December 26.
- Do organisers agree that December 27 ends at 6:00 PM? The plan assumes so (see decision 8). If the Teams event is changed to end at 5:00 PM, only the times in the constants file change.
- When does voting open and close on December 27? Pitches start at 3:30 PM, and results must be published before the prizes are given, during the same session.
- Which AGA account will own the Supabase project?
