# Proposal

## Why

AGA is partnering with Wonder Burundi Initiatives on the Agritech & AI Hackathon in Bujumbura on December 26–27, 2026, and the website has nothing about it. Attendees need one place to find the details, and organisers need a fair way to score projects against the published judging criteria.

## What Changes

- Add a hackathon page with the event details from the flyer: dates, venue, hours, trainers, training program, partners, registration and the 30-spot limit.
- Show the Wonder Burundi Initiatives logo, and a photo of each trainer who has agreed to one.
- Show the four judging criteria and their weights, so teams know how they will be scored.
- Link to the page from the Events page.
- Add a voting page, opened with a personal voting code:
  - **Judges** score every team on the four criteria. These scores decide the winner.
  - **Audience members** pick one favourite team. This decides a separate People's Choice award.
- Keep all scores and votes private until organisers publish the results, then show them on the hackathon page.
- Add an admin page, so an admin can run the vote from the website. Kaneza Marie Stessy is the admin. As an exception for this event, Jonas is the second admin, with the same rights, and stays a judge.
- Add a hosted database to store teams, codes, scores and votes. This is the site's first backend service.

The event page and the voting page ship in separate pull requests, so the event page can go live without waiting for voting.

## Capabilities

### New Capabilities

- `hackathon-page`: public information about the hackathon, including the judging criteria and how to register
- `hackathon-voting`: who can vote, how judges and the audience vote, how totals are calculated, and when results become public

### Modified Capabilities

None.

## Impact

- **Site code:** two new pages and routes, a link on the Events page, new styles and images. No new npm packages.
- **New service:** a Supabase project on the free plan, owned by an AGA account.
- **Deploy:** the GitHub Actions build needs two new values, the database address and its public key.
- **People:** organisers must supply a working registration link, the trainers' photos and their consent, the judges, and the list of teams. **The registration link and QR code printed on the flyer returned "not found" on December 23, 2026.**
- **Time:** the event starts three days after this proposal. If voting is not ready and rehearsed by the evening of December 26, organisers use the fallback in the design.
