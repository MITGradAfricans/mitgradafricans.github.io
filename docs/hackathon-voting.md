# Running the hackathon vote

For the two organisers who run voting at the Agritech & AI Hackathon. You don't need to write code. You copy the lines below into Supabase and press **Run**.

Judges and organisers should be different people, because organisers can see and change every vote.

## Before the event

### 1. Set up the project (once)

1. Sign in to [Supabase](https://supabase.com/dashboard) with the AGA account and create a project. Keep the database password somewhere safe.
2. Open **SQL Editor**, paste in everything from [`supabase/hackathon.sql`](../supabase/hackathon.sql), and press **Run**.
3. Start a new query, paste in everything from [`supabase/hackathon_test.sql`](../supabase/hackathon_test.sql), and press **Run**. You should see **All hackathon voting tests passed**. If you see an error, stop and ask a site maintainer.
4. Send a site maintainer the **Project URL** and the **publishable key** from the project's API settings, so they can connect the website. Never send anyone the secret key or the database password.

Supabase may warn that a query is destructive before it runs these two files. That is expected on a new, empty project, so confirm and run it.

Free projects pause after about a week without use, so check that the project is running the day before the event.

### 2. Rehearse

Do this before you add the real teams or print any slips, because clearing the rehearsal deletes everything.

1. Follow steps 3 and 4 below with teams called "TEST 1", "TEST 2" and "TEST 3", two judge codes and three audience codes.
2. Go through every step in **On the day**, entering the codes on the voting page. Check one team's score by hand.
3. The made-up results now show on the public website, so clear them straight away:

```sql
select hackathon_reset('DELETE ALL HACKATHON DATA');
```

**This deletes all teams, codes, votes and results, and can't be undone.** Any slips you have printed stop working. Never run it during the real event.

### 3. Add the teams

Open **Table Editor → hackathon_teams → Insert row**. Fill in **name** and, if you like, a short **description**. Leave **id** empty.

Check the list carefully. **Once voting opens, you can fix spelling but you can't add or remove a team.**

### 4. Create the codes

Run these in the SQL Editor. **Each code is shown only once, so copy it before you run anything else.**

All the judges in one go. Replace the names, and keep the quote marks and commas. You need at least two judges, and three is safer in case one can't finish:

```sql
select name, hackathon_create_judge_code(name) as code
from unnest(array['First judge', 'Second judge', 'Third judge']) as name;
```

If a name has an apostrophe, leave it out, and spell the name the same way every time. Judges' names are never published.

Audience codes, one per person. Change 30 to the number you need, up to 100 at a time:

```sql
select * from hackathon_create_audience_codes(30);
```

### 5. Print the slips

Put one code on each slip:

> **Vote at aga.mit.edu/#/hackathon/vote**
> Your code: **ABCDE-FGHJK**
> Take a photo of this code. A lost code can't be replaced.

Leave the last sentence off the judges' slips, because their codes can be replaced. Give judges their slips in person. Hand out audience slips without writing down who got which one, so votes stay private. Keep any spare slips locked away, because anyone with a code can vote.

Also print paper score sheets as a backup.

## On the day

**Open voting only when you know which teams are presenting.** Delete any team that has dropped out first.

Run these one at a time in the SQL Editor.

| Step | Run this |
| --- | --- |
| 1. Open voting | `select hackathon_open();` |
| 2. See who still has to score | `select * from hackathon_progress();` |
| 3. Close voting, once every judge has finished | `select hackathon_close();` |
| 4. Publish the results | `select hackathon_publish();` |

**Publishing is final.** The results appear on the website straight away, and you can't reopen voting or change them afterwards.

If two teams tie, they share a rank. Agree beforehand how you will break a tie for first place.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| You closed voting too early | `select hackathon_open();` All saved votes are kept. |
| A judge lost their code | `select hackathon_replace_judge_code('Judge name');` The old code stops working and their scores are kept. |
| A judge can't finish | `select hackathon_cancel_judge('Judge name');` None of their scores will count, and this can't be undone. At least two judges must remain, so if you only have two, find another judge first. |
| An audience member lost their code | It can't be replaced, because the old code might still be used for a second vote. |
| You need to block an audience code you can read | `select hackathon_cancel_audience_code('ABCDE-FGHJK');` |
| "Code not recognised" | Check for mix-ups such as 8 and B, or 5 and S. Codes never contain 0, 1, I, L or O. Capitals, spaces and hyphens don't matter. |
| Publishing is refused because a judge hasn't finished | The message names the judge and the teams. Reopen voting so they can score them, then close and publish again. |
| Publishing is refused because there are fewer than two judges | Create a code for another judge, reopen voting, have them score every team, then close and publish again. |
| A team drops out after voting opened | It can't be removed. Every judge has to give it a score, for example 1 for everything, before you can publish. It will show in the ranking. |
| The website or internet is down | Use the paper score sheets. |

### Working out scores on paper

Each judge gives every team a whole number from 1 to 10 for each criterion. For each judge and team:

**Technical execution × 3 + Africa Fit × 3 + Feasibility × 2.5 + Clarity of demo × 1.5 = score out of 100**

For example, 8, 9, 6 and 10 give 24 + 27 + 15 + 15 = **81**. A team's final score is the average of its judges' scores.

## After the event

1. Tell a site maintainer that the results are published. They save a copy in the website, so the results stay up after the Supabase project pauses.
2. Once that copy is live, export the tables if you want a backup, then delete the voting records with the reset command from **Rehearse**.
