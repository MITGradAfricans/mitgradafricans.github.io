# Spec Delta

## Purpose

Gives attendees, teams and partners one public place to find the hackathon's schedule, trainers, venue, registration and judging criteria.

## ADDED Requirements

### Requirement: Event details
The hackathon page SHALL show the event name, the dates December 26–27, 2026, the hours in Bujumbura time (08:00 AM – 5:00 PM on December 26 and 08:00 AM – 6:00 PM on December 27), the venue "Ngagara 4, Africa Boulevard No. 2, Bujumbura", the limit of 30 spots, and both partners: Wonder Burundi Initiatives and MIT AGA.

#### Scenario: Visitor opens the page
- **WHEN** a visitor opens the hackathon page
- **THEN** they see the event name, dates, hours, venue, number of spots and both partners without signing in

#### Scenario: Visitor is in another time zone
- **WHEN** a visitor outside Burundi views the event hours or training program
- **THEN** the times are shown as Bujumbura time and labelled that way

### Requirement: Partner logo
The page SHALL show the Wonder Burundi Initiatives logo with the partnership line, unchanged in color and proportions. The partnership line SHALL stay readable as text.

#### Scenario: Visitor sees the partners
- **WHEN** a visitor opens the hackathon page
- **THEN** they see the logo next to the text "Wonder Burundi Initiatives in partnership with MIT AGA"

#### Scenario: Visitor is on a phone
- **WHEN** a visitor opens the page on a screen 320 pixels wide
- **THEN** the whole logo is visible and the page does not scroll sideways

### Requirement: Trainers
The page SHALL list each trainer with their name and area of expertise. It SHALL show a trainer's photo only when that trainer has agreed to its publication.

#### Scenario: Visitor views the trainers
- **WHEN** a visitor views the trainers
- **THEN** they see these four, with this expertise:
  - Dally: Trainer in Electronics, IoT, and Arduino
  - Josué Jitimay: Software Engineer, specialist in IoT and connected systems
  - Hori: Trainer in Agriculture, mentors agricultural entrepreneurs
  - Carmel (Artcal'O): Software Developer & Entrepreneur, Co-founder of K SQUAD

#### Scenario: Trainer has agreed to a photo
- **WHEN** a trainer's photo is approved for publication
- **THEN** the page shows the photo, with the trainer's whole face visible and text describing it for screen readers

#### Scenario: Trainer has not agreed to a photo
- **WHEN** a trainer has no approved photo
- **THEN** the page shows their name and expertise with a neutral placeholder

### Requirement: Training program
The page SHALL list the training sessions in order, each with its time, topic and trainers: AI 11:00 AM – 12:00 PM with Carmel, IoT 12:00–1:00 PM with Josué and Dally, Entrepreneurship 1:00–2:00 PM with Carmel, and Agriculture 2:00–2:30 PM with Hori. It SHALL say that the program runs 2 hours late and that these are the new times, until the last training session ends.

#### Scenario: Visitor checks the program
- **WHEN** a visitor views the training program
- **THEN** they see the four sessions in time order, each with its topic and trainers
- **AND** no session overlaps another or the 2:30 PM online session

### Requirement: Training sessions on Teams
A training session that has a Teams event SHALL show a link to it beside that session, until the session ends. On December 26, 2026 these are AI (11:00 AM–12:00 PM), IoT (12:00–1:00 PM), Entrepreneurship (1:00–2:00 PM) and Agriculture (2:00–2:30 PM), Bujumbura time.

#### Scenario: Visitor joins a training session
- **WHEN** a visitor selects the Teams link of a training session
- **THEN** that session's own Teams event opens in a new tab

#### Scenario: One session is over
- **WHEN** a visitor opens the page after the AI session ends and before the IoT session ends
- **THEN** the AI link is gone and the IoT link is still shown

#### Scenario: Session without a Teams event
- **WHEN** a training session has no Teams event
- **THEN** the session is listed without a link

### Requirement: Online sessions
The page SHALL list these two online sessions in time order, each with its title, its own date and time in Bujumbura time, and a link to its own Teams event, until that session ends:

- Questions, recap and moving into teams: Saturday, December 26, 2026, 2:30–3:00 PM
- Pitches, jury, prizes and closing: Sunday, December 27, 2026, 3:30–6:00 PM

#### Scenario: Visitor joins an online session
- **WHEN** a visitor selects the link of an online session before it ends
- **THEN** that session's own Teams event opens in a new tab

#### Scenario: Questions session is over
- **WHEN** a visitor opens the page after 3:00 PM Bujumbura time on December 26, 2026 and before the closing session ends
- **THEN** the questions session is no longer shown and the closing session still is
- **AND** nothing on the page gives December 26 as the date of the closing session's link

#### Scenario: Closing session is over
- **WHEN** a visitor opens the page after 6:00 PM Bujumbura time on December 27, 2026
- **THEN** no online session is shown

### Requirement: Judging criteria
The page SHALL show the four judging criteria with their weights and guiding questions: Technical execution 30%, Africa Fit 30%, Feasibility 25% and Clarity of demo 15%.

#### Scenario: Team checks how it will be scored
- **WHEN** a visitor views the judging criteria
- **THEN** they see all four criteria, with weights that add up to 100% and these guiding questions:
  - Technical execution (30%): Does the prototype work? Is the AI doing something meaningful, not just decorative?
  - Africa Fit (30%): Is this tool built for the people and context it claims to serve? Would it actually be useful to them?
  - Feasibility (25%): Is the scope realistic? Could a small team continue building this after the hackathon?
  - Clarity of demo (15%): Can a non-technical judge understand what the tool does and why it matters in under two minutes?

### Requirement: Registration
All 30 spots are filled. The page SHALL say that registration is closed and MUST NOT offer a way to register.

#### Scenario: Visitor looks for registration
- **WHEN** a visitor opens the page before the event ends
- **THEN** it says registration is closed and all 30 spots are filled, with no registration link

#### Scenario: Closing session is under way
- **WHEN** a visitor opens the page at 5:30 PM Bujumbura time on December 27, 2026
- **THEN** the page does not say the event has ended

#### Scenario: Event is over
- **WHEN** a visitor opens the page after 6:00 PM Bujumbura time on December 27, 2026
- **THEN** the page says the event has ended

### Requirement: Finding the page
The Events page SHALL link to the hackathon page, and the hackathon page SHALL have an address that can be shared directly.

#### Scenario: Visitor starts from the Events page
- **WHEN** a visitor selects the hackathon on the Events page
- **THEN** the hackathon page opens

#### Scenario: Visitor opens a shared address
- **WHEN** a visitor opens or reloads the page's address
- **THEN** the hackathon page appears, not the home page

### Requirement: Works on phones
The hackathon page and the voting page SHALL be fully usable on a screen 375 pixels wide, with the keyboard alone, and with a screen reader.

#### Scenario: Attendee uses a phone
- **WHEN** an attendee opens either page on a screen 375 pixels wide
- **THEN** all content and controls are readable and usable without scrolling sideways
