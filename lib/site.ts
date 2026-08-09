/** Site-wide constants. Single source of truth - no route strings in JSX. */

export const SITE_NAME = "Adithi Balaji";

/** The id the skip link targets and <main> carries (spec §14). */
export const MAIN_CONTENT_ID = "main-content";

export type NavLink = {
  readonly href: string;
  readonly label: string;
};

/** The four routes of the locked sitemap - spec §3. */
export const NAV_LINKS: readonly NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/journey", label: "Journey" },
  { href: "/playground", label: "Playground" },
] as const;

export type ContactLink = {
  readonly href: string;
  readonly label: string;
  /** External destinations need rel="noreferrer"; mailto does not. */
  readonly external?: boolean;
};

/**
 * Exported separately because Landing's closing section links to it directly
 * as its one call to action, and the footer lists it among the others. One
 * constant so the two can't drift to different addresses.
 */
export const EMAIL_HREF = "mailto:adithibalaji.dev@gmail.com";

/** Résumé lives in /public and is linked from both the hero and the footer. */
export const RESUME_HREF = "/resume.pdf";

/**
 * Footer contact links - spec §11.1.
 *
 * Only real destinations are listed - never a dead `#` href.
 */
export const CONTACT_LINKS: readonly ContactLink[] = [
  { href: EMAIL_HREF, label: "Email" },
  {
    href: "https://github.com/adithiB",
    label: "GitHub",
    external: true,
  },
  {
    href: "https://www.linkedin.com/in/adithibalaji",
    label: "LinkedIn",
    external: true,
  },
  { href: RESUME_HREF, label: "Résumé", external: true },
] as const;

/**
 * A route is active on exact match for Home, and on prefix match for the rest
 * so deeper URLs (e.g. /projects/atlas) still light up their top-level nav
 * item.
 */
export function isActiveRoute(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/**
 * The two case-study projects - spec §11.1 (Landing cards) and §11.2 (the
 * case-study spine on /projects). Defined once here so the Landing card grid
 * and the /projects tab switcher can never drift apart on slug, name, or
 * section IDs.
 */
export type ProjectSlug = "atlas" | "cogent";

export type ProjectSummary = {
  readonly slug: ProjectSlug;
  readonly name: string;
  readonly question: string;
  readonly category: string;
  readonly techChips: readonly string[];
  readonly oneLiner: string;
};

export const PROJECTS: readonly ProjectSummary[] = [
  {
    slug: "atlas",
    name: "Atlas",
    question: "What happens when one frontend becomes many?",
    category: "Frontend Engineering",
    techChips: ["Angular", "React", "NestJS", "Native Federation", "Nx"],
    oneLiner:
      "A micro-frontend platform exploring how independently developed Angular and React applications can coexist without becoming one tightly coupled release.",
  },
  {
    slug: "cogent",
    name: "Cogent-AI",
    question: "Where does your AI budget actually go?",
    category: "Data & AI",
    techChips: ["Next.js", "NestJS", "Postgres", "NL-Query Assistant"],
    oneLiner:
      "A multi-tenant observability platform for tracking LLM spend, token usage, latency, and model usage across teams, features, and tenants.",
  },
] as const;

/**
 * The five-part case-study spine, in order - spec §11.2. Both projects share
 * this exact structure, so the section slug (not the label) is the stable
 * contract: the Day-3 AI widget's `link_to_section(project, section)` tool
 * deep-links to `#${project}-${section}`, so a rename here breaks that
 * feature silently. Treat these slugs as load-bearing, not cosmetic.
 */
export type CaseStudySection = {
  readonly slug: "problem" | "architecture" | "decisions" | "tradeoffs" | "results";
  readonly label: string;
};

export const CASE_STUDY_SECTIONS: readonly CaseStudySection[] = [
  { slug: "problem", label: "Problem" },
  { slug: "architecture", label: "Architecture" },
  { slug: "decisions", label: "Key decisions" },
  { slug: "tradeoffs", label: "Tradeoffs" },
  { slug: "results", label: "Results" },
] as const;

/** `#atlas-architecture`, `#cogent-results`, etc. - the anchor-ID contract. */
export function caseStudySectionId(
  project: ProjectSlug,
  section: CaseStudySection["slug"],
): string {
  return `${project}-${section}`;
}
