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
 * Journey content - spec §11.3.
 *
 * The story lives here as data rather than JSX so that the timeline remains
 * easy to update independently of its presentation. The ordered milestone
 * list is also shared by the visual tulip-field layer, so keeping the content
 * in one place avoids duplicating the journey structure.
 *
 * Truth-check notes:
 *
 * - The opening node deliberately carries the year only. A full date of birth
 *   alongside a real name and employer adds unnecessary identifying detail
 *   without adding anything meaningful to the story.
 *
 * - Claims are kept specific and verifiable. The timeline avoids unsupported
 *   superlatives or performance claims and focuses on what was actually built,
 *   owned, and experienced.
 */

export type JourneyNodeKind = "root" | "leaf" | "bloom" | "bud";

/** A bridging note between two milestones - the writing along the stem. */
export type JourneyConnector = {
  readonly span: string;
  readonly title: string;
  readonly notes: readonly string[];
};

export type JourneyMilestone = {
  /** Stable anchor id; also what the visual journey layer keys its state on. */
  readonly id: string;

  readonly kind: JourneyNodeKind;

  /** Mono meta label - dates/meta use the mono face. */
  readonly when: string;

  readonly title: string;

  readonly icon: LucideIcon;

  readonly body: readonly string[];

  readonly link?: {
    readonly href: string;
    readonly label: string;
  };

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
    body: [
      "This is where the timeline begins. Everything that follows grew from here.",
    ],
  },

  {
    id: "first-code",
    kind: "leaf",
    when: "2019",
    title: "My first line of code",
    icon: Code2,
    body: [
      "I wrote my first C program in a high-school computer lab. It was small and simple, but seeing a machine do something because I had told it to was enough to make me want to understand how software worked.",
    ],
  },

  {
    id: "btech",
    kind: "leaf",
    when: "2020",
    title: "B.Tech, Computer Science",
    icon: GraduationCap,
    body: [
      "I went from being curious about programming to studying it properly. Four years of computer science gave me the foundations, while projects and coursework showed me how much more there was to learn beyond the classroom.",
    ],
    connector: {
      span: "2020 - 2024",
      title: "University",
      notes: [
        "A web-development elective in my second semester led to the first website I ever built.",
        "A software-engineering course in my fifth and sixth semesters introduced me to Agile and Scrum. I became the Scrum Master, led the development, and built my first full-stack application.",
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
      "My internship was where software stopped being just coursework. It was my first experience building for real users, working through code reviews, and writing software that someone else would have to understand and maintain.",
    ],
    connector: {
      span: "Jan 2024 - Jul 2024",
      title: "What I worked on",
      notes: [
        "I built a dynamic-charts feature end to end, working through roughly sixteen conditional states and learning that the difficult part is often everything beyond the happy path.",
        "I proposed and built a Kubernetes resource-monitoring page that helped developers and engineers track resource usage.",
      ],
    },
  },

  {
    id: "samsung-fulltime",
    kind: "leaf",
    when: "Aug 2024",
    title: "Joined Samsung Electro-Mechanics full-time",
    icon: BadgeCheck,
    body: [
      "I moved into enterprise AI applications and frontend architecture, working with Angular and TypeScript across micro-frontends, MLOps platforms, and internal developer tools.",
    ],
    connector: {
      span: "2024 - 2026",
      title: "What I worked on",
      notes: [
        "I owned two flagship modules: an LLM chatbot and the Model Store micro-frontend, taking both from architecture through release.",
        "Our team placed first at the company Tech Forum, winning the competition prize.",
        "I was nominated for the quarter's Best Performer award, recognised for ownership, consistency, and technical contribution.",
      ],
    },
  },

  {
    id: "mates-visa",
    kind: "leaf",
    when: "Aug 2026",
    title: "A new chapter in Australia",
    icon: PlaneTakeoff,
    body: [
      "My MATES (subclass 403) visa came through, giving me full work rights in Australia without employer sponsorship.",
      "After more than two years at Samsung Electro-Mechanics, I took what I'd learned and brought it with me to a new environment.",
      "I'm now in Australia, ready to see what I can build next.",
    ],
  },

  {
    id: "present",
    kind: "bloom",
    when: "Present",
    title: "Building what comes next",
    icon: Flower2,
    body: [
      "I'm building two flagship projects and this portfolio while sharpening the areas of engineering I want to grow in next. The goal is simple: build things I can stand behind, make decisions I can explain, and keep becoming the kind of engineer I want to be.",
    ],
    link: {
      href: "/projects",
      label: "See what I'm building",
    },
  },

  {
    id: "whats-next",
    kind: "bud",
    when: "Next",
    title: "What comes next?",
    icon: Sparkles,
    body: [
      "A first Australian team. A harder problem. New things to learn. I don't know exactly what comes next yet, and I'd rather leave this part unwritten.",
    ],
  },
] as const;
