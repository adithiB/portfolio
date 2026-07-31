import {
  Award,
  BadgeCheck,
  Building2,
  Code2,
  Flower2,
  GraduationCap,
  type LucideIcon,
  PlaneTakeoff,
  Sparkles,
  Sprout,
  Trophy,
} from "lucide-react";

/**
 * Journey content — spec §11.3.
 *
 * The story lives here as data, not as JSX, for two reasons. First, several
 * of these facts have a shelf life (the landing date, the tense of the
 * "Present" node) and a fact with a shelf life should be editable in one
 * place, not hunted through markup. Second, Day 5's tulip-field layer needs
 * the same ordered node list the DOM is built from — reading it from here
 * beats re-deriving it from the rendered page.
 *
 * Truth-check notes on this copy (see docs/session-notes.md for the full
 * list) — recorded here because the next person to edit this file is the
 * person most likely to reintroduce them:
 *  - The birth node deliberately carries the YEAR only. Full date of birth
 *    alongside a real name and employer is an identity-verification triple;
 *    it costs the story nothing to drop the day.
 *  - No bug-rate claim ("zero bugs", "consistently low-bug") appears below.
 *    Nothing else in the portfolio — résumé bullets, case studies,
 *    lib/chat/profile.ts — makes that claim, and it is not a claim a reader
 *    can check. The verifiable part (the scope of the charts feature) is
 *    kept; the superlative is not.
 *  - "Tech Forum" is the wording given for the 2025 award. Spec §11.3 and
 *    lib/chat/profile.ts both call the same recognition "the yearly company
 *    review". One of the three should be corrected to match the other two.
 */

export type JourneyNodeKind = "root" | "leaf" | "bloom" | "bud";

/** A bridging note between two milestones — the writing along the stem. */
export type JourneyConnector = {
  readonly span: string;
  readonly title: string;
  readonly notes: readonly string[];
};

export type JourneyMilestone = {
  /** Stable anchor id; also what Day 5 keys its per-node scene state on. */
  readonly id: string;
  readonly kind: JourneyNodeKind;
  /** Mono meta label — spec §6 reserves the mono face for dates/meta. */
  readonly when: string;
  readonly title: string;
  readonly icon: LucideIcon;
  readonly body: readonly string[];
  readonly link?: { readonly href: string; readonly label: string };
  /** Rendered after this milestone, bridging it to the next one. */
  readonly connector?: JourneyConnector;
};

export const JOURNEY_MILESTONES: readonly JourneyMilestone[] = [
  {
    id: "hello-world",
    kind: "root",
    when: "2002",
    title: "Hello, World!",
    icon: Sprout,
    body: ["Where the journey starts. Everything below grew out of it."],
  },
  {
    id: "first-code",
    kind: "leaf",
    when: "2019",
    title: "The first line of code",
    icon: Code2,
    body: [
      "A first program in C, in a high-school lab. It was small and it barely did anything — but it was the first time a machine did something because I told it to, and that settled what I wanted to study.",
    ],
  },
  {
    id: "btech",
    kind: "leaf",
    when: "2020",
    title: "B.Tech, Computer Science",
    icon: GraduationCap,
    body: [
      "Curiosity turned into structure — four years of computer science, and the first time I was building to a brief rather than to my own interest.",
    ],
    connector: {
      span: "2020 — 2024",
      title: "University",
      notes: [
        "A web-development elective in second semester produced the first website I ever built.",
        "A software-engineering course across fifth and sixth semester was my first real exposure to Agile and Scrum. I was Scrum Master, led development, and shipped my first full-stack project.",
      ],
    },
  },
  {
    id: "samsung-intern",
    kind: "leaf",
    when: "Jan 2024",
    title: "Software Engineer Intern, Samsung Electro-Mechanics",
    icon: Building2,
    body: [
      "The first step into professional engineering: real users, real review, and code that had to survive someone else reading it.",
    ],
  },
  {
    id: "samsung-fulltime",
    kind: "leaf",
    when: "Aug 2024",
    title: "Converted to full-time Software Engineer",
    icon: BadgeCheck,
    body: [
      "Enterprise AI applications, frontend architecture, and the platform work underneath them — Angular, TypeScript, micro-frontends, MLOps platforms, and internal developer tools.",
    ],
    connector: {
      span: "2024 — 2026",
      title: "What shipped",
      notes: [
        "During the internship: a dynamic-charts feature taken end to end across roughly sixteen conditional states, and a Kubernetes resource-monitoring page I proposed and then built.",
        "As a full-time engineer: ownership of two flagship modules — an LLM chatbot and the model-store micro-frontend — from architecture through release.",
      ],
    },
  },
  {
    id: "tech-forum",
    kind: "leaf",
    when: "2025",
    title: "First place at the company Tech Forum",
    icon: Trophy,
    body: [
      "Our team placed first at the company Tech Forum — recognised across the organisation, prize money included.",
    ],
  },
  {
    id: "best-performer",
    kind: "leaf",
    when: "Q1 2026",
    title: "Best Performer nomination",
    icon: Award,
    body: [
      "Nominated for the quarter's Best Performer — for ownership, consistency, and technical contribution.",
    ],
  },
  {
    id: "mates-visa",
    kind: "leaf",
    when: "Aug 2026",
    title: "MATES visa granted",
    icon: PlaneTakeoff,
    body: [
      "The MATES (subclass 403) visa came through: full work rights in Australia, no sponsorship required. I'm leaving Samsung Electro-Mechanics to go after a bigger goal, and landing in Australia on 20 August 2026.",
      "On a timeline it looks like an ending. It isn't — it's a transplant.",
    ],
  },
  {
    id: "present",
    kind: "bloom",
    when: "Present",
    title: "Building, and getting ready to land",
    icon: Flower2,
    body: [
      "Right now: two flagship platform projects and this site — built to be defended in conversation, not skimmed. Sharpening the parts of the craft I want to be known for, and getting ready to meet the Australian tech industry in person.",
    ],
    link: { href: "/projects", label: "See what I'm building" },
  },
  {
    id: "whats-next",
    kind: "bud",
    when: "Next",
    title: "What next?",
    icon: Sparkles,
    body: [
      "Deliberately unwritten. A first Australian team, a harder problem, and whatever I don't know yet. This one stays a bud on purpose.",
    ],
  },
] as const;
