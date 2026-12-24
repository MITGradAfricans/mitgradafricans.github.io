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
};

export type JudgingCriterion = {
  key: CriterionKey;
  name: string;
  weight: number;
  question: string;
};

export type RegistrationState =
  | "open"
  | "comingSoon"
  | "registrationClosed"
  | "eventEnded";

/** One online session on Teams. Organisers also use it for hackathon registration. */
export const onlineSession = {
  title: "Questions, recap and moving into teams",
  titleFr: "Questions, synthèse et transition vers le travail en équipes",
  when: "Saturday, December 26, 12:30 PM – 1:00 PM",
  /** The block disappears from the page after this time. */
  endsAt: "2026-12-26T13:00:00+02:00",
  url: "https://events.teams.microsoft.com/event/61bfbb8b-5229-4bb1-aa1c-47bda1853aec@64afd9ba-0ecf-4acf-bc36-935f6235ba8b?source=copyLinkLegacyShareLinkDialog",
};

export const hackathon = {
  name: "Agritech & AI Hackathon",
  tagline:
    "Agriculture, Artificial Intelligence, and Innovation: two days to build the future of Burundi's agricultural enterprises.",
  slogan: "Innovate Today, Feed Tomorrow.",
  dates: "December 26 – 27, 2026",
  city: "Bujumbura",
  hours: "08:00 AM – 5:00 PM",
  timeZoneLabel: "Bujumbura time (UTC+2)",
  trainingHours: "09:00 AM – 1:00 PM",
  venue: "Ngagara 4, Africa Boulevard No. 2, Bujumbura",
  spots: 30,
  partners: ["Wonder Burundi Initiatives", "MIT AGA"],
  /** 5:00 PM in Bujumbura on the last day. */
  endsAt: "2026-12-27T17:00:00+02:00",
  /**
   * The main registration link. Leave empty to show "coming soon". Organisers
   * chose the Teams event for the online session, which stops being useful when
   * that session ends. For a different link, update `registrationClosesAt` too.
   * Open the link in a private window before adding it: the one printed on the
   * first flyer (forms.gle/Uwp7DUUnRWaQ7JKf9) does not work.
   */
  registrationUrl: onlineSession.url,
  registrationNote:
    "Opens the Teams page for our online session on Saturday, December 26, 12:30 PM – 1:00 PM, Bujumbura time.",
  registrationClosesAt: onlineSession.endsAt,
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
  },
  {
    time: "10:00 AM – 11:00 AM",
    topic: "IoT",
    trainers: "Josué & Dally",
    icon: "fa-wifi",
  },
  {
    time: "11:00 AM – 12:00 PM",
    topic: "Entrepreneurship",
    trainers: "Carmel",
    icon: "fa-chart-line",
  },
  {
    time: "12:00 PM – 1:00 PM",
    topic: "Agriculture",
    trainers: "Hori",
    icon: "fa-seedling",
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

export function getRegistrationState(now = new Date()): RegistrationState {
  if (now.getTime() >= new Date(hackathon.endsAt).getTime()) {
    return "eventEnded";
  }
  if (!hackathon.registrationUrl) {
    return "comingSoon";
  }
  return now.getTime() < new Date(hackathon.registrationClosesAt).getTime()
    ? "open"
    : "registrationClosed";
}
