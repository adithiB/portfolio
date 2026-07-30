/** Site-wide constants. Single source of truth — no route strings in JSX. */

export const SITE_NAME = "Adithi Balaji";

/** The id the skip link targets and <main> carries (spec §14). */
export const MAIN_CONTENT_ID = "main-content";

export type NavLink = {
  readonly href: string;
  readonly label: string;
};

/** The four routes of the locked sitemap — spec §3. */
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
 * Footer contact links — spec §11.1.
 *
 * Only real destinations are listed — never a dead `#` href.
 */
export const CONTACT_LINKS: readonly ContactLink[] = [
  { href: "mailto:adithibalaji.dev@gmail.com", label: "Email" },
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
  { href: "/resume.pdf", label: "Résumé", external: true },
] as const;

/**
 * A route is active on exact match for Home, and on prefix match for the rest
 * so deeper URLs (e.g. /projects/atlas) still light up their top-level nav
 * item.
 */
export function isActiveRoute(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
