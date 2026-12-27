# Spec Delta

## Purpose

Lets judges score hackathon teams and the audience choose a favourite, keeps every vote private until organisers publish, and produces a fair, repeatable result.

## ADDED Requirements

### Requirement: Judge sign-in
A judge SHALL sign in with a user ID and password. Organisers SHALL give each judge a temporary password, and the judge MUST replace it before they can see a ballot or save a score. This MUST be enforced where votes are stored, not only on the page. Passwords MUST NOT be stored in readable form.

#### Scenario: First sign-in
- **WHEN** a judge signs in with their temporary password
- **THEN** they are asked to choose a new password, and see no ballot until they have done so

#### Scenario: New password is not acceptable
- **WHEN** a judge chooses a password that is shorter than 8 characters, longer than 72 bytes, or the same as the temporary password or their user ID
- **THEN** the system refuses it and says why

#### Scenario: Later sign-in
- **WHEN** a judge signs in with the password they chose
- **THEN** they see their ballot with all saved scores, or are told that voting has not opened yet

#### Scenario: Wrong user ID or password
- **WHEN** someone enters an unknown user ID or a wrong password
- **THEN** they see the same message in both cases, and no ballot
- **AND** after five wrong passwords in a row, that user ID is locked for two minutes

#### Scenario: Judge signs in on a second device
- **WHEN** a signed-in judge signs in somewhere else
- **THEN** the first device can no longer save scores, and says so

#### Scenario: Judge forgets their password
- **WHEN** organisers give a judge a new temporary password
- **THEN** the old password and any open session stop working, and the saved scores are kept

### Requirement: Admin page
An admin SHALL be able to run the vote from the website after signing in with a user ID and a password they chose themselves. The admin SHALL be able to add and remove teams before voting opens, see which judges have finished, open, close and publish the vote, and give a judge a new temporary password. An admin login MUST NOT be able to score or vote, a judge login MUST NOT be able to run the vote, and the page MUST NOT show any score. These limits MUST be enforced where votes are stored. More than one person MAY be an admin.

#### Scenario: Admin runs the vote
- **WHEN** a signed-in admin opens, closes or publishes the vote
- **THEN** the page asks for confirmation, does it, and shows the new state

#### Scenario: Action is not possible
- **WHEN** an admin tries something the voting rules refuse, such as publishing before every judge has finished
- **THEN** nothing changes, and the reason is shown beside the button they pressed

#### Scenario: Someone else tries
- **WHEN** a judge, an audience member or a visitor requests an admin action, from the page or directly from the voting service
- **THEN** the system refuses it and changes nothing

#### Scenario: Admin helps a judge who forgot their password
- **WHEN** an admin gives a judge a new temporary password
- **THEN** it is shown once, the judge's old password and session stop working, and their scores are kept

#### Scenario: Organisers check what the admin did
- **WHEN** organisers read the record in the database
- **THEN** they see every completed admin action with its time and the admin's name

### Requirement: Judge who is also an admin
An admin SHALL NOT also be a judge, with one exception agreed by the organisers for this event: Jonas is a judge and the second admin, with the same admin rights as the first. Jonas SHALL have a separate login for each role, and the record of admin actions SHALL show which ones were done with Jonas's admin login.

#### Scenario: Jonas uses both roles
- **WHEN** Jonas is signed in as a judge and signs in to the admin page with the admin login
- **THEN** both sessions keep working, and neither login gains the rights of the other

#### Scenario: Two admins at the same time
- **WHEN** Jonas and Kaneza Marie Stessy are both signed in to the admin page
- **THEN** both can run the vote, and each sees the other's changes after pressing Refresh

#### Scenario: Organisers check for a conflict of interest
- **WHEN** organisers read the record of admin actions before publishing
- **THEN** each action done with Jonas's admin login is listed under "Admin Jonas" with its time, including any new password given to another judge

#### Scenario: Organisers end the exception
- **WHEN** organisers cancel Jonas's admin login
- **THEN** it stops working at once, and Jonas's judge login and scores are kept

### Requirement: Voting codes
The system SHALL require a personal voting code for each audience vote. Each code SHALL belong to one audience member and be impractical to guess. Organisers SHALL be able to cancel a code or a judge.

#### Scenario: Valid code
- **WHEN** a voter enters a valid code while voting is open
- **THEN** they see the ballot for choosing a favourite team

#### Scenario: Unknown or cancelled code
- **WHEN** someone enters a code that does not exist or was cancelled
- **THEN** they see the same "code not recognised" message in both cases, and no ballot

#### Scenario: Code typed differently
- **WHEN** a voter types a valid code in lower case, or with spaces or hyphens
- **THEN** the system accepts it

#### Scenario: Votes from a cancelled code or judge
- **WHEN** organisers cancel a code or a judge before publication
- **THEN** the scores or votes already saved by them are left out of the results

#### Scenario: Audience code used to score
- **WHEN** a request tries to submit judge scores with an audience code
- **THEN** the system rejects it and stores nothing

### Requirement: Finding the voting page
The hackathon page SHALL link to the voting page, and the voting page SHALL have an address that can be printed with each code.

#### Scenario: Voter has a paper code
- **WHEN** a voter opens the printed address or follows the link on the hackathon page
- **THEN** they reach the place to enter an audience code, with a way to the judge sign-in

### Requirement: French and English
The voting, sign-in, admin and results screens SHALL be available in French and English, with a visible way to switch. Switching MUST NOT lose anything the person has entered or sign them out.

#### Scenario: First visit
- **WHEN** someone whose browser is set to French opens the voting page
- **THEN** it appears in French, and in English for any other language

#### Scenario: Switching while voting
- **WHEN** a judge switches language with scores they have not saved yet
- **THEN** the text changes, including any message on the screen, and their scores are still there

#### Scenario: Refused admin action
- **WHEN** the voting service refuses an action while the admin page is in French
- **THEN** the reason is shown in French

### Requirement: Judge scoring
A judge SHALL score each team on all four judging criteria, using whole numbers from 1 to 10. The system SHALL accept a team's scores only when all four are present and valid.

#### Scenario: Complete scores
- **WHEN** a judge submits four valid scores for a team
- **THEN** the system stores them and confirms that they were saved

#### Scenario: Missing or invalid score
- **WHEN** a judge submits a team with a missing score or one outside 1 to 10
- **THEN** the system stores nothing for that team, and shows which score needs fixing

#### Scenario: Judge returns later
- **WHEN** a judge signs in again while voting is open
- **THEN** they see the scores they already saved and which teams still need scoring

### Requirement: Audience vote
An audience member SHALL choose exactly one team as their favourite. Audience votes SHALL count only towards the People's Choice award and MUST NOT affect the judges' ranking.

#### Scenario: Audience member votes
- **WHEN** an audience member chooses a team and submits
- **THEN** the system stores one vote for that team and confirms that it was saved

#### Scenario: Judges' ranking stays separate
- **WHEN** audience votes are added or changed
- **THEN** every team's judge score and rank stay the same

### Requirement: Changing a vote
Voters SHALL be able to change their own scores or choice until voting closes. A change SHALL replace the earlier vote, never add another.

#### Scenario: Audience member changes their mind
- **WHEN** an audience member submits a different team before voting closes
- **THEN** only the new choice counts

### Requirement: Voting window
The system SHALL accept votes only while organisers have voting open. This MUST be enforced where votes are stored, not only on the page.

#### Scenario: Before voting opens
- **WHEN** a voter enters a valid code before voting opens
- **THEN** they are told that voting has not opened yet

#### Scenario: Voting closes while a ballot is open
- **WHEN** a voter submits a ballot after organisers close voting
- **THEN** the system rejects it, stores nothing, and tells the voter that voting has closed

#### Scenario: Voting closed too early
- **WHEN** organisers reopen voting before results are published
- **THEN** voters can vote again, and everything saved earlier is kept

#### Scenario: Results already published
- **WHEN** organisers try to reopen voting after publication
- **THEN** the system refuses and the published results stay the same

### Requirement: Stable team list
The system SHALL refuse to open voting when there are no teams. Once voting has opened, it SHALL refuse to add or remove teams, but SHALL allow spelling corrections until results are published.

#### Scenario: Team added after voting opened
- **WHEN** organisers try to add or remove a team after voting has opened
- **THEN** the system refuses and all saved votes are kept

### Requirement: Unreliable connections
The voting page SHALL never tell a voter that a vote was saved unless it was stored. When saving fails, it SHALL keep what the voter entered and let them try again.

#### Scenario: Connection drops during submission
- **WHEN** a submission fails because of the connection
- **THEN** the voter sees that it was not saved, their entries are still there, and they can retry

#### Scenario: Retry after a lost confirmation
- **WHEN** a vote was stored but the confirmation was lost, and the voter submits again
- **THEN** the vote still counts only once

### Requirement: Judge score calculation
A judge's total for a team SHALL be a score out of 100: each criterion's score divided by 10, multiplied by its weight, then added together. A team's score SHALL be the average of its judges' totals. Teams SHALL be ranked from highest to lowest score.

#### Scenario: Weighted total
- **WHEN** a judge gives 8 for Technical execution, 9 for Africa Fit, 6 for Feasibility and 10 for Clarity of demo
- **THEN** that judge's total for the team is 81 out of 100

#### Scenario: Tied teams
- **WHEN** two teams have the same score before rounding
- **THEN** they share the same rank, and organisers decide how to break the tie

### Requirement: Private until published
Scores, votes, totals, voting codes, user IDs and passwords MUST NOT be available to the public before organisers publish the results. After publication, only each team's judge score and rank, and the name of the People's Choice winner or joint winners, SHALL be public. Audience vote counts MUST NOT be public.

#### Scenario: Someone looks for early results
- **WHEN** anyone without organiser access requests results before publication, from the page or directly from the voting service
- **THEN** they receive no scores, votes, totals or rankings

#### Scenario: Individual votes stay private
- **WHEN** results are published
- **THEN** no one can see how a particular judge scored or which team a particular audience member chose

### Requirement: Publishing results
Only organisers SHALL be able to publish results, and only after voting has closed. The system SHALL refuse to publish unless there are at least two active judges and each of them has scored every team.

#### Scenario: Results are published
- **WHEN** organisers publish the results
- **THEN** the hackathon page shows the judges' ranking with each team's score, and the People's Choice winner in a separate section

#### Scenario: A judge has not finished
- **WHEN** organisers try to publish while an active judge has unscored teams
- **THEN** the system refuses and says which judge and teams are missing

#### Scenario: Too few judges
- **WHEN** organisers try to publish with fewer than two active judges
- **THEN** the system refuses, because a single judge's scores would be identifiable

#### Scenario: Audience vote is tied or empty
- **WHEN** the audience vote is tied for first place
- **THEN** all tied teams are shown as joint People's Choice winners
- **AND** if no audience votes were cast, no People's Choice winner is shown

#### Scenario: Something changes after publication
- **WHEN** a code is cancelled or a vote record is changed after publication
- **THEN** the published results stay the same

#### Scenario: Results are not published yet
- **WHEN** a visitor opens the hackathon page before publication
- **THEN** the page shows no scores, rankings or winners

### Requirement: Lasting results
Published results SHALL stay visible on the hackathon page after the voting service is paused or removed.

#### Scenario: Voting service is gone
- **WHEN** a visitor opens the hackathon page after the voting service has been shut down
- **THEN** the published results still appear

### Requirement: Minimal personal data
The system SHALL NOT ask voters for their name, email or phone number. Organisers SHALL be able to see which judge a user ID belongs to, and MUST NOT publish it.

#### Scenario: Audience member votes
- **WHEN** an audience member votes
- **THEN** they are asked only for their voting code and their choice
