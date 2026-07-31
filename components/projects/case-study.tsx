import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

import { ArchitectureDiagram } from "@/components/decor/architecture-diagram";
import type { CaseStudyContent } from "@/lib/case-studies/types";
import { CASE_STUDY_SECTIONS, caseStudySectionId } from "@/lib/site";

function DraftNotice() {
  return (
    <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-highlight/50 bg-highlight/10 px-3 py-1 font-mono text-label text-highlight">
      Draft for review — wording not final
    </p>
  );
}

function Prose({ paragraphs }: { paragraphs: readonly string[] }) {
  return (
    <div className="mt-4 space-y-4 text-text-muted">
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}

/**
 * The five-part case-study spine — spec §11.2, shared by both projects.
 * Section IDs come from `caseStudySectionId` (lib/site.ts), never retyped
 * here — that function is the one place the anchor contract is defined, and
 * Landing's card links plus the Day-3 AI widget's `link_to_section` tool
 * both depend on the exact strings it produces.
 */
export function CaseStudy({ content, hidden }: { content: CaseStudyContent; hidden: boolean }) {
  const { slug, problem, architecture, decisions, tradeoffs, results } = content;

  return (
    <div hidden={hidden} className="space-y-16">
      <section
        id={caseStudySectionId(slug, "problem")}
        aria-labelledby={`${caseStudySectionId(slug, "problem")}-heading`}
        className="scroll-mt-24"
      >
        <h2
          id={`${caseStudySectionId(slug, "problem")}-heading`}
          className="font-mono text-label tracking-widest text-text-faint uppercase"
        >
          {CASE_STUDY_SECTIONS[0].label}
        </h2>
        <DraftNotice />
        <Prose paragraphs={problem} />
      </section>

      <section
        id={caseStudySectionId(slug, "architecture")}
        aria-labelledby={`${caseStudySectionId(slug, "architecture")}-heading`}
        className="scroll-mt-24"
      >
        <h2
          id={`${caseStudySectionId(slug, "architecture")}-heading`}
          className="font-mono text-label tracking-widest text-text-faint uppercase"
        >
          {CASE_STUDY_SECTIONS[1].label}
        </h2>
        <DraftNotice />
        <Prose paragraphs={architecture.paragraphs} />
        <div className="mt-6 rounded-lg border border-border bg-surface p-6">
          <ArchitectureDiagram diagram={architecture.diagram} />
        </div>
      </section>

      <section
        id={caseStudySectionId(slug, "decisions")}
        aria-labelledby={`${caseStudySectionId(slug, "decisions")}-heading`}
        className="scroll-mt-24"
      >
        <h2
          id={`${caseStudySectionId(slug, "decisions")}-heading`}
          className="font-mono text-label tracking-widest text-text-faint uppercase"
        >
          {CASE_STUDY_SECTIONS[2].label}
        </h2>
        <DraftNotice />
        <ul className="mt-4 space-y-4">
          {decisions.map((decision) => (
            <li
              key={decision.adrLabel + decision.claim.slice(0, 20)}
              className="rounded-lg border border-border bg-surface p-5"
            >
              <p className="text-text">{decision.claim}</p>
              <a
                href={decision.adrHref}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-mono text-label text-brand transition-colors hover:text-brand-ink"
              >
                {decision.adrLabel}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section
        id={caseStudySectionId(slug, "tradeoffs")}
        aria-labelledby={`${caseStudySectionId(slug, "tradeoffs")}-heading`}
        className="scroll-mt-24"
      >
        <h2
          id={`${caseStudySectionId(slug, "tradeoffs")}-heading`}
          className="font-mono text-label tracking-widest text-text-faint uppercase"
        >
          {CASE_STUDY_SECTIONS[3].label}
        </h2>
        <DraftNotice />
        <ul className="mt-4 space-y-4 text-text-muted">
          {tradeoffs.map((tradeoff, index) => (
            <li key={index} className="border-l-2 border-brand-soft/50 pl-4">
              {tradeoff}
            </li>
          ))}
        </ul>
      </section>

      <section
        id={caseStudySectionId(slug, "results")}
        aria-labelledby={`${caseStudySectionId(slug, "results")}-heading`}
        className="scroll-mt-24"
      >
        <h2
          id={`${caseStudySectionId(slug, "results")}-heading`}
          className="font-mono text-label tracking-widest text-text-faint uppercase"
        >
          {CASE_STUDY_SECTIONS[4].label}
        </h2>
        <DraftNotice />

        {results.demoImages?.length ? (
          <div className="mt-2 grid gap-6 sm:grid-cols-2">
            {results.demoImages.map((image) => (
              <figure key={image.src} className="overflow-hidden rounded-lg border border-border">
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

        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {results.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-body text-brand transition-colors hover:text-brand-ink"
              >
                {link.label}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>

        <h3 className="mt-8 font-mono text-label tracking-widest text-text-faint uppercase">
          Résumé bullets
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-text-muted">
          {results.resumeBullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
