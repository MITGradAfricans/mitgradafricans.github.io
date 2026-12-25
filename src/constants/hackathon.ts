import carmelPhoto from "../assets/images/hackathon/carmel.jpg";
import dallyPhoto from "../assets/images/hackathon/dally.jpg";
import horiPhoto from "../assets/images/hackathon/hori.jpg";
import josuePhoto from "../assets/images/hackathon/josue.jpg";
import { CriterionKey } from "../services/hackathonVoting";

export type HackathonTrainer = {
  name: string;
  brand?: string;
  expertise: string;
  /** Add a photo only after the trainer has agreed to its publication. */
  photo?: string;
};

export type HackathonSession = {
  time: string;
  topic: string;
  trainers: string;
  icon: string;
  /** The session's Teams event. The link disappears after `endsAt`. */
  online?: { url: string; endsAt: string };
};

export type OnlineSession = {
  title: string;
  titleFr: string;
  when: string;
  /** The session disappears from the page after this time. */
  endsAt: string;
  url: string;
};

export type JudgingCriterion = {
  key: CriterionKey;
  name: string;
  weight: number;
  question: string;
};

/** Sessions on Teams that are not part of the training, in time order. */
export const onlineSessions: OnlineSession[] = [
  {
    title: "Questions, recap and moving into teams",
    titleFr: "Questions, synthèse et transition vers le travail en équipes",
    when: "Saturday, December 26, 12:30 PM – 1:00 PM",
    endsAt: "2026-12-26T13:00:00+02:00",
    url: "https://events.teams.microsoft.com/event/61bfbb8b-5229-4bb1-aa1c-47bda1853aec@64afd9ba-0ecf-4acf-bc36-935f6235ba8b?source=copyLinkLegacyShareLinkDialog",
  },
  {
    title: "Pitches, jury, prizes and closing",
    titleFr: "Pitchs, jury, délibération, prix et clôture",
    when: "Sunday, December 27, 3:30 PM – 6:00 PM",
    endsAt: "2026-12-27T18:00:00+02:00",
    url: "https://events.teams.microsoft.com/event/0198898a-d832-446f-81ac-e13d16ef40fd@64afd9ba-0ecf-4acf-bc36-935f6235ba8b",
  },
];

export const hackathon = {
  name: "Agritech & AI Hackathon",
  tagline:
    "Agriculture, Artificial Intelligence, and Innovation: two days to build the future of Burundi's agricultural enterprises.",
  slogan: "Innovate Today, Feed Tomorrow.",
  dates: "December 26 – 27, 2026",
  city: "Bujumbura",
  hours: ["Dec 26: 08:00 AM – 5:00 PM", "Dec 27: 08:00 AM – 6:00 PM"],
  timeZoneLabel: "Bujumbura time (UTC+2)",
  trainingHours: "09:00 AM – 1:00 PM",
  venue: "Ngagara 4, Africa Boulevard No. 2, Bujumbura",
  spots: 30,
  partners: ["Wonder Burundi Initiatives", "MIT AGA"],
  /** 6:00 PM in Bujumbura on the last day, when the closing session ends. */
  endsAt: "2026-12-27T18:00:00+02:00",
};

export const hackathonTrainers: HackathonTrainer[] = [
  {
    name: "Dally",
    expertise: "Trainer in Electronics, IoT, and Arduino",
    photo: dallyPhoto,
  },
  {
    name: "Josué Jitimay",
    expertise: "Software Engineer, specialist in IoT and connected systems",
    photo: josuePhoto,
  },
  {
    name: "Hori",
    expertise: "Trainer in Agriculture, mentors agricultural entrepreneurs",
    photo: horiPhoto,
  },
  {
    name: "Carmel",
    brand: "Artcal'O",
    expertise: "Software Developer & Entrepreneur, Co-founder of K SQUAD",
    photo: carmelPhoto,
  },
];

export const hackathonSessions: HackathonSession[] = [
  {
    time: "09:00 AM – 10:00 AM",
    topic: "AI",
    trainers: "Carmel",
    icon: "fa-microchip",
    online: {
      url: "https://events.teams.microsoft.com/event/19d76bcd-1138-44d7-9419-456052066beb@64afd9ba-0ecf-4acf-bc36-935f6235ba8b",
      endsAt: "2026-12-26T10:00:00+02:00",
    },
  },
  {
    time: "10:00 AM – 11:00 AM",
    topic: "IoT",
    trainers: "Josué & Dally",
    icon: "fa-wifi",
    online: {
      url: "https://events.teams.microsoft.com/event/696e395a-573d-4c10-a533-7a0d063f2881@64afd9ba-0ecf-4acf-bc36-935f6235ba8b?source=copyLinkLegacyShareLinkDialog",
      endsAt: "2026-12-26T11:00:00+02:00",
    },
  },
  {
    time: "11:00 AM – 12:00 PM",
    topic: "Entrepreneurship",
    trainers: "Carmel",
    icon: "fa-chart-line",
    online: {
      url: "https://events.teams.microsoft.com/event/3fc11964-7610-4ed4-a764-8b9fb765ac1a@64afd9ba-0ecf-4acf-bc36-935f6235ba8b",
      endsAt: "2026-12-26T12:00:00+02:00",
    },
  },
  {
    time: "12:00 PM – 12:30 PM",
    topic: "Agriculture",
    trainers: "Hori",
    icon: "fa-seedling",
    online: {
      url: "https://events.teams.microsoft.com/event/f3d29300-baf8-48a2-af42-cfe049e99a94@64afd9ba-0ecf-4acf-bc36-935f6235ba8b",
      endsAt: "2026-12-26T12:30:00+02:00",
    },
  },
];

// The weights must match hackathon_publish() in supabase/hackathon.sql.
export const judgingCriteria: JudgingCriterion[] = [
  {
    key: "technical_execution",
    name: "Technical execution",
    weight: 30,
    question:
      "Does the prototype work? Is the AI doing something meaningful, not just decorative?",
  },
  {
    key: "africa_fit",
    name: "Africa Fit",
    weight: 30,
    question:
      "Is this tool built for the people and context it claims to serve? Would it actually be useful to them?",
  },
  {
    key: "feasibility",
    name: "Feasibility",
    weight: 25,
    question:
      "Is the scope realistic? Could a small team continue building this after the hackathon?",
  },
  {
    key: "clarity_of_demo",
    name: "Clarity of demo",
    weight: 15,
    question:
      "Can a non-technical judge understand what the tool does and why it matters in under two minutes?",
  },
];

export function hasEnded(endsAt: string, now = new Date()): boolean {
  return now.getTime() >= new Date(endsAt).getTime();
}
