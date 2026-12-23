---
name: sdlc
description: How to take a change to the AGA website from idea to live site - plan, branch, build, check, review, release, roll back. Use when starting, implementing, reviewing, merging or releasing any change in this repo, fixing a bug on the live site, updating content such as team members or events, or when asked about the development process or "SDLC".
---

# Shipping a change to the AGA website

Every push to `master` deploys straight to https://aga.mit.edu. There is no staging site, no automated test suite and no branch protection. The only automatic gate is the GitGuardian scan for leaked secrets, so the checks below are what stops every other kind of mistake.

## The one fixed rule

Every change reaches `master` through a new branch and a new pull request. That includes one-line fixes, reverts, and anything whose only purpose is to trigger a deploy. Start each change on a fresh branch; don't reuse one that has already been merged.

## Bypassing steps

Maintainers can skip the proposal, the checks and the review. A maintainer is anyone with write access to this repo. No one else's permission is needed, and you can merge your own PR. The new branch, the new PR and the GitGuardian scan always stay.

To bypass, say which steps you are skipping, for example "bypass review and merge" or "bypass everything". "Everything" means the proposal, the checks and the review. Then:

- Leave a one-line note in the PR description: `Bypassed: review (urgent typo fix)`.
- Look at the live site afterwards. With fewer checks before release, this one matters more.

For coding agents: bypass only when a maintainer asks for it in this conversation, and only the steps they named. Don't suggest it to save time, and don't treat an earlier bypass as permission for the next change. Once asked, state in one line what is being skipped and go ahead.

A bypass skips process, not the **Secrets** and **People** rules in step 3. A leaked key or a photo published without consent can't be undone by a revert.

## 1. Size the change

| Size | Examples | Plan |
| --- | --- | --- |
| Small | Copy, a team member, an image, a CSS fix, a bug with an obvious cause | None. Go to step 2. |
| Larger | New page or section, new data source, new dependency, changed behavior across pages | Write an OpenSpec proposal and agree it with a maintainer before coding. |

For larger changes, use the `openspec-propose` skill, or `openspec new change <name>` if the skills are not installed (the CLI comes from `npm install -g @fission-ai/openspec`; the plain `openspec` package is something else). That command only creates the folder: `openspec status --change <name>` shows which documents to write next. Run `openspec validate <name>` before asking for agreement. The proposal lives in `openspec/changes/<name>/` and goes in the same PR as the code.

If you can't tell which size it is, ask what "done" looks like. If the answer takes more than a sentence or two, it is larger.

## 2. Branch

```bash
git switch master
git pull --ff-only
git switch -c <type>/<short-name>   # feat/, fix/, content/, chore/
```

Never commit or push directly to `master`, even with a bypass. Leave unrelated changes already in the working tree out of your commits.

## 3. Build

Use Node 20.19 or later in the 20.x line, to match the deploy. (The OpenSpec CLI needs Node 22.20 or later; the site does not need OpenSpec to build.)

```bash
npm ci
npm run dev
```

Where things go:

- **Pages:** `src/pages/`, with the route added in `src/App.tsx` and the link in `src/components/Navbar.tsx`. Start from an existing page such as `Faq.tsx`: each page renders its own `HeroSection`, which contains the navbar, and its own `Footer`.
- **Components:** `src/components/`
- **Team roster:** `src/constants/teamMembers.ts`, photos in `src/assets/images/team/`
- **Styles:** the matching file in `styles/`. A new file must also be imported in `styles.css`, above `responsive.css`, which stays last so its rules win.
- **Events:** these come from the Google Calendar through `src/services/googleCalendar.ts`. To change an event, edit the calendar, not the code.

Rules that prevent real problems:

- **Secrets:** anything named `VITE_*` is compiled into the public site. Never put a private key in one. Keep local values in `.env.local`, which git ignores.
- **Images:** resize and compress before committing. Aim for under 300 KB; several existing images are 3 to 9 MB and slow the site down.
- **People:** get a person's agreement before publishing their photo, email or profile link.
- **Dependencies:** add one only when the change needs it, and commit `package-lock.json` with it. The deploy runs `npm ci`, which fails if the two disagree.

## 4. Check

Both must pass:

```bash
npm run typecheck
npm run build
```

`npm run build` does not check types, and the deploy does not run `typecheck`, so a type error can reach the live site unless you run it here.

Then run `npm run preview` and look at the result:

- [ ] Every page you touched, at phone width (about 375px) and desktop width, plus about 800px if you changed the navbar
- [ ] Navigation to and from those pages, and a reload on each one
- [ ] No new errors in the browser console
- [ ] Images have useful `alt` text, and links and buttons work with the keyboard
- [ ] If you touched events: the page with a valid API key, and the fallback message without one. The key is built in, so change `.env.local` and rebuild between the two.

Known gaps, so you don't chase them or report them as caused by your change:

- `npm run lint` fails before checking anything, because ESLint 9 does not read `.eslintrc.cjs`. Don't claim lint passed. Remove this note once it is fixed.
- The existing code is not formatted with Prettier. Don't reformat whole files in an unrelated PR.

If you changed dependencies, also run `npm audit --omit=dev` and compare it with `master`. Don't add new high-severity issues.

## 5. Open a pull request

Commit in small steps, with a message that says what changed and why. Then:

```bash
git push -u origin HEAD
gh pr create --base master --title "<title>" --body "<description>"
```

In the description, include:

- what changes for a visitor to the site, and why
- before and after screenshots for anything visible
- which checks you ran and their results, including anything you skipped

## 6. Review

Ask someone other than the author to review. The reviewer checks that:

- the change does what the description says, and nothing unrelated
- names, roles, dates and links are correct
- no secret, private information or oversized image is included
- for larger changes, the code matches the agreed proposal

GitHub does not enforce review here, so waiting for it is a team habit that a maintainer can bypass. A coding agent must not merge unless a maintainer asks it to.

### GitGuardian scan

GitGuardian scans every commit in the PR for leaked secrets, and scans again before each deploy. The deploy does not run if the scan fails. Don't merge until **GitGuardian scan** is green, and don't remove or weaken the scan to get a change through.

If it finds something:

- **A real secret:** revoke or replace it first, because this repo is public and the secret is already exposed. Deleting it in a later commit is not enough, since every commit is scanned. Move the clean changes to a new branch and open a new PR.
- **A false alarm:** run `ggshield secret ignore <secret-sha> --name "<why it is safe>"` with the SHA from the scan log, and commit the resulting `.gitguardian.yaml`. The reviewer must agree that it is safe.
- **An error about the API key:** the `GITGUARDIAN_API_KEY` Actions secret is missing or expired. A maintainer adds a new GitGuardian token with the `scan` scope.

## 7. Release

Merging to `master` is the release. Merge when someone can watch the result:

```bash
gh pr merge <number> --merge
gh pr view <number> --json mergeCommit --jq .mergeCommit.oid
gh run list --workflow deploy_to_pages.yml --commit <that-sha>   # empty? wait a few seconds and retry
gh run watch <run-id> --exit-status
```

GitHub then publishes the build in a second run, `pages-build-deployment`, which takes about another minute. It only appears if the built site changed. When it finishes, open https://aga.mit.edu, hard refresh, and check the pages you changed. The change is not done until you have seen it live.

Don't use `npm run deploy`. It publishes whatever is on your machine, and it removes the `CNAME` file that keeps the site on aga.mit.edu.

For larger changes, archive the proposal afterwards with the `openspec-archive-change` skill or `openspec archive <name>`, in a follow-up PR.

## 8. If the live site breaks

Restore first, investigate second:

```bash
gh pr revert <number>          # opens a PR that undoes the whole bad PR
```

If that fails, make a `fix/revert-<short-name>` branch from the latest `master`, revert every commit from the bad change, run `npm run build`, and open a PR as in step 5:

```bash
git revert --no-edit -m 1 <merge-commit>              # merge commit
git revert --no-edit <last-good-commit>..<last-bad>   # one or more ordinary commits
```

Merge the revert as soon as a maintainer agrees, then confirm the site is back. Fix the original problem in a new PR.

If the deploy itself failed, the previous version stays live. Read the error with `gh run view <run-id> --log-failed`.

If only events are missing, check the `VITE_GOOGLE_API_KEY` Actions secret and the key's allowed origins before reverting code. After changing the secret, rebuild the site with `gh run rerun <run-id>` on the latest deploy. GitHub only allows that for 30 days after the original run; after that, merge any small PR to trigger a new deploy.
