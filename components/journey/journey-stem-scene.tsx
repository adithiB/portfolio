"use client";

import { Flower, Flower2, Leaf } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { JourneyNodeKind } from "@/lib/journey";

type Point = { x: number; y: number };
type MilestoneAnchor = Point & { kind: JourneyNodeKind };
type ConnectorAnchor = Point & { virtualIndex: number };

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
/** Index-units of run-up before a flower/leaf's own position that its
 * sprout-in animation starts; the window ends exactly at that position, so
 * it finishes the instant the drawn stem tip reaches it. */
const SPROUT_WINDOW = 0.6;
/** The stem begins this far BELOW the first node's anchor rather than at it,
 * so the line has a clean origin instead of appearing to be drawn out of
 * whatever sits at the root. */
const STEM_START_DROP = 16;
/** How far a leaf's stem-facing edge sits off the stem centerline. Leaves
 * branch sideways; flowers do not — they sit centered ON the line. */
const LEAF_ATTACH_GAP = 5;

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
 * A gentle alternating S-curve through a series of points, in the language
 * of `HeroStem` / `JourneyRail` (`pathLength`-normalized stroke-draw, a
 * curve rather than a straight line). Bow direction alternates per segment
 * so consecutive curves read as one continuous wandering stem rather than a
 * zigzag.
 */
function buildStemPath(points: readonly Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;

  const bowPx = 14;
  let d = `M ${points[0]!.x} ${points[0]!.y}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const dy = p1.y - p0.y;
    const bow = i % 2 === 0 ? bowPx : -bowPx;
    const c1x = p0.x + bow;
    const c1y = p0.y + dy * 0.33;
    const c2x = p1.x - bow;
    const c2y = p0.y + dy * 0.66;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x} ${p1.y}`;
  }

  return d;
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

/** A leaf branches OFF the stem: it is anchored at its stem-facing edge, so
 * the single coordinate that has to touch the line is exact, and the icon
 * unfurls outward from there. */
function leafStyle(x: number, y: number, side: 1 | -1, gap: number) {
  return {
    left: x + side * gap,
    top: y,
    translate: side === 1 ? "0% -50%" : "-100% -50%",
    transformOrigin: side === 1 ? "0% 50%" : "100% 50%",
  } as const;
}

/**
 * Journey Signature layer — spec §9, §11.3, §4, §14. One scroll-coupled
 * growing stem down the timeline: a flower at each main milestone, a small
 * leaf at each between-milestone connector note, the Present bloom opening
 * at the end and the stem turning toward the Future bud.
 *
 * WHY THIS FILE WAS REWRITTEN — the layer hid the thing it measured
 * (session notes, 2026-08-01, stem restoration pass).
 *
 * The previous pass correctly collapsed Journey to one visual layer by
 * setting `data-journey-scene-active` and hiding the Day-4 rail's
 * `.journey-marker` / `.journey-segment` with `display: none`. The result
 * was that BOTH layers vanished, and the reason is a straight causal loop:
 * this scene derived one hundred percent of its geometry from
 * `[data-journey-marker]` via `getBoundingClientRect()` — the exact elements
 * that rule hides. A `display: none` element has no box, so every marker
 * measures `{0, 0, 0, 0}`, and the `ResizeObserver`'s own initial callback
 * (which fires one frame AFTER the flag is set, by design) re-ran
 * `measureLayout()` and collapsed all ten anchors onto a single off-stage
 * point at `(-stageLeft, -stageTop)`. The stem path became a zero-length
 * degenerate curve and every flower stacked on it, outside the visible area.
 * Measured live before the fix: marker rect `[0,0,0,0]`, derived anchor
 * `(-88.3, -426.2)`, radius `0`.
 *
 * The fix is not to un-hide the chips or to add another layer. It is to stop
 * measuring anything that the "scene is active" flag hides. Geometry now
 * comes from `[data-journey-rail]` — the always-present positioned column
 * that OWNS the marker — and the marker's center is derived from it:
 * `.journey-rail` is `inset-block: 0; left: 0; width: var(--journey-marker)`
 * and `.journey-marker` is `top: 0; left: 0` at exactly that same width, so
 * the center is `(rail.left + rail.width / 2, rail.top + rail.width / 2)`
 * by construction rather than by observation. That has a second, unrelated
 * payoff: the rail carries no `transform`, whereas the marker carries the
 * reveal animation's `scale(0.55) rotate(-16deg)` while unrevealed — so the
 * old code was reading a mid-animation bounding box and landing ~4px off
 * even in the frames where it worked at all.
 *
 * Second bug fixed in the same pass: the effect called `applyScrollProgress()`
 * once, inline, at a moment when the component had rendered `null` (the
 * `anchors.length === 0` guard) and therefore had no `<path>` for
 * `stemPathRef` to point at. In development StrictMode's second pass masked
 * this; in production it meant the stem sat at `strokeDashoffset: 1` —
 * present, correct, and completely undrawn — until the visitor's first
 * scroll event. `useEffect` on `[anchors]` below re-applies progress once
 * the refs actually exist.
 *
 * One visual layer, never two, never zero. `data-journey-scene-active` is
 * still set only on the success path, so any init failure leaves the Day-4
 * rail as the only thing drawn, exactly as before Day 5. What changed is
 * that reduced motion is now a success path too: it renders this same stem
 * fully grown and static, with no scroll listener ever attached, instead of
 * bailing out to the Day-4 chips. A reduced-motion visitor gets the same
 * picture as everyone else, just already finished.
 *
 * Additive-layer contract, unchanged:
 *  - Mounts as a sibling inside `[data-journey-stage]`; never touches
 *    milestone markup.
 *  - Entirely `aria-hidden`, `pointer-events: none`, reads positions from
 *    the live DOM, owns no content. The `.journey-marker` / `.journey-segment`
 *    it hides are themselves `aria-hidden` and carry zero accessible
 *    information, so List mode's DOM, headings and keyboard order are
 *    untouched either way.
 *  - Any init failure hides the component (paired with
 *    `SilentErrorBoundary` for render-phase throws).
 *  - No Lenis coupling, no scroll hijacking: the passive `scroll` listener
 *    only ever reads position.
 *
 * Progress model: one continuous index (0 at the root, `n - 1` at the last
 * node) driven by a fixed reading line crossing live rail positions,
 * reparameterized per visual — `continuousIndex / presentIndex` for the main
 * stem, a `SPROUT_WINDOW` ramp ending exactly at each flower's or leaf's own
 * position (milestones use their integer index; connectors use a virtual
 * index interpolated between their flanking milestones, computed once at
 * layout time since it only depends on stage-local geometry, not scroll).
 */
export function JourneyStemScene({ rootId }: { rootId: string }) {
  const [hidden, setHidden] = useState(false);
  const [anchors, setAnchors] = useState<MilestoneAnchor[]>([]);
  const [connectorAnchors, setConnectorAnchors] = useState<ConnectorAnchor[]>([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const railElsRef = useRef<HTMLElement[]>([]);
  const connectorElsRef = useRef<{ el: HTMLElement; ownerIndex: number }[]>([]);
  const presentIndexRef = useRef(-1);
  const budIndexRef = useRef(-1);
  const flowerIndicesRef = useRef<number[]>([]);
  const connectorVirtualIndexRef = useRef<number[]>([]);
  const reducedMotionRef = useRef(false);
  /** The live `applyScrollProgress` closure, so the post-render effect below
   * can re-apply progress once the SVG and icon refs actually exist. */
  const applyRef = useRef<(() => void) | null>(null);

  const stemPathRef = useRef<SVGPathElement | null>(null);
  const turnPathRef = useRef<SVGPathElement | null>(null);
  const flowerRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const connectorLeafRefs = useRef<Array<HTMLSpanElement | null>>([]);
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

      // Connector blocks: nested inside their owning milestone's `<li>`,
      // so `closest("[data-journey-node]")` recovers that milestone's
      // index without needing anything passed down from journey-timeline.
      const connectorEls = Array.from(
        root.querySelectorAll<HTMLElement>("[data-journey-connector]"),
      );
      connectorElsRef.current = connectorEls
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

        const nextConnectorVirtualIndex: number[] = [];
        setConnectorAnchors(
          connectorElsRef.current.map(({ el, ownerIndex }, i) => {
            const r = el.getBoundingClientRect();
            const y = r.top + r.height / 2 - stageRect.top;
            const before = measuredAnchors[ownerIndex]!;
            const after = measuredAnchors[ownerIndex + 1]!;
            const span = after.y - before.y;
            const t = span !== 0 ? clamp01((y - before.y) / span) : 0.5;
            const virtualIndex = ownerIndex + t;
            nextConnectorVirtualIndex[i] = virtualIndex;
            return { x: before.x, y, virtualIndex };
          }),
        );
        connectorVirtualIndexRef.current = nextConnectorVirtualIndex;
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

        connectorVirtualIndexRef.current.forEach((virtualIndex, leafPosition) => {
          const el = connectorLeafRefs.current[leafPosition];
          if (!el || virtualIndex === undefined) return;
          const t = clamp01(
            (continuousIndex - (virtualIndex - SPROUT_WINDOW)) / SPROUT_WINDOW,
          );
          const scale = 0.45 + 0.55 * t;
          const rotate = (1 - t) * -14;
          el.style.opacity = String(t);
          el.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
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
  }, [anchors, connectorAnchors]);

  if (hidden || anchors.length === 0) return null;

  const presentIndex = presentIndexRef.current;
  const budIndex = budIndexRef.current;
  const rootAnchor = anchors[0]!;
  // The stem starts below the first node rather than at it, so the line has
  // a clean origin instead of appearing to sprout out of the milestone.
  const stemPoints: Point[] = [
    { x: rootAnchor.x, y: rootAnchor.y + STEM_START_DROP },
    ...anchors.slice(1, presentIndex + 1),
  ];
  const stemPathD = buildStemPath(stemPoints);
  const turnPathD =
    budIndex > presentIndex
      ? buildStemPath([anchors[presentIndex]!, anchors[budIndex]!])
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
            <Flower size={22} strokeWidth={1.6} />
          </span>
        );
      })}

      {connectorAnchors.map((anchor, leafPosition) => {
        const side: 1 | -1 = leafPosition % 2 === 0 ? -1 : 1;
        return (
          <span
            key={leafPosition}
            ref={(el) => {
              connectorLeafRefs.current[leafPosition] = el;
            }}
            className="absolute text-brand-soft"
            style={{
              ...leafStyle(anchor.x, anchor.y, side, LEAF_ATTACH_GAP),
              opacity: 0,
            }}
          >
            <Leaf size={14} strokeWidth={1.75} />
          </span>
        );
      })}

      {bloomAnchor ? (
        <span
          ref={bloomRef}
          className="absolute text-accent"
          style={{ ...centeredStyle(bloomAnchor.x, bloomAnchor.y), opacity: 0 }}
        >
          <Flower2 size={28} strokeWidth={1.5} />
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
