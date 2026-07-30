"use client";

import { useLenis } from "lenis/react";
import { useLayoutEffect, useState } from "react";

import { CaseStudy } from "@/components/projects/case-study";
import { cn } from "@/lib/cn";
import { PROJECTS, type ProjectSlug } from "@/lib/site";
import type { CaseStudyContent } from "@/lib/case-studies/types";

/** Height of the sticky header (h-16), so a scrolled-to section isn't tucked under it. */
const HEADER_OFFSET = 72;

/**
 * Atlas / Cogent-AI tab switcher — spec §11.2.
 *
 * Both case studies stay mounted at all times (toggled via the `hidden`
 * attribute, not conditionally rendered) specifically so a hash link like
 * `/projects#cogent-architecture` — from Landing's cards today, from the
 * Day-3 AI widget's `link_to_section` tool tomorrow — always has a real
 * element to find and scroll to, regardless of which tab happened to be
 * active when the page loaded. Un-hiding the right panel *before* scrolling
 * is what makes that scroll actually land somewhere: a `display: none`
 * element has no box to scroll into view.
 *
 * The initial tab is a `useLayoutEffect`, not a lazy `useState` initializer:
 * reading `location.hash` during the initial render would make the very
 * first client render disagree with the server-rendered HTML (always
 * "atlas") and trigger a hydration mismatch. Running it in a layout effect
 * instead means it lands after hydration but before the browser paints, so
 * there's no visible flash of the wrong tab.
 */
export function TabSwitcher({
  caseStudies,
}: {
  caseStudies: readonly { slug: ProjectSlug; content: CaseStudyContent }[];
}) {
  const [activeSlug, setActiveSlug] = useState<ProjectSlug>("atlas");
  const lenis = useLenis();

  useLayoutEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (!hash) return;

    const matchedProject = PROJECTS.find(({ slug }) => hash.startsWith(slug));
    if (!matchedProject) return;

    setActiveSlug(matchedProject.slug);

    // Wait one frame for the now-unhidden panel to actually lay out before
    // asking the browser (or Lenis) to scroll to something inside it.
    requestAnimationFrame(() => {
      const target = document.getElementById(hash);
      if (!target) return;

      if (lenis) {
        lenis.scrollTo(target, { offset: -HEADER_OFFSET, immediate: true });
      } else {
        target.scrollIntoView({ block: "start" });
      }
    });
    // Runs once on mount only — this handles the page's initial URL, not
    // subsequent client-side tab clicks (those are plain state changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div role="tablist" aria-label="Case study" className="flex gap-2 border-b border-border">
        {PROJECTS.map(({ slug, name }) => {
          const isActive = slug === activeSlug;
          return (
            <button
              key={slug}
              type="button"
              role="tab"
              id={`tab-${slug}`}
              aria-selected={isActive}
              aria-controls={`panel-${slug}`}
              onClick={() => setActiveSlug(slug)}
              className={cn(
                "relative px-4 py-3 font-display text-lg font-semibold transition-colors",
                isActive ? "text-brand" : "text-text-muted hover:text-text",
              )}
            >
              {name}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-brand transition-opacity",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
            </button>
          );
        })}
      </div>

      {caseStudies.map(({ slug, content }) => (
        <div
          key={slug}
          role="tabpanel"
          id={`panel-${slug}`}
          aria-labelledby={`tab-${slug}`}
          className="pt-10"
        >
          <CaseStudy content={content} hidden={slug !== activeSlug} />
        </div>
      ))}
    </div>
  );
}
