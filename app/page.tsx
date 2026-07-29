import { PageShell } from "@/components/layout/page-shell";

/**
 * Landing — SCAFFOLD ONLY (Day 1).
 *
 * Section skeleton and headings per spec §11.1 so Day 2 fills content into a
 * fixed structure rather than inventing one. Deliberately absent today: the
 * cursor-reactive hero stems, the grown-in stem illustration, scroll-triggered
 * card reveals, and the filled --accent CTA styling. Copy below is placeholder.
 */

const PLACEHOLDER_PROJECTS = [
  { name: "Atlas", summary: "Polyglot micro-frontend platform." },
  { name: "Cogent-AI", summary: "Multi-tenant LLM cost & observability." },
] as const;

export default function LandingPage() {
  return (
    <>
      <PageShell>
        <section aria-labelledby="hero-heading">
          <p className="font-mono text-label tracking-widest text-text-muted uppercase">
            Frontend / Platform Engineer
          </p>
          <h1
            id="hero-heading"
            className="mt-4 max-w-3xl font-display text-hero font-semibold text-text"
          >
            Module Federation · AI-Integrated Systems · AWS
          </h1>
          <p className="mt-6 max-w-prose text-text-muted">
            Positioning, work-rights callout, and hero CTA land Day 2.
          </p>
        </section>
      </PageShell>

      {/* Section divider — one thin stem line, never a flower icon (spec §4). */}
      <hr className="mx-auto max-w-6xl border-0 border-t border-brand-soft/40" />

      <PageShell>
        <section aria-labelledby="projects-heading">
          <h2
            id="projects-heading"
            className="font-display text-section font-semibold text-text"
          >
            Selected work
          </h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {PLACEHOLDER_PROJECTS.map(({ name, summary }) => (
              <li
                key={name}
                className="rounded-lg border border-border bg-surface p-6"
              >
                <h3 className="font-display text-xl font-semibold text-text">
                  {name}
                </h3>
                <p className="mt-2 text-text-muted">{summary}</p>
              </li>
            ))}
          </ul>
        </section>
      </PageShell>

      <hr className="mx-auto max-w-6xl border-0 border-t border-brand-soft/40" />

      {/* Landing's own closing line. The contact links themselves live in the
          shared shell footer, so a visitor who arrives on a case study can
          reach them without coming back here. */}
      <PageShell className="py-12 sm:py-16">
        <section aria-labelledby="closing-heading">
          <h2
            id="closing-heading"
            className="font-display text-section font-semibold text-text"
          >
            Let&rsquo;s build something thoughtful
          </h2>
        </section>
      </PageShell>
    </>
  );
}
