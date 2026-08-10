import { ArrowRight, Leaf } from "lucide-react";
import Link from "next/link";

import { HeroPortrait } from "@/components/decor/hero-portrait";
import { RotatingKicker } from "@/components/decor/rotating-kicker";
import { StemDivider } from "@/components/decor/stem-divider";
import { StemMark } from "@/components/decor/stem-mark";
import { PageShell } from "@/components/layout/page-shell";
import { Reveal } from "@/components/motion/reveal";
import {
  caseStudySectionId,
  EMAIL_HREF,
  PROJECTS,
  RESUME_HREF,
} from "@/lib/site";

/** Landing (`/`) - spec §11.1. */

const SKILL_CHIPS = [
  "Angular & React",
  "Frontend Architecture",
  "Full-stack Typescript",
  "AI / LLM Integration",
] as const;

export default function LandingPage() {
  return (
    <>
      <PageShell className="pb-16 sm:pb-20">
        <section aria-labelledby="hero-heading">
          <div className="flex flex-wrap items-center gap-x-12 gap-y-10">
            <div className="min-w-[280px] flex-1">
              <div
                className="animate-grow-in"
                style={{ animationDelay: "0ms" }}
              >
                <RotatingKicker />
              </div>

              <h1
                id="hero-heading"
                className="animate-grow-in mt-4 max-w-xl font-display text-hero font-semibold text-text"
                style={{ animationDelay: "80ms" }}
              >
                Hi, I&rsquo;m Adithi Balaji.
              </h1>

              {/**
               * Credibility, placed immediately after the name - the strongest
               * position on the page and previously unused.
               *
               * Audited before this change: the string "Samsung" appeared
               * NOWHERE on Landing, and neither did any statement of tenure.
               * Two years shipping micro-frontends and enterprise AI at a real
               * multinational is the single most load-bearing fact about this
               * candidate, and it was reachable only by navigating to
               * /journey. Meanwhile the visa chip - genuinely useful, but the
               * *second* thing a hiring manager needs - had its own bordered
               * row above the fold.
               *
               * Deliberately plain text rather than a fifth pill: the hero
               * already carries four skill chips plus the visa chip, and
               * another rounded outline would read as more chrome rather than
               * as a stronger claim.
               */}
              <p
                className="animate-grow-in mt-4 font-mono text-label text-text-muted"
                style={{ animationDelay: "120ms" }}
              >
                <span>
                  Software Engineer building frontend platforms, scalable web
                  applications, and AI-powered applications.
                </span>
              </p>

              <p
                className="animate-grow-in mt-6 max-w-prose text-text-muted"
                style={{ animationDelay: "160ms" }}
              >
                2+ years building production software at Samsung
                Electro-Mechanics, working across Angular, React, TypeScript,
                frontend architecture, and AI-integrated applications. I also
                build full-stack systems to explore the architectural decisions,
                trade-offs, and failure modes behind the software.
              </p>

              <ul
                className="animate-grow-in mt-6 flex max-w-full flex-wrap gap-2"
                style={{ animationDelay: "200ms" }}
              >
                {SKILL_CHIPS.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-brand-soft/50 px-3 py-1.5 font-mono text-label text-text-muted"
                  >
                    {skill}
                  </li>
                ))}
              </ul>

              <div
                className="animate-grow-in mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-brand-soft/50 px-3 py-1.5 font-mono text-label text-text-muted"
                style={{ animationDelay: "240ms" }}
              >
                <Leaf
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-brand"
                />
                <span>
                  Australia · Full work rights · Open to opportunities across
                  Australia
                </span>
              </div>

              {/**
               * Two CTAs, ranked. One filled accent button is spec §5's single
               * permitted `--accent` fill on this page, so the second action
               * takes a bordered treatment rather than competing for it -
               * that difference in weight IS the hierarchy.
               *
               * Résumé is the second action because it is the thing a hiring
               * manager reaches for after the work itself. It was previously
               * available only in the footer, three full sections below the
               * point where someone decides they are interested.
               */}
              <div
                className="animate-grow-in mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                style={{ animationDelay: "4000ms" }}
              >
                <Link
                  href="/projects"
                  className="transition-interactive inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-body font-medium text-on-accent hover:bg-accent-ink"
                >
                  Explore my work
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>

                <a
                  href={RESUME_HREF}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-interactive inline-flex items-center justify-center gap-2 rounded-full border border-border-strong px-6 py-3 text-body font-medium text-text hover:border-brand hover:text-brand"
                >
                  Résumé
                </a>
              </div>
            </div>

            <div
              className="animate-grow-in w-56 shrink-0 sm:w-64 md:w-72 hero-height"
              style={{ animationDelay: "160ms" }}
            >
              <HeroPortrait className="h-auto w-full" />
            </div>
          </div>
        </section>
      </PageShell>

      <StemDivider />

      <PageShell className="py-5 sm:py-10">
        <section aria-labelledby="projects-heading">
          <h2
            id="projects-heading"
            className="font-display text-section font-semibold text-text"
          >
            Selected work
          </h2>
           <p
            className="animate-grow-in my-4 max-w-prose text-text-muted"
            style={{ animationDelay: "160ms" }}
          >
            I&rsquo;m interested in what happens when software gets complicated:
            where boundaries belong, where systems fail, and which architectural
            decisions actually hold up. <br />A few things I&rsquo;ve built while
            exploring those questions.
          </p>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {PROJECTS.map(
              (
                { slug, name, question, category, techChips, oneLiner },
                index,
              ) => (
                <Reveal
                  as="li"
                  key={slug}
                  delayMs={index * 120}
                  className="h-full list-none"
                >
                  {/* The card now *responds* rather than only moving: border and
                    elevation change with the lift, so the hover reads as the
                    surface coming forward instead of the box sliding up.
                    -translate-y-0.5, not -1: paired with a real shadow, half
                    the travel reads as more lift than the full travel did
                    alone. */}
                  <article className="transition-interactive flex h-full flex-col rounded-card border border-border bg-surface p-6 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised">
                    <p className="font-mono text-label tracking-wide text-accent uppercase">
                      {category}
                    </p>

                    <h3 className="mt-2 font-display text-xl font-semibold text-text">
                      {name}
                    </h3>

                    <p className="transition-tint mt-3 inline-flex items-center gap-1.5 text-body font-medium text-brand">
                      {question}
                    </p>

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
                      className="transition-tint mt-6 inline-flex items-center gap-1.5 text-body font-medium text-brand hover:text-brand-ink"
                    >
                      Case study
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </article>
                </Reveal>
              ),
            )}
          </ul>
        </section>
      </PageShell>

      <StemDivider />

      {/**
       * Landing's own closing - spec §11.1. The contact *links* live in the
       * shared shell footer so a visitor arriving on a case study can still
       * reach them; this section is Landing-specific copy and one action.
       *
       * It previously rendered as a bare <h2> and nothing else: measured at
       * 38px tall, a heading that promised a call to action and delivered
       * none, leaving the page to end on a dangling sentence. It now says
       * what is actually being asked for and offers the single next step,
       * without restating the footer's four links.
       */}
      <PageShell className="py-12 sm:py-10">
        <section aria-labelledby="closing-heading">
          {/* Deliberately the same two-column shape as the hero - copy on the
              left, a single-line botanical mark on the right - so the page
              bookends: the portrait draws itself in as you arrive, the stem
              draws itself in as you leave. Same composition, so the closing
              reads as an intentional counterpart rather than as a third
              unrelated layout. */}
          <div className="flex flex-wrap items-center gap-x-12 gap-y-8">
            <div className="min-w-[280px] flex-1">
              <h2
                id="closing-heading"
                className="font-display text-section font-semibold text-text"
              >
                Let&rsquo;s build something useful
              </h2>

              <p className="mt-4 max-w-prose text-text-muted">
                I&rsquo;m looking for a software engineering team in Australia
                where I can build products, work through complex technical
                problems, and keep learning from the systems behind them.
              </p>

              <a
                href={EMAIL_HREF}
                className="transition-interactive mt-6 inline-flex items-center gap-2 rounded-full border border-border-strong px-6 py-3 text-body font-medium text-text hover:border-brand hover:text-brand"
              >
                Get in touch
                <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </div>

            {/* Smaller than the hero portrait (w-56/64/72) on purpose: this is
                a closing flourish, not the page's illustration, and it should
                not compete with the CTA sitting beside it. */}
            <div className="w-28 shrink-0 sm:w-32 md:w-36">
              <StemMark className="h-auto w-full" />
            </div>
          </div>
        </section>
      </PageShell>
    </>
  );
}
