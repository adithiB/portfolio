"use client";

import { Flower, Flower2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  buildStemSegments,
  leafAngleDeg,
  leafPathData,
  type Point,
  pointAt,
  type StemSegment,
  stemPathData,
  tangentDegAt,
} from "@/components/journey/journey-geometry";
import type { JourneyNodeKind } from "@/lib/journey";

type MilestoneAnchor = Point & { kind: JourneyNodeKind };

/**
 * A leaf resolved to stage coordinates, ready to render. `atIndex` is the
 * point on the scene's continuous progress index at which it finishes
 * unfurling — an interpolated value between the two milestones it sits
 * between.
 */
type LeafPlacement = {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
  readonly atIndex: number;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/**
 * A milestone is "reached" once it crosses this fraction of the viewport
 * height, measured from the top. Deliberately not tied to `JourneyMotion`'s
 * IntersectionObserver threshold — that fires reveal once, this reads a
 * continuous position every frame — but the same rough "most of the way up
 * the screen" feel keeps the stem tip and the List-mode reveal in the same
 * neighbourhood as a visitor scrolls.
 */
const READING_LINE_FRACTION = 0.8;
/** Index-units of run-up before a flower's or leaf's own position that its
 * sprout-in animation starts; the window ends exactly at that position, so
 * it finishes the instant the drawn stem tip reaches it. */
const SPROUT_WINDOW = 0.6;
/** The stem begins this far BELOW the first node's anchor rather than at it,
 * so the line has a clean origin instead of appearing to be drawn out of
 * whatever sits at the root. */
const STEM_START_DROP = 16;
/** Resting fill of a fully-unfurled leaf. Low enough that the leaf still
 *  reads as drawn rather than filled — the site's language is line, not mass. */
const LEAF_FILL_OPACITY = 0.18;
/** Leaf size, in stage px. One size: every leaf marks the same kind of thing
 *  (a single note point), so varying them would imply a hierarchy that isn't
 *  there. */
const LEAF_LENGTH = 22;
const LEAF_HALF_WIDTH = 7;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Eased 0→1 ramp between two edges — used so the bloom opens with a soft
 * finish rather than a linear reveal. */
function smoothstep(value: number, edge0: number, edge1: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * The points the stem is drawn through: every milestone from the root to the
 * Present bloom. The first is dropped below the root anchor so the line has a
 * clean origin instead of appearing to sprout out of the root marker itself.
 */
function stemPointsFrom(anchors: readonly MilestoneAnchor[], presentIndex: number): Point[] {
  const root = anchors[0];
  if (!root) return [];
  return [
    { x: root.x, y: root.y + STEM_START_DROP },
    ...anchors.slice(1, presentIndex + 1).map(({ x, y }) => ({ x, y })),
  ];
}

/** A flower sits ON the stem: its own center is the stem centerline, and it
 * scales/rotates about that same center as it sprouts. */
function centeredStyle(x: number, y: number) {
  return {
    left: x,
    top: y,
    translate: "-50% -50%",
    transformOrigin: "50% 50%",
  } as const;
}

/**
 * Places one leaf per note point, on the stem.
 *
 * The attachment point comes from `pointAt` on the real curve and the
 * rotation from that curve's own tangent, so a leaf grows out of the line at
 * the angle the line is actually travelling. Sides alternate so the stem
 * reads as a plant rather than a comb.
 *
 * This is also a correctness fix, not only a visual one. The previous version
 * placed its marks at the milestone column's x coordinate — but the stem bows
 * up to 14px away from that column between anchors, so a mark attached to a
 * point the drawn stem does not pass through (measured: 18.9 vs 16 at one
 * real position).
 */
function placeLeaves(
  segments: readonly StemSegment[],
  notes: readonly { virtualIndex: number }[],
): LeafPlacement[] {
  const placements: LeafPlacement[] = [];

  notes.forEach(({ virtualIndex }, ordinal) => {
    // `virtualIndex` is `ownerIndex + t` by construction, so its integer part
    // selects the segment and its fraction is the position along it.
    const segmentIndex = Math.floor(virtualIndex);
    const segment = segments[segmentIndex];
    if (!segment) return;

    const t = clamp01(virtualIndex - segmentIndex);
    const point = pointAt(segment, t);
    const side: 1 | -1 = ordinal % 2 === 0 ? 1 : -1;

    placements.push({
      key: `note-${ordinal}`,
      x: point.x,
      y: point.y,
      angleDeg: leafAngleDeg(tangentDegAt(segment, t), side),
      atIndex: virtualIndex,
    });
  });

  return placements;
}

/**
 * Journey Signature layer — spec §9, §11.3, §4, §14. One scroll-coupled
 * growing stem down the timeline: a flower at each milestone, a leaf
 * unfurling at each individual note point between them, the Present bloom
 * opening at the end and the stem turning toward the Future bud.
 *
 * WHY THE LEAVES CHANGED — they were stickers (design review, 2026-08-02).
 *
 * The between-milestone marks used to be Lucide `<Leaf>` icons in absolutely
 * positioned HTML `<span>`s sitting on top of the SVG: a rounded icon-font
 * glyph next to a hand-drawn Bézier, in a different element tree, in a
 * different coordinate system, offset a fixed 5px from a centerline the stem
 * does not actually follow between anchors. That is why they read as applied
 * rather than grown.
 *
 * Leaves are now real paths INSIDE the stem's own `<svg>`, attached at a
 * point taken from the curve itself and rotated by that curve's own tangent
 * (`journey-geometry.ts`, which is split out precisely so that geometry can
 * be checked with numbers — this scene cannot be screenshotted in the
 * verification harness, see docs/known-issues.md).
 *
 * The animation carries the metaphor: a leaf is no longer faded and scaled
 * into place, it is stroke-drawn from its base outward, base being exactly
 * where it meets the stem — so as the stem tip passes, each leaf draws itself
 * out of the line. Same `pathLength`-normalized dash technique as the stem,
 * HeroPortrait and JourneyRail; one pen, not four.
 *
 * There is now one leaf per NOTE POINT rather than one per connector block,
 * and the block's bordered card is gone (`journey-timeline.tsx`). A boxed
 * list between two milestones read as a widget parked beside the stem; a run
 * of individually-leafed points reads as the stem staying alive between
 * milestones, which is what the section is for.
 *
 * Milestones keep their flowers, and the Present bloom is drawn markedly
 * larger than the rest so the end of the stem still lands as a payoff rather
 * than as one more identical mark.
 *
 * WHY THIS FILE WAS REWRITTEN ONCE BEFORE — the layer hid the thing it
 * measured (session notes, 2026-08-01, stem restoration pass).
 *
 * That pass collapsed Journey to one visual layer by setting
 * `data-journey-scene-active` and hiding the Day-4 rail's `.journey-marker` /
 * `.journey-segment` with `display: none` — and BOTH layers vanished, via a
 * straight causal loop: this scene derived all its geometry from
 * `[data-journey-marker]` via `getBoundingClientRect()`, the exact elements
 * that rule hides. A `display: none` element has no box, so every marker
 * measured `{0,0,0,0}` and the `ResizeObserver`'s own initial callback
 * collapsed all ten anchors onto a single off-stage point. Measured live
 * before the fix: marker rect `[0,0,0,0]`, derived anchor `(-88.3, -426.2)`.
 *
 * The fix was to stop measuring anything the flag hides. Geometry comes from
 * `[data-journey-rail]` — the always-present positioned column that OWNS the
 * marker — and the marker's centre is derived from it by construction:
 * `.journey-rail` is `inset-block: 0; left: 0; width: var(--journey-marker)`
 * and `.journey-marker` is `top: 0; left: 0` at that same width, so the centre
 * is `(rail.left + rail.width / 2, rail.top + rail.width / 2)`. Second payoff:
 * the rail carries no `transform`, whereas the marker carries the reveal
 * animation's `scale(0.55) rotate(-16deg)` while unrevealed, so the old code
 * was reading a mid-animation box and landing ~4px off even when it worked.
 *
 * One visual layer, never two, never zero. `data-journey-scene-active` is set
 * only on the success path, so any init failure leaves the Day-4 rail as the
 * only thing drawn. Reduced motion is a success path too: it renders this same
 * stem fully grown and static, with no scroll listener ever attached.
 *
 * Additive-layer contract, unchanged:
 *  - Mounts as a sibling inside `[data-journey-stage]`; never touches
 *    milestone markup.
 *  - Entirely `aria-hidden`, `pointer-events: none`, reads positions from
 *    the live DOM, owns no content.
 *  - Any init failure hides the component (paired with `SilentErrorBoundary`
 *    for render-phase throws).
 *  - No Lenis coupling, no scroll hijacking: the passive `scroll` listener
 *    only ever reads position.
 *
 * Progress model: one continuous index (0 at the root, `n - 1` at the last
 * node) driven by a fixed reading line crossing live rail positions,
 * reparameterized per visual — `continuousIndex / presentIndex` for the main
 * stem, a `SPROUT_WINDOW` ramp ending exactly at each mark's own position
 * (milestones use their integer index; note leaves use a virtual index
 * interpolated between their flanking milestones, computed at layout time
 * since it only depends on stage-local geometry, not scroll).
 */
export function JourneyStemScene({ rootId }: { rootId: string }) {
  const [hidden, setHidden] = useState(false);
  const [anchors, setAnchors] = useState<MilestoneAnchor[]>([]);
  const [leaves, setLeaves] = useState<LeafPlacement[]>([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const railElsRef = useRef<HTMLElement[]>([]);
  const noteElsRef = useRef<{ el: HTMLElement; ownerIndex: number }[]>([]);
  const presentIndexRef = useRef(-1);
  const budIndexRef = useRef(-1);
  const flowerIndicesRef = useRef<number[]>([]);
  const reducedMotionRef = useRef(false);
  /** The live `applyScrollProgress` closure, so the post-render effect below
   * can re-apply progress once the SVG and icon refs actually exist. */
  const applyRef = useRef<(() => void) | null>(null);

  const stemPathRef = useRef<SVGPathElement | null>(null);
  const turnPathRef = useRef<SVGPathElement | null>(null);
  const flowerRefs = useRef<Array<HTMLSpanElement | null>>([]);
  /** Keyed rather than positional: the leaf count changes with the measured
   *  note list, and a positional array would silently re-associate refs. */
  const leafRefs = useRef<Map<string, SVGPathElement>>(new Map());
  /** What the per-frame closure reads — it captures its own scope at creation
   *  and never sees a `setLeaves` update. */
  const leafPlacementsRef = useRef<LeafPlacement[]>([]);
  const bloomRef = useRef<HTMLSpanElement | null>(null);
  const budRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    try {
      const reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches;
      reducedMotionRef.current = reduced;

      const root = document.getElementById(rootId);
      const stage = root?.closest<HTMLElement>("[data-journey-stage]") ?? null;
      if (!root || !stage) {
        setHidden(true);
        return;
      }

      const nodeEls = Array.from(
        root.querySelectorAll<HTMLElement>("[data-journey-node]"),
      );
      // The rail, NOT the marker: the marker is what this scene hides, and a
      // hidden element cannot be measured. See the module doc.
      const railEls = nodeEls.map((node) =>
        node.querySelector<HTMLElement>("[data-journey-rail]"),
      );

      if (nodeEls.length === 0 || railEls.some((el) => el === null)) {
        setHidden(true);
        return;
      }

      railElsRef.current = railEls as HTMLElement[];
      const kinds = nodeEls.map(
        (node) => node.dataset.journeyNode as JourneyNodeKind,
      );
      presentIndexRef.current = kinds.indexOf("bloom");
      flowerIndicesRef.current = kinds
        .map((kind, index) => (kind === "leaf" ? index : -1))
        .filter((index) => index !== -1);

      if (presentIndexRef.current <= 0) {
        // No bloom node, or it's the very first node — the stem has
        // nothing meaningful to grow toward. Degrade to absent rather than
        // divide by zero or draw a stem to nowhere.
        setHidden(true);
        return;
      }

      const lastIndex = kinds.length - 1;
      budIndexRef.current =
        kinds[lastIndex] === "bud" && lastIndex > presentIndexRef.current
          ? lastIndex
          : -1;

      // Individual note points, not the connector block: each one is nested
      // inside its owning milestone's `<li>`, so `closest("[data-journey-node]")`
      // recovers that milestone's index without anything being passed down
      // from journey-timeline.
      const noteEls = Array.from(
        root.querySelectorAll<HTMLElement>("[data-journey-note]"),
      );
      noteElsRef.current = noteEls
        .map((el) => {
          const owner = el.closest<HTMLElement>("[data-journey-node]");
          const ownerIndex = owner ? Number(owner.dataset.journeyIndex) : NaN;
          return { el, ownerIndex };
        })
        .filter(
          ({ ownerIndex }) => Number.isFinite(ownerIndex) && ownerIndex < lastIndex,
        );

      /** Centre of the (possibly hidden) marker chip, derived from the rail
       * column that always has a box. `width` is used for the vertical term
       * too because the marker is square and pinned to the rail's top. */
      const markerCentreY = (rect: DOMRect) => rect.top + rect.width / 2;

      const measureLayout = () => {
        const stageRect = stage.getBoundingClientRect();
        setStageSize({ width: stageRect.width, height: stageRect.height });

        const measuredAnchors = railElsRef.current.map((el, index) => {
          const r = el.getBoundingClientRect();
          return {
            x: r.left + r.width / 2 - stageRect.left,
            y: markerCentreY(r) - stageRect.top,
            kind: kinds[index]!,
          };
        });
        setAnchors(measuredAnchors);

        // A note point has no anchor of its own — its position along the stem
        // is a fraction between the two milestones flanking it. Only the
        // fraction is needed here; `placeLeaves` turns it into a real point
        // on the curve.
        const notes = noteElsRef.current.map(({ el, ownerIndex }) => {
          const r = el.getBoundingClientRect();
          const y = r.top + r.height / 2 - stageRect.top;
          const before = measuredAnchors[ownerIndex]!;
          const after = measuredAnchors[ownerIndex + 1]!;
          const span = after.y - before.y;
          const t = span !== 0 ? clamp01((y - before.y) / span) : 0.5;
          return { virtualIndex: ownerIndex + t };
        });

        const placements = placeLeaves(
          buildStemSegments(stemPointsFrom(measuredAnchors, presentIndexRef.current)),
          notes,
        );
        leafPlacementsRef.current = placements;
        setLeaves(placements);
      };

      const applyScrollProgress = () => {
        const rails = railElsRef.current;
        const presentIndex = presentIndexRef.current;
        if (!rails.length || presentIndex <= 0) return;

        let continuousIndex: number;
        if (reducedMotionRef.current) {
          // Reduced motion: the stem is simply already grown. No reading
          // line, no scroll coupling — the same picture, finished.
          continuousIndex = rails.length - 1;
        } else {
          const readingLineY = window.innerHeight * READING_LINE_FRACTION;
          const ys = rails.map((el) => markerCentreY(el.getBoundingClientRect()));

          let passed = -1;
          for (let i = 0; i < ys.length; i++) {
            if (ys[i]! <= readingLineY) passed = i;
          }

          if (passed === -1) {
            continuousIndex = 0;
          } else if (passed >= ys.length - 1) {
            continuousIndex = ys.length - 1;
          } else {
            const span = ys[passed + 1]! - ys[passed]!;
            const t = span !== 0 ? (readingLineY - ys[passed]!) / span : 0;
            continuousIndex = passed + clamp01(t);
          }
        }

        const stemProgress = clamp01(continuousIndex / presentIndex);

        if (stemPathRef.current) {
          stemPathRef.current.style.strokeDashoffset = String(1 - stemProgress);
        }

        flowerIndicesRef.current.forEach((nodeIndex, flowerPosition) => {
          const el = flowerRefs.current[flowerPosition];
          if (!el) return;
          const t = clamp01(
            (continuousIndex - (nodeIndex - SPROUT_WINDOW)) / SPROUT_WINDOW,
          );
          const scale = 0.5 + 0.5 * t;
          const rotate = (1 - t) * -18;
          el.style.opacity = String(t);
          el.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
        });

        // A leaf DRAWS rather than fades: the dash offset runs its outline
        // from base (on the stem) to tip, so it unfurls out of the line as
        // the stem tip reaches it. The fill follows the same ramp so the
        // leaf body fills in behind its own outline.
        leafPlacementsRef.current.forEach(({ key, atIndex }) => {
          const el = leafRefs.current.get(key);
          if (!el) return;
          const t = clamp01(
            (continuousIndex - (atIndex - SPROUT_WINDOW)) / SPROUT_WINDOW,
          );
          el.style.strokeDashoffset = String(1 - t);
          el.style.fillOpacity = String(t * LEAF_FILL_OPACITY);
        });

        const bloomOpen = smoothstep(stemProgress, 0.8, 1);
        if (bloomRef.current) {
          const scale = 0.4 + 0.6 * bloomOpen;
          const rotate = (1 - bloomOpen) * -30;
          bloomRef.current.style.opacity = String(bloomOpen);
          bloomRef.current.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
        }

        const budIndex = budIndexRef.current;
        if (budIndex > presentIndex) {
          const turnProgress = clamp01(
            (continuousIndex - presentIndex) / (budIndex - presentIndex),
          );
          if (turnPathRef.current) {
            turnPathRef.current.style.strokeDashoffset = String(1 - turnProgress);
          }
          if (budRef.current) {
            const scale = 0.5 + 0.5 * turnProgress;
            budRef.current.style.opacity = String(turnProgress);
            budRef.current.style.transform = `scale(${scale})`;
            budRef.current.classList.toggle(
              "journey-scene-bud--active",
              !reducedMotionRef.current && turnProgress >= 0.98,
            );
          }
        }
      };

      applyRef.current = applyScrollProgress;
      measureLayout();
      // Deliberately NOT applying progress here: the component is still
      // rendering `null` at this point (no anchors yet), so every ref above
      // is null and every write would go nowhere. The `[anchors]` effect
      // below is what actually draws the first frame.

      // Signals to CSS that this scene is drawing, so the Day-4 rail's own
      // marker chips and connector line can be hidden rather than painted
      // twice. Set only once initialization has actually succeeded (every
      // early `return` above skips it), so any init failure leaves the flag
      // absent and the Day-4 visuals as the only thing drawn. Nothing this
      // scene MEASURES is behind this flag any more — that coupling is the
      // bug this file was rewritten to remove.
      stage.setAttribute("data-journey-scene-active", "");

      let scheduled = false;
      const requestUpdate = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          applyScrollProgress();
        });
      };

      // Reduced motion still re-measures on resize — that is layout
      // correctness, not motion — but never listens to scroll at all.
      if (!reduced) {
        window.addEventListener("scroll", requestUpdate, { passive: true });
      }

      const resizeObserver = new ResizeObserver(() => {
        measureLayout();
        requestUpdate();
      });
      resizeObserver.observe(stage);

      return () => {
        window.removeEventListener("scroll", requestUpdate);
        resizeObserver.disconnect();
        applyRef.current = null;
        stage.removeAttribute("data-journey-scene-active");
      };
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[journey-stem-scene] disabled after init error:", error);
      }
      setHidden(true);
      return;
    }
  }, [rootId]);

  // Draws the first frame. Refs to the `<path>`s and icon `<span>`s only
  // exist after the render that `measureLayout`'s `setAnchors` triggers, so
  // progress has to be applied here rather than inside the effect above —
  // otherwise the stem stays at `strokeDashoffset: 1` until a scroll event
  // happens to arrive, which on a short viewport may be never.
  useEffect(() => {
    applyRef.current?.();
  }, [anchors, leaves]);

  if (hidden || anchors.length === 0) return null;

  const presentIndex = presentIndexRef.current;
  const budIndex = budIndexRef.current;
  const stemPoints = stemPointsFrom(anchors, presentIndex);
  const stemPathD = stemPathData(buildStemSegments(stemPoints), stemPoints[0]);
  const turnPathD =
    budIndex > presentIndex
      ? stemPathData(buildStemSegments([anchors[presentIndex]!, anchors[budIndex]!]))
      : "";
  const bloomAnchor = anchors[presentIndex];
  const budAnchor = budIndex > presentIndex ? anchors[budIndex] : null;

  return (
    <div
      aria-hidden="true"
      data-journey-scene
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${Math.max(stageSize.width, 1)} ${Math.max(stageSize.height, 1)}`}
        fill="none"
      >
        <path
          ref={stemPathRef}
          d={stemPathD}
          pathLength={1}
          stroke="var(--brand)"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
        />

        {/* Leaves live in the stem's own <svg>, in the stem's own coordinate
            system, stroked in the stem's own colour — that is what makes them
            part of the drawing rather than icons laid over it. */}
        {leaves.map((leaf) => (
          <path
            key={leaf.key}
            ref={(el) => {
              if (el) leafRefs.current.set(leaf.key, el);
              else leafRefs.current.delete(leaf.key);
            }}
            d={leafPathData(LEAF_LENGTH, LEAF_HALF_WIDTH)}
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angleDeg})`}
            pathLength={1}
            stroke="var(--brand-soft)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="var(--brand-soft)"
            style={{ strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 }}
          />
        ))}

        {turnPathD ? (
          <path
            ref={turnPathRef}
            d={turnPathD}
            pathLength={1}
            stroke="var(--brand)"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
          />
        ) : null}
      </svg>

      {flowerIndicesRef.current.map((nodeIndex, flowerPosition) => {
        const anchor = anchors[nodeIndex]!;
        return (
          <span
            key={nodeIndex}
            ref={(el) => {
              flowerRefs.current[flowerPosition] = el;
            }}
            className="absolute text-brand"
            style={{ ...centeredStyle(anchor.x, anchor.y), opacity: 0 }}
          >
            <Flower size={20} strokeWidth={1.6} />
          </span>
        );
      })}

      {/* Markedly larger than the milestone flowers above (34 vs 20) and in
          --accent rather than --brand: the Present node is what the whole
          stem grows toward, so it has to land as an arrival rather than as
          one more mark of the same weight. */}
      {bloomAnchor ? (
        <span
          ref={bloomRef}
          className="absolute text-accent"
          style={{ ...centeredStyle(bloomAnchor.x, bloomAnchor.y), opacity: 0 }}
        >
          <Flower2 size={34} strokeWidth={1.5} />
        </span>
      ) : null}

      {budAnchor ? (
        <span
          ref={budRef}
          className="absolute text-highlight"
          style={{ ...centeredStyle(budAnchor.x, budAnchor.y), opacity: 0 }}
        >
          <Flower size={18} strokeWidth={1.5} />
        </span>
      ) : null}
    </div>
  );
}
