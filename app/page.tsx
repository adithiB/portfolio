import { ArrowRight, Leaf } from "lucide-react";
import Link from "next/link";

import { HeroPortrait } from "@/components/decor/hero-portrait";
import { RotatingKicker } from "@/components/decor/rotating-kicker";
import { StemDivider } from "@/components/decor/stem-divider";
import { PageShell } from "@/components/layout/page-shell";
import { Reveal } from "@/components/motion/reveal";
import { caseStudySectionId, PROJECTS } from "@/lib/site";

/** Landing (`/`) — spec §11.1. */

const SKILL_CHIPS = [
  "Micro-frontends",
  "AI-integrated systems",
  "Module Federation",
  "Observability tooling",
] as const;

export default function LandingPage() {
  return (
    <>
      <PageShell className="pb-16 sm:pb-20">
        <section aria-labelledby="hero-heading">
          <div className="flex flex-wrap items-center gap-x-12 gap-y-10">
            <div className="min-w-[280px] flex-1">
              <div className="animate-grow-in" style={{ animationDelay: "0ms" }}>
                <RotatingKicker />
              </div>

              <h1
                id="hero-heading"
                className="animate-grow-in mt-4 max-w-xl font-display text-hero font-semibold text-text"
                style={{ animationDelay: "80ms" }}
              >
                Hi, I&rsquo;m Adithi Balaji.
              </h1>

              <p
                className="animate-grow-in mt-6 max-w-prose text-text-muted"
                style={{ animationDelay: "160ms" }}
              >
                I build platform-engineering systems — micro-frontend
                architectures, observability tooling, and the AI features
                layered into both — and back every decision with the trade-offs
                that shaped it, not just the finished shape.
              </p>

              <ul
                className="animate-grow-in mt-6 flex max-w-full flex-wrap gap-2"
                style={{ animationDelay: "200ms" }}
              >
                {SKILL_CHIPS.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-brand-soft/50 px-4 py-2 font-mono text-label text-text-muted"
                  >
                    {skill}
                  </li>
                ))}
              </ul>

              <div
                className="animate-grow-in mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-brand-soft/50 px-4 py-2 font-mono text-label text-text-muted"
                style={{ animationDelay: "240ms" }}
              >
                <Leaf aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                <span>
                  Australia · MATES (Subclass 403) · Full work rights · No
                  sponsorship required
                </span>
              </div>

              <div
                className="animate-grow-in mt-8"
                style={{ animationDelay: "300ms" }}
              >
                <Link
                  href="/projects"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-body font-medium text-on-accent transition-colors hover:bg-accent-ink sm:w-auto"
                >
                  View projects
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>

            <div
              className="animate-grow-in w-56 shrink-0 sm:w-64 md:w-72"
              style={{ animationDelay: "160ms" }}
            >
              <HeroPortrait className="h-auto w-full" />
            </div>
          </div>
        </section>
      </PageShell>

      <StemDivider />

      <PageShell className="py-16 sm:py-20">
        <section aria-labelledby="projects-heading">
          <h2
            id="projects-heading"
            className="font-display text-section font-semibold text-text"
          >
            Selected work
          </h2>

          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {PROJECTS.map(({ slug, name, category, techChips, oneLiner }, index) => (
              <Reveal as="li" key={slug} delayMs={index * 120} className="h-full list-none">
                  <article className="flex h-full flex-col rounded-lg border border-border bg-surface p-6 transition-transform duration-300 ease-out hover:-translate-y-1">
                    <p className="font-mono text-label tracking-wide text-accent uppercase">
                      {category}
                    </p>

                    <h3 className="mt-2 font-display text-xl font-semibold text-text">
                      {name}
                    </h3>

                    <ul className="mt-3 flex flex-wrap gap-x-2 gap-y-1.5">
                      {techChips.map((tech) => (
                        <li
                          key={tech}
                          className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-label text-text-muted"
                        >
                          {tech}
                        </li>
                      ))}
                    </ul>

                    <p className="mt-4 text-text-muted">{oneLiner}</p>

                    <Link
                      href={`/projects#${caseStudySectionId(slug, "problem")}`}
                      className="mt-6 inline-flex items-center gap-1.5 text-body font-medium text-brand transition-colors hover:text-brand-ink"
                    >
                      Case study
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </article>
              </Reveal>
            ))}
          </ul>
        </section>
      </PageShell>

      <StemDivider />

      {/* Landing's own closing line. Contact links live in the shared shell
          footer (spec §11.1), so a visitor who arrives on a case study can
          still reach them without navigating back here. */}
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
