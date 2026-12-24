# Spec Delta

## Purpose

Gives attendees, teams and partners one public place to find the hackathon's schedule, trainers, venue, registration and judging criteria.

## ADDED Requirements

### Requirement: Event details
The hackathon page SHALL show the event name, the dates December 26–27, 2026, the daily hours 08:00 AM – 5:00 PM Bujumbura time, the venue "Ngagara 4, Africa Boulevard No. 2, Bujumbura", the limit of 30 spots, and both partners: Wonder Burundi Initiatives and MIT AGA.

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
The page SHALL list the training sessions in order, each with its time, topic and trainers: AI 09:00–10:00 AM with Carmel, IoT 10:00–11:00 AM with Josué and Dally, Entrepreneurship 11:00 AM – 12:00 PM with Carmel, and Agriculture 12:00–1:00 PM with Hori.

#### Scenario: Visitor checks the program
- **WHEN** a visitor views the training program
- **THEN** they see the four sessions in time order, each with its topic and trainers

### Requirement: Online session
The page SHALL link to the Teams event for the online session on December 26, 2026, 12:30–1:00 PM Bujumbura time. It SHALL describe the event as one online session.

#### Scenario: Visitor joins the online session
- **WHEN** a visitor views the training program before the session ends
- **THEN** they see the session's title, date and time, and a link that opens the Teams event in a new tab

#### Scenario: Session is over
- **WHEN** a visitor opens the page after 1:00 PM Bujumbura time on December 26, 2026
- **THEN** the online session is no longer shown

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
Until registration closes, the page SHALL offer the registration link chosen by the organisers, and SHALL say what the link opens. The page MUST NOT show a link that is known not to work.

#### Scenario: Registration is available
- **WHEN** a visitor selects the registration link before registration closes
- **THEN** the organisers' Teams event opens in a new tab

#### Scenario: Visitor reads what the link opens
- **WHEN** a visitor sees the registration link
- **THEN** the text beside it says that it opens the Teams page for the online session on December 26, 12:30–1:00 PM Bujumbura time

#### Scenario: The online session is over but the event is not
- **WHEN** a visitor opens the page after 1:00 PM on December 26 and before 5:00 PM on December 27, Bujumbura time
- **THEN** the page says online registration has closed and shows no link

#### Scenario: No working form
- **WHEN** organisers have not supplied a working registration link
- **THEN** the page says registration details are coming soon and shows no link

#### Scenario: Event is over
- **WHEN** a visitor opens the page after 5:00 PM Bujumbura time on December 27, 2026
- **THEN** the page no longer invites them to register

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
