# Tasks

Groups 1 and 2 ship as the first pull request. Groups 3 to 5 ship as the second. Group 6 ships on its own.

## 1. Content from organisers

- [x] 1.1 Get a working registration link and confirm it opens the form in a private browser window. The flyer's link and QR code returned 404 on December 23, 2026, so also tell organisers to correct the flyer. On December 23, 2026, organisers chose the Teams event for the online session as the registration link; it opens without signing in
- [x] 1.2 Get each trainer's agreement to publish their name and photo, plus the original photos. Record who agreed in the pull request; anyone who hasn't gets the placeholder. As of December 23, 2026, organisers report that all four trainers have agreed
- [ ] 1.3 Get the Wonder Burundi Initiatives logo file with permission to use it, and confirm the spelling of all names with organisers. The logo has been supplied and reads "Wonder Burundi Initiatives"; "Josué Jitimay" is confirmed. Still needed: the spelling of Dally, Hori and Carmel

## 2. Event page

- [x] 2.1 Add `src/constants/hackathon.ts` with the event details, trainers, sessions, criteria and an optional registration link; verify every value against the hackathon-page spec and that the weights add up to 100
- [x] 2.2 Add approved photos and logos under `src/assets/images/hackathon/`; verify that each file is under 300 KB
- [x] 2.3 Build `src/pages/Hackathon.tsx` with its own hero and footer and the route `/hackathon`; verify that opening and reloading `/#/hackathon` shows every section in the spec
- [x] 2.4 Add registration behavior; verify all three states by testing with a link, without a link, and with the clock set past 5:00 PM Bujumbura time on December 27
- [x] 2.5 Add `styles/hackathon.css`, imported above `responsive.css`; verify there is no sideways scrolling at 375, 800 and 1280 pixels
- [x] 2.6 Add a feature card to the top of `src/pages/Events.tsx`; verify that it opens the hackathon page and still shows when calendar events fail to load
- [x] 2.7 Update the README's content guide with the new page and constants file; verify that the paths exist
- [ ] 2.8 Run `npm run typecheck` and `npm run build`, check the page by keyboard and with a screen reader, open the pull request, and verify the page on the live site after it is merged

## 3. Voting database

- [ ] 3.1 Create the Supabase project under an AGA account and give dashboard access to two organisers who are not judges; verify that both can sign in
- [x] 3.2 Write `supabase/hackathon.sql` with the tables, constraints, row-level security and revoked default permissions; verify that it runs without errors on the empty project
- [x] 3.3 Add the four public functions and the organiser functions from the design; verify with `supabase/hackathon_test.sql`, which runs in a transaction that is rolled back
- [x] 3.4 Cover these cases in the test file and verify that all pass: the 81-point worked example, invalid scores, an audience code submitting scores, a lower-case code with spaces, cancelled and replaced codes with saved votes, a repeated vote, votes before opening and after closing, reopening, every refused state change, team changes after opening, tied teams, tied and empty audience votes, audience votes leaving judge ranks unchanged, publishing while open, with missing scores or with fewer than two judges, changes after publication, the exact fields in the results, results before publication, and reset
- [x] 3.5 Verify the permissions over HTTP using only the public key: all tables and organiser functions are refused, and the four public functions respond
- [ ] 3.6 Write `docs/hackathon-voting.md` with the organiser steps for adding teams, creating, replacing and cancelling codes, printing slips with the voting address and a "take a photo of this code" note, opening, checking progress, closing, reopening and publishing; verify by having someone else follow it from start to finish

## 4. Voting page

- [x] 4.1 Add `src/services/hackathonVoting.ts` using `fetch`, with separate errors for an unrecognised code, closed voting and connection failure; verify each one against the test project
- [x] 4.2 Build `src/pages/HackathonVote.tsx` at `/hackathon/vote` with code entry and the not-open and closed messages, and link to it from the hackathon page; verify each voting state and that the link and direct address both work
- [x] 4.3 Add the judge ballot with four scores per team, the guiding questions, saved status and remaining teams; verify that saved scores return after re-entering the code, and that a missing or out-of-range score is pointed out with nothing saved for that team
- [x] 4.4 Add the audience ballot; verify that changing the choice leaves one vote in the database
- [x] 4.5 Handle failed saves; verify with the browser set to offline that entries stay, nothing is reported as saved, and a retry counts once
- [x] 4.6 Pass `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the build in `deploy_to_pages.yml`, and document them in the README; verify that the site still builds without them and the voting page says voting is unavailable

## 5. Results and rehearsal

- [x] 5.1 Show published results on the hackathon page, with the judges' ranking and People's Choice in separate sections; verify that nothing appears before publication
- [x] 5.2 Support saved results in `src/constants/hackathonResults.ts`, which take priority over the database; verify that results still appear with the database address removed
- [ ] 5.3 Run `npm run typecheck` and `npm run build`, check code entry, both ballots and their saved and error messages by keyboard, with a screen reader and at 375 pixels, open the pull request, and verify the voting page on the live site after it is merged
- [ ] 5.4 Rehearse on the live site by the evening of December 26 with at least two judge codes, three audience codes and three teams named "TEST 1" to "TEST 3", from code entry to published results; verify the totals by hand, then reset straight away
- [ ] 5.5 Confirm the reset and print paper score sheets as a backup; verify that no teams, codes, votes or results remain, the state is exactly `not_open`, and the live page shows no results

## 6. Photos, logo and name

- [x] 6.1 Add square photos of Carmel, Dally and, once agreed, Josué under `src/assets/images/hackathon/`, and set `photo` for each in `src/constants/hackathon.ts`; verify that each face is fully visible, each photo is on the right card, each file is under 300 KB, and Hori still has the placeholder
- [x] 6.2 Change "Jitimay Joshua" to "Josué Jitimay" and "Joshua & Dally" to "Josué & Dally" in `src/constants/hackathon.ts`; verify that "Joshua" no longer appears on the page
- [x] 6.3 Show the Wonder Burundi Initiatives logo beside the partnership line in `src/pages/Hackathon.tsx`, with styles in `styles/hackathon.css`; verify at 320, 375, 800 and 1280 pixels that it is whole and nothing scrolls sideways
- [x] 6.4 Run `npm run typecheck` and `npm run build`, open a pull request that records who agreed to their photo, and verify the page on the live site after it is merged
- [x] 6.5 Add Hori's photo in the same way; verify that all four cards show the right photo, and check the live site after the pull request is merged
- [x] 6.6 Replace the backgrounds of Dally's and Hori's photos with plain white; verify that hair, ears and clothing are intact with no leftover background, the faces are unchanged, and the photos still stand out from the page
- [x] 6.7 Show the online session with its Teams link under the training program; verify that the link opens the event without signing in, the block fits at 320, 375, 800 and 1280 pixels, and it disappears after the session ends
- [x] 6.8 Run `npm run typecheck` and `npm run build`, open the pull request, and verify the page on the live site after it is merged
- [x] 6.9 Use the Teams event as the main registration link and say what it opens; verify the button, the closed message after the session, the ended message after the event, and the live site after the pull request is merged
- [x] 6.10 Remove the registration link now that all 30 spots are filled, and say registration is closed; verify that no registration link remains, the online session link still works, and the live site after the pull request is merged
- [x] 6.11 Add the Teams links for the AI and IoT training sessions; verify that each opens its own event without signing in, each disappears when its session ends, and the page fits at 320, 375, 800 and 1280 pixels, then check the live site after the pull request is merged
- [x] 6.12 Add the Teams link for the Entrepreneurship session in the same way, then check the live site after the pull request is merged
- [x] 6.13 In `src/constants/hackathon.ts`, change the Agriculture session to 12:00–12:30 PM and add its Teams event (https://events.teams.microsoft.com/event/f3d29300-baf8-48a2-af42-cfe049e99a94@64afd9ba-0ecf-4acf-bc36-935f6235ba8b), ending at 12:30 PM Bujumbura time on December 26, 2026; verify that all four training buttons open their own events without signing in, the Agriculture button is gone just after 12:30 PM while the online session is still shown, and the page fits at 320, 375, 800 and 1280 pixels
- [x] 6.14 In `src/constants/hackathon.ts` and `src/pages/Hackathon.tsx`, turn the single online session into a list and add the closing session: "Pitches, jury, prizes and closing" ("Pitchs, jury, délibération, prix et clôture"), Sunday, December 27, 3:30–6:00 PM, https://events.teams.microsoft.com/event/0198898a-d832-446f-81ac-e13d16ef40fd@64afd9ba-0ecf-4acf-bc36-935f6235ba8b. Make the "December 26" note refer to the training links only, and give each online session's button a label that names the session; verify that both buttons open their own events without signing in, only the closing session is left just after 1:00 PM on December 26, and none is left after 6:00 PM on December 27
- [x] 6.15 Move the event's end to 6:00 PM on December 27 and show the hours for each day; verify that the page does not say the event has ended at 5:30 PM on December 27, does say so after 6:00 PM, and fits at 320, 375, 800 and 1280 pixels
- [x] 6.16 Run `npm run typecheck` and `npm run build`, open the pull request, and check the live site after it is merged, before the first session at 9:00 AM on December 26
- [x] 6.17 Replace the Teams links of the IoT, Entrepreneurship and Agriculture sessions with the meeting links from the organisers; verify that each button opens its own meeting, then check the live site after the pull request is merged
- [x] 6.18 In `src/constants/hackathon.ts`, replace the Teams link of the closing session with https://teams.microsoft.com/meet/2599927561905242?p=y5WBgJJaJRxcWHxAtd and that of the AI session with https://teams.microsoft.com/meet/2773627661229669?p=uyyPFDdAzjl2mpJJp3, keeping all times; verify that the closing button opens its new link until 6:00 PM on December 27, that the AI button has its new link when the clock is set before 10:00 AM on December 26 and is hidden after, and that the other links are unchanged
- [x] 6.19 Move the whole December 26 program 2 hours later in `src/constants/hackathon.ts` and say so on the page; verify that each button is shown until its session's new end time and the page fits at 320, 375, 800 and 1280 pixels
- [x] 6.20 Remove the questions and recap session at the organisers' request; verify that the closing session is the only online session shown and the training buttons are unchanged
- [x] 6.21 Run `npm run typecheck` and `npm run build`, open the pull request, and check the live site after it is merged, as soon as possible on December 26

## 7. Judge sign-in

- [x] 7.1 Write `supabase/hackathon_judge_login.sql` with user IDs, temporary passwords that must be replaced, lockout after five wrong passwords, and no remaining judge codes; verify with `supabase/hackathon_judge_login_test.sql` on a local database
- [x] 7.2 Add the judge sign-in and new-password screens to the voting page; verify the whole flow against a local database, including wrong passwords, a second device, a lost connection, audience codes, and 320, 375, 800 and 1280 pixels
- [x] 7.3 With the organisers' approval, run both SQL files on the hosted project and create the four judges' logins; verify that the old judge codes are refused and the four judges are kept
- [x] 7.4 Open the pull request, and check a test judge's sign-in, password change and scoring on the live site after it is merged, before the closing session at 3:30 PM on December 27

## 8. Admin page

- [x] 8.1 Write `supabase/hackathon_admin.sql` with an admin role, the overview, the actions and a record of them; verify with `supabase/hackathon_admin_test.sql` on a local database that starts with existing judges, one of them removed and one with a chosen password
- [x] 8.2 Add the admin page; verify the whole vote against a local database, from adding teams to published results, including refusals, a new password for a judge, a second device, a lost connection, and 320, 375, 800 and 1280 pixels, and rerun the judge sign-in checks
- [x] 8.3 With the organisers' approval, run both SQL files on the hosted project and create the admin's login; verify that the judges and their passwords are kept
- [x] 8.4 Open the pull request, and check the admin sign-in on the live site after it is merged, before the closing session at 3:30 PM on December 27

## 9. French

- [x] 9.1 Add French to the voting, sign-in, admin and results screens with a language button; verify the whole vote in French against a local database, including refusals, a lost connection, switching with unsaved scores, and 320, 375, 800 and 1280 pixels, and rerun the English admin and sign-in checks
- [x] 9.2 Open the pull request, and check both languages on the live site after it is merged, before the closing session at 3:30 PM on December 27

## 10. Jonas as second admin

- [x] 10.1 Extend `supabase/hackathon_admin_test.sql` with a judge who has a second login as admin, and a second admin; verify on a local database that both sessions work at once, the judge login can't run admin actions, the admin login can't score, the record names the admin login, and cancelling it keeps the judge login and scores
- [x] 10.2 In `docs/hackathon-voting.md`, replace "They can't be a judge" with the rule and its one exception, and add the check of the admin record before publishing and the command that withdraws the login; verify that the commands run on the local database
- [x] 10.3 With the organisers' approval, before voting opens, create the login "Admin Jonas" on the hosted project and save it in private English and French files outside the repo; verify that it must choose a new password, and that every other login, the teams and the voting state are unchanged
- [x] 10.4 Open the pull request; it changes only the test, the guide and this plan, so the website stays the same

## 11. Lionel replaces Jonas as a judge

- [x] 11.1 On a local database that starts like the hosted one, cancel "Jonas" as a judge and create "Lionel"; verify that Jonas's judge login is refused, "Admin Jonas" can still run the vote, Lionel can score, and the results can be published without Jonas
- [x] 11.2 With the organisers' approval, while voting has not opened and there are no scores, do the same on the hosted project; verify that the other logins, the teams and the voting state are unchanged
- [x] 11.3 Save Lionel's login in the private judge file outside the repo, mark Jonas's section as cancelled, and remove the mention of his judge login from his admin files; verify that Lionel's login must choose a new password
- [x] 11.4 In `docs/hackathon-voting.md`, replace the exception with the rule that nobody is both judge and admin; open the pull request

## Workflow follow-up

- After the event, save the published results into `src/constants/hackathonResults.ts` through a new pull request.
- Export a backup for organisers, then delete the voter and vote records.
- Archive this change once the results are saved.
