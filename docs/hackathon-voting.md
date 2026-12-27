# Running the hackathon vote

For the two organisers who run voting at the Agritech & AI Hackathon. You don't need to write code. You copy the lines below into Supabase and press **Run**.

Judges and organisers should be different people, because organisers can see and change every vote.

## Before the event

### 1. Set up the project (once)

1. Sign in to [Supabase](https://supabase.com/dashboard) with the AGA account and create a project. Keep the database password somewhere safe.
2. Open **SQL Editor**, paste in everything from [`supabase/hackathon.sql`](../supabase/hackathon.sql), and press **Run**.
3. Start a new query, paste in everything from [`supabase/hackathon_test.sql`](../supabase/hackathon_test.sql), and press **Run**. You should see **All hackathon voting tests passed**. If you see an error, stop and ask a site maintainer.
4. Do the same with [`supabase/hackathon_judge_login.sql`](../supabase/hackathon_judge_login.sql), then [`supabase/hackathon_judge_login_test.sql`](../supabase/hackathon_judge_login_test.sql). You should see **All judge login tests passed**. Then do the same with [`supabase/hackathon_admin.sql`](../supabase/hackathon_admin.sql) and [`supabase/hackathon_admin_test.sql`](../supabase/hackathon_admin_test.sql), which should say **All admin tests passed**.
5. Send a site maintainer the **Project URL** and the **publishable key** from the project's API settings, so they can connect the website. Never send anyone the secret key or the database password.

Supabase may warn that a query is destructive before it runs these files. That is expected on a new, empty project, so confirm and run it.

Free projects pause after about a week without use, so check that the project is running the day before the event.

### 2. Rehearse

Do this before you add the real teams or print any slips, because clearing the rehearsal deletes everything.

1. Follow steps 3 and 4 below with teams called "TEST 1", "TEST 2" and "TEST 3", two judge logins and three audience codes.
2. Go through every step in **On the day**, signing in as each judge and entering each audience code on the voting page. Check one team's score by hand.
3. The made-up results now show on the public website, so clear them straight away:

```sql
select hackathon_reset('DELETE ALL HACKATHON DATA');
```

**This deletes all teams, codes, votes and results, and can't be undone.** Any slips you have printed stop working. Never run it during the real event.

### 3. Add the teams

Open **Table Editor → hackathon_teams → Insert row**. Fill in **name** and, if you like, a short **description**. Leave **id** empty.

Check the list carefully. **Once voting opens, you can fix spelling but you can't add or remove a team.**

### 4. Create the judges' logins and the audience codes

Run these in the SQL Editor. **Each password and code is shown only once, so copy it before you run anything else.**

All the judges in one go. This gives each judge a user ID and a temporary password, which they must replace before they can vote. Replace the names, and keep the quote marks and commas. You need at least two judges, and three is safer in case one can't finish:

```sql
select login.*
from unnest(array['First judge', 'Second judge', 'Third judge']) as name,
  hackathon_set_judge_login(name) as login;
```

If a name has an apostrophe, leave it out, and spell the name the same way every time. Judges' names are never published.

Audience codes, one per person. Change 30 to the number you need, up to 100 at a time:

```sql
select * from hackathon_create_audience_codes(30);
```

### 5. Create the admin's login

The admin runs the vote from the website, without Supabase, and never sees any scores. You can have more than one admin. **Nobody should be both a judge and an admin.** The database only compares names, so check this yourself.

```sql
select * from hackathon_set_admin_login('Admin name');
```

Give them the user ID and temporary password privately. They sign in at **aga.mit.edu/#/hackathon/admin** and choose their own password. The same command gives them a new temporary password if they forget it.

On that page, the admin can add and remove teams before voting opens, see which judges have finished, open, close and publish the vote, and give a judge a new temporary password.

**Choose someone you trust.** An admin who gives a judge a new temporary password could use it to sign in as that judge. Every action is recorded with the time, so you can check:

```sql
select * from hackathon_admin_log order by id;
```

If there are two admins, agree who opens, closes and publishes the vote.

**To make a judge an admin instead**, do this before voting opens. Cancel their judge login, which can't be undone, then create the admin login and a login for the new judge:

```sql
select hackathon_cancel_judge('Old judge');
select * from hackathon_set_admin_login('Admin Old judge');
select * from hackathon_set_judge_login('New judge');
```

`hackathon_cancel_judge` also withdraws an admin login, if you give the admin's name.

### 6. Print the slips

Put one code on each audience slip:

> **Vote at aga.mit.edu/#/hackathon/vote**
> Your code: **ABCDE-FGHJK**
> Take a photo of this code. A lost code can't be replaced.

Give each judge their own slip in person:

> **Judges sign in at aga.mit.edu/#/hackathon/vote**
> Choose **I'm a judge: sign in**.
> User ID: **name-1234**
> Temporary password: **ABCDE-FGHJK**
> You will choose your own password the first time. Do this before the pitches start.

Judges can sign in and change their password before voting opens. Each judge is signed in on one device at a time. Hand out audience slips without writing down who got which one, so votes stay private. Keep any spare slips locked away, because anyone with a code can vote.

The voting, admin and results screens are in French and English, with a **Français / English** button at the top. They start in the browser's language. In French, the judges' button is **Je suis juge : me connecter**. Team names and descriptions appear exactly as the admin typed them.

Also print paper score sheets as a backup.

## On the day

**Open voting only when you know which teams are presenting.** Delete any team that has dropped out first.

The admin does all of this with the buttons at **aga.mit.edu/#/hackathon/admin**. If that page isn't working, run these one at a time in the SQL Editor instead.

| Step | Run this |
| --- | --- |
| 1. Open voting | `select hackathon_open();` |
| 2. See who still has to score | `select * from hackathon_progress();` |
| 3. Close voting, once every judge has finished | `select hackathon_close();` |
| 4. Publish the results | `select hackathon_publish();` |

**Before you publish, have someone who is not a judge read the record of admin actions** with `select * from hackathon_admin_log order by id;`. Look for `reset_judge` lines that nobody asked for, because an admin could use a new password to sign in as that judge.

**Publishing is final.** The results appear on the website straight away, and you can't reopen voting or change them afterwards.

If two teams tie, they share a rank. Agree beforehand how you will break a tie for first place.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| You closed voting too early | `select hackathon_open();` All saved votes are kept. |
| A judge forgot their password | The admin presses **New password** beside their name. Or run `select * from hackathon_set_judge_login('Judge name');` This gives them a new temporary password. Their user ID and scores are kept. **Check the spelling: a new name creates a new judge.** |
| A judge is locked out after five wrong passwords | Wait two minutes, or give them a new temporary password as above. |
| A judge sees "You are no longer signed in here" | They signed in on another device, or their password was reset. They sign out and sign in again. Saved scores are kept. |
| You want to know which judges haven't changed their password | `select judge_name from hackathon_logins join hackathon_voters on id = voter_id where active and must_change;` |
| A judge can't finish | `select hackathon_cancel_judge('Judge name');` None of their scores will count, and this can't be undone. At least two judges must remain, so if you only have two, find another judge first. |
| An audience member lost their code | It can't be replaced, because the old code might still be used for a second vote. |
| You need to block an audience code you can read | `select hackathon_cancel_audience_code('ABCDE-FGHJK');` |
| "Code not recognised" | Check for mix-ups such as 8 and B, or 5 and S. Codes never contain 0, 1, I, L or O. Capitals, spaces and hyphens don't matter. |
| Publishing is refused because a judge hasn't finished | The message names the judge and the teams. Reopen voting so they can score them, then close and publish again. |
| Publishing is refused because there are fewer than two judges | Create a login for another judge, reopen voting, have them score every team, then close and publish again. |
| A team drops out after voting opened | It can't be removed. Every judge has to give it a score, for example 1 for everything, before you can publish. It will show in the ranking. |
| The website or internet is down | Use the paper score sheets. |

### Working out scores on paper

Each judge gives every team a whole number from 1 to 10 for each criterion. For each judge and team:

**Technical execution × 3 + Africa Fit × 3 + Feasibility × 2.5 + Clarity of demo × 1.5 = score out of 100**

For example, 8, 9, 6 and 10 give 24 + 27 + 15 + 15 = **81**. A team's final score is the average of its judges' scores.

## After the event

1. Tell a site maintainer that the results are published. They save a copy in the website, so the results stay up after the Supabase project pauses.
2. Once that copy is live, export the tables if you want a backup, then delete the voting records with the reset command from **Rehearse**.
