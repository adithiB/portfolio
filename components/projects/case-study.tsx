import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

import { ArchitectureDiagram } from "@/components/decor/architecture-diagram";
import type { CaseStudyContent } from "@/lib/case-studies/types";
import { CASE_STUDY_SECTIONS, caseStudySectionId } from "@/lib/site";

/**
 * Measure for running prose — spec §6.
 *
 * Reverted to the full shell width on request (2026-08-02), and the history is
 * kept here because the trade-off is real and someone will reasonably want to
 * change it back.
 *
 * This page originally ran prose at the full `max-w-6xl` width, measured at
 * 1088px / 124 characters per line, and it was capped to `max-w-prose` (65ch,
 * ~78 CPL) during the design pass: the comfortable range is 45–75 and the
 * outer limit is about 85, past which the eye starts losing its return sweep
 * on long-form reading.
 *
 * The cap was removed because of the cost it paid on a wide screen — text
 * filling a little over half the container leaves a large empty right-hand
 * column, which reads as an unfinished layout rather than as a considered
 * measure. That is a legitimate complaint, and on a technical case study read
 * mostly by engineers, wide measure is a familiar convention (a README renders
 * about this wide).
 *
 * So: full width, with the shell's own gutters as the only constraint. If long
 * sections ever start feeling tiring to read, the fix is one line — reinstate
 * a cap here — rather than a re-layout.
 */

function Prose({ paragraphs }: { paragraphs: readonly string[] }) {
  return (
    <div className="space-y-4 text-text-muted">
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}

/**
 * One section of the five-part spine, with its heading.
 *
 * Extracted because the previous version repeated the same
 * `<section>` + `aria-labelledby` + heading boilerplate five times per case
 * study, which is both how the heading style drifted out of hierarchy and how
 * it would drift again.
 *
 * The heading itself is the substantive fix. Measured before: every `<h2>`
 * rendered at 12.7px / weight 400 / `--text-muted` / mono uppercase —
 * *smaller and fainter than the body copy underneath it*, and visually
 * identical to the page kicker and to Journey's date labels. Five topic
 * changes with no signal that a topic had changed. Now the section number
 * keeps the mono-meta identity (spec §6 reserves mono for exactly this) and
 * the label is promoted to the display face at 24px, so the hierarchy runs
 * heading > body instead of inverted.
 *
 * The hairline rule above each header is what supplies section rhythm; with
 * it there, uniform vertical spacing reads as deliberate cadence rather than
 * as an undifferentiated column.
 */
function Section({
  slug,
  index,
  children,
}: {
  slug: CaseStudyContent["slug"];
  index: number;
  children: React.ReactNode;
}) {
  const { label } = CASE_STUDY_SECTIONS[index]!;
  const sectionId = caseStudySectionId(slug, CASE_STUDY_SECTIONS[index]!.slug);
  const headingId = `${sectionId}-heading`;

  return (
    <section id={sectionId} aria-labelledby={headingId} className="scroll-mt-24">
      <header className="mb-6 border-t border-border pt-6">
        {/* --text-muted, not --brand-soft: sage measures 2.65:1 on --bg in the
            light theme, and this numeral is real text sitting in a heading
            block. Same call site-footer.tsx and the Playground toys already
            made — measured, not eyeballed. */}
        <p
          aria-hidden="true"
          className="font-mono text-label tracking-widest text-text-muted"
        >
          {String(index + 1).padStart(2, "0")}
        </p>
        <h2
          id={headingId}
          className="mt-1.5 font-display text-2xl font-semibold text-text"
        >
          {label}
        </h2>
      </header>
      {children}
    </section>
  );
}

/**
 * The five-part case-study spine — spec §11.2, shared by both projects.
 * Section IDs come from `caseStudySectionId` (lib/site.ts), never retyped
 * here — that function is the one place the anchor contract is defined, and
 * Landing's card links plus the AI widget's `link_to_section` tool both
 * depend on the exact strings it produces.
 */
export function CaseStudy({ content }: { content: CaseStudyContent }) {
  const { slug, problem, architecture, decisions, tradeoffs, results } = content;

  return (
    <div className="space-y-20">
      <Section slug={slug} index={0}>
        <Prose paragraphs={problem} />
      </Section>

      <Section slug={slug} index={1}>
        <Prose paragraphs={architecture.paragraphs} />
        <div className="mt-8 rounded-card border border-border bg-surface p-6">
          <ArchitectureDiagram diagram={architecture.diagram} />
        </div>
      </Section>

      {/**
       * Decisions carry the ADR reference as a badge on the card's own top
       * line rather than as a link trailing the claim. Two reasons, both
       * about scanning: a reader skimming for rigour can see at a glance that
       * every decision here has a written ADR behind it, and the claim itself
       * gets to start at the top of the card instead of being the thing you
       * read before finding the link.
       */}
      <Section slug={slug} index={2}>
        <ul className="space-y-4">
          {decisions.map((decision, index) => (
            <li
              key={decision.adrLabel + decision.claim.slice(0, 20)}
              className="rounded-card border border-border bg-surface p-5"
            >
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <span
                  aria-hidden="true"
                  className="font-mono text-label tracking-widest text-text-muted"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <a
                  href={decision.adrHref}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-tint inline-flex shrink-0 items-center gap-1 rounded-control border border-border-strong px-2.5 py-1 font-mono text-label text-brand hover:border-brand hover:text-brand-ink"
                >
                  {decision.adrLabel}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </a>
              </div>
              <p className="text-text">{decision.claim}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/**
       * Tradeoffs deliberately do NOT reuse the decision card. They sit
       * directly next to it in the reading order, and two consecutive
       * sections of identically-styled cards read as one long undifferentiated
       * block — the "wall of text" problem moved up an abstraction level. A
       * ruled list against the page ground is quieter, distinct at a glance,
       * and gives this section its own texture.
       */}
      <Section slug={slug} index={3}>
        <ul className="space-y-6">
          {tradeoffs.map((tradeoff, index) => (
            <li key={index} className="border-l-2 border-brand-soft/60 pl-5 text-text-muted">
              {tradeoff}
            </li>
          ))}
        </ul>
      </Section>

      <Section slug={slug} index={4}>
        {results.demoImages?.length ? (
          <div className="mb-8 grid gap-6 sm:grid-cols-2">
            {results.demoImages.map((image) => (
              <figure
                key={image.src}
                className="overflow-hidden rounded-card border border-border"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  className="h-auto w-full"
                />
                <figcaption className="border-t border-border bg-surface px-4 py-3 text-label text-text-muted">
                  {image.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}

        <Prose paragraphs={results.paragraphs} />

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {results.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="transition-tint inline-flex items-center gap-1 text-body text-brand hover:text-brand-ink"
              >
                {link.label}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>

        {/* Promoted from a 12.7px mono caps label. It sat under a 24px <h2> at
            a fifth of its size and read as a caption rather than as the
            sub-section it is — the weakest heading on the page, and one a
            recruiter actually wants to find. 18px display keeps the hierarchy
            unambiguous (h2 24 > h3 18 > body 16.7) without competing. */}
        <h3 className="mt-10 font-display text-lg font-semibold text-text">
          Résumé bullets
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-text-muted">
          {results.resumeBullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
