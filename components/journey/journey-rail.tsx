import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";
import type { JourneyNodeKind } from "@/lib/journey";

/**
 * The decorative half of one journey milestone - spec §4 ("minimal
 * single-line botanical marks", "one thin curved line (a stem)") and §11.3.
 *
 * Entirely `aria-hidden`: the stem, the leaf, and the icon carry no
 * information the milestone's own heading and prose don't already carry
 * (spec §14 - the canvas/illustration is never a required channel). A screen
 * reader hears the story and skips the drawing.
 *
 * Geometry note. The stem is drawn per-milestone rather than as one long
 * path down the page, so nothing has to be measured: each segment runs from
 * this milestone's marker to the next one's, stretching with whatever height
 * the content happens to be. `preserveAspectRatio="none"` is what lets it
 * stretch; `vector-effect="non-scaling-stroke"` is what stops the stroke
 * from being stretched with it. `pathLength={1}` normalizes the draw-in so
 * the dash math doesn't depend on the segment's real length - the same trick
 * `HeroPortrait` and the stem scene both use.
 */

const MARKER_STYLES: Record<JourneyNodeKind, string> = {
  // Seed - where the stem comes out of the ground.
  root: "rounded-full border-brand-soft bg-brand-soft/20 text-brand",
  // Leaf - the CSS leaf shape (points at top-right and bottom-left).
  leaf: "rounded-tl-full rounded-br-full border-brand-soft/70 bg-surface text-brand",
  // Bloom - the one "current" node; --accent is the ~10% highlight (§5).
  bloom: "rounded-full border-accent/60 bg-accent-tint text-accent",
  // Bud - --highlight's single site-wide placement (§5: "the what's-next node").
  bud: "rounded-full border-highlight/60 bg-highlight/10 text-highlight",
};

export function JourneyRail({
  kind,
  icon: Icon,
  hasSegment,
}: {
  kind: JourneyNodeKind;
  icon: LucideIcon;
  /** False on the last milestone - the stem ends at the bud, it doesn't run past it. */
  hasSegment: boolean;
}) {
  return (
    <span aria-hidden="true" data-journey-rail className="journey-rail">
      {hasSegment ? (
        // The wrapper is not decoration - it is what makes the segment
        // stretch. An SVG is a replaced element, so `height: auto` resolves
        // from its intrinsic aspect ratio and quietly ignores `bottom`;
        // positioning it directly left every segment 64px short of the next
        // marker (measured, not guessed). A plain element resolves auto
        // height from top/bottom the way we want, and the SVG fills it.
        <span data-journey-segment className="journey-segment">
          <svg
            className="block h-full w-full"
            viewBox="0 0 24 100"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              pathLength={1}
              d="M12 0 C 17.5 24, 6.5 62, 12 100"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
      ) : null}

      <span
        data-journey-marker
        className={cn("journey-marker border", MARKER_STYLES[kind])}
      >
        {kind === "bud" ? (
          // The bud's slow glow - the one thing on this page that keeps
          // moving after it has arrived. Killed under reduced motion in
          // globals.css, not here.
          <span className="journey-bud-glow" />
        ) : null}
        <Icon className="relative size-3.5 sm:size-4" strokeWidth={1.75} />
      </span>
    </span>
  );
}
