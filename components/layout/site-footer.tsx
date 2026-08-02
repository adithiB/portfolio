import { CONTACT_LINKS, SITE_NAME } from "@/lib/site";

/**
 * Site-wide footer — spec §11.1.
 *
 * Lives in the shell rather than on Landing. A recruiter who lands on a case
 * study or on Journey has to be able to reach contact details without
 * navigating back to the home page, so the contact surface belongs to every
 * page.
 *
 * Rendered as a direct child of <body> (the theme and Lenis providers render
 * fragments, not elements), so <footer> carries the implicit `contentinfo`
 * landmark with no explicit role needed. Landing keeps its own closing line
 * above this — that copy is Landing-specific, the contact links are not.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        {/* text-muted, not text-faint: measured contrast on --bg is 2.83:1 in
            light mode, below WCAG AA's 4.5:1 floor for body-size text (spec
            §14) — found via Lighthouse on the deployed Landing, not by eye. */}
        <p className="font-mono text-label text-text-muted">
          © {new Date().getFullYear()} {SITE_NAME}
        </p>

        <nav aria-label="Contact">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {CONTACT_LINKS.map(({ href, label, external }) => (
              <li key={href}>
                <a
                  href={href}
                  {...(external
                    ? { target: "_blank", rel: "noreferrer" }
                    : null)}
                  className="transition-tint rounded-control text-label text-text-muted hover:text-brand"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
