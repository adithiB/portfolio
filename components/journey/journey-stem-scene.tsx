"use client";

import { Flower, Flower2, Leaf } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { JourneyNodeKind } from "@/lib/journey";

type Point = { x: number; y: number };
type Anchor = Point & { kind: JourneyNodeKind };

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
/**
 * How many index-units before a leaf's own marker its sprout-in begins —
 * Rung 2 (session notes, 2026-08-01): "keyed to the stem passing its
 * marker." The window ends exactly at the leaf's index, so it finishes
 * sprouting the instant the drawn stem tip reaches it.
 */
const LEAF_SPROUT_WINDOW = 0.6;
/** Sideways offset for a sprouting leaf, alternating by node index so it
 * reads as branching off the stem rather than sitting on top of the
 * Day-4 marker icon already occupying that exact point. */
const LEAF_OFFSET_X = 15;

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

/**
 * Journey Signature layer — spec §9, §11.3, §4, §14. The scroll-coupled
 * growing stem: RUNGS 1–3 of the Day-5 cut ladder (session notes,
 * 2026-08-01) — the main stem draw, leaves sprouting off it as the drawn
 * tip passes each `leaf`-kind milestone, the Present bloom opening, and a
 * short second stem segment that turns toward the final `bud`-kind
 * milestone rather than the drawing simply stopping at Present.
 *
 * Additive-layer contract, non-negotiable:
 *  - Mounts as a sibling inside `[data-journey-stage]` (see
 *    `journey-timeline.tsx`). Never touches milestone markup.
 *  - Entirely `aria-hidden`, `pointer-events: none`. It reads
 *    `[data-journey-marker]` positions from the live DOM; it does not own
 *    content, and content has no dependency on it.
 *  - `prefers-reduced-motion` → renders nothing at all (checked before any
 *    DOM query below, so no listener is ever attached). The Day-4 reveal is
 *    what a reduced-motion visitor sees; there is no static fallback
 *    drawing to keep in sync, which is the simplest way to guarantee it
 *    never drifts from that rule.
 *  - Any failure during init is caught and the component hides itself
 *    (paired with `SilentErrorBoundary` for render-phase throws).
 *  - No Lenis coupling, no scroll hijacking: a passive `scroll` listener
 *    only ever reads position, never calls `scrollTo`.
 *
 * Progress model. The stem's growth is driven by one number: how far a
 * fixed "reading line" (80% down the viewport) has travelled through the
 * ordered list of milestone markers, expressed as a continuous index
 * (e.g. 2.4 == 40% of the way from marker 2 to marker 3). That one number
 * is reparameterized for each visual: `continuousIndex / presentIndex`
 * for the main stem (so it reaches 1 exactly at the Present/bloom node,
 * per Rung 1's "reaches full height at Present"), leaving room for a
 * `presentIndex..lastIndex` remainder later for the bud (Rung 3).
 *
 * Marker layout (x, y in `[data-journey-stage]`-local pixels) is read once
 * on mount and on resize — it does not change between those events, since
 * `getBoundingClientRect()` on both the marker and its stage move together
 * during a scroll and cancel out. Only the reading-line comparison, which
 * is deliberately left in raw viewport coordinates, needs a fresh read on
 * every scroll frame. That split is what keeps this to one passive
 * listener + rAF loop rather than a full remeasure per frame.
 */
export function JourneyStemScene({ rootId }: { rootId: string }) {
  const [hidden, setHidden] = useState(false);
  const [anchors, setAnchors] = useState<Anchor[]>([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const markerElsRef = useRef<HTMLElement[]>([]);
  const presentIndexRef = useRef(-1);
  const budIndexRef = useRef(-1);
  const leafIndicesRef = useRef<number[]>([]);
  const stemPathRef = useRef<SVGPathElement | null>(null);
  const turnPathRef = useRef<SVGPathElement | null>(null);
  const leafRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const bloomRef = useRef<HTMLSpanElement | null>(null);
  const budRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    try {
      if (window.matchMedia(REDUCED_MOTION_QUERY).matches) {
        return;
      }

      const root = document.getElementById(rootId);
      const stage = root?.closest<HTMLElement>("[data-journey-stage]") ?? null;
      if (!root || !stage) {
        setHidden(true);
        return;
      }

      const nodeEls = Array.from(
        root.querySelectorAll<HTMLElement>("[data-journey-node]"),
      );
      const markerEls = nodeEls.map((node) =>
        node.querySelector<HTMLElement>("[data-journey-marker]"),
      );

      if (nodeEls.length === 0 || markerEls.some((el) => el === null)) {
        setHidden(true);
        return;
      }

      markerElsRef.current = markerEls as HTMLElement[];
      const kinds = nodeEls.map(
        (node) => node.dataset.journeyNode as JourneyNodeKind,
      );
      presentIndexRef.current = kinds.indexOf("bloom");
      leafIndicesRef.current = kinds
        .map((kind, index) => (kind === "leaf" ? index : -1))
        .filter((index) => index !== -1);

      if (presentIndexRef.current <= 0) {
        // No bloom node, or it's the very first node — the stem has
        // nothing meaningful to grow toward. Degrade to absent rather than
        // divide by zero or draw a stem to nowhere.
        setHidden(true);
        return;
      }

      // The bud only gets its own "turn" treatment when it is the very
      // last milestone, after Present — matching the content's actual
      // shape (lib/journey.ts's "whats-next" bud follows "present"
      // directly) without hardcoding that assumption. Any other layout
      // just means Rung 3's bud/turn segment quietly doesn't render; the
      // main stem and leaves are unaffected.
      const lastIndex = kinds.length - 1;
      budIndexRef.current =
        kinds[lastIndex] === "bud" && lastIndex > presentIndexRef.current
          ? lastIndex
          : -1;

      const measureLayout = () => {
        const stageRect = stage.getBoundingClientRect();
        setStageSize({ width: stageRect.width, height: stageRect.height });
        setAnchors(
          markerElsRef.current.map((el, index) => {
            const r = el.getBoundingClientRect();
            return {
              x: r.left + r.width / 2 - stageRect.left,
              y: r.top + r.height / 2 - stageRect.top,
              kind: kinds[index]!,
            };
          }),
        );
      };

      const applyScrollProgress = () => {
        const markers = markerElsRef.current;
        const presentIndex = presentIndexRef.current;
        if (!markers.length || presentIndex <= 0) return;

        const readingLineY = window.innerHeight * READING_LINE_FRACTION;
        const ys = markers.map(
          (el) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2,
        );

        let passed = -1;
        for (let i = 0; i < ys.length; i++) {
          if (ys[i]! <= readingLineY) passed = i;
        }

        let continuousIndex: number;
        if (passed === -1) {
          continuousIndex = 0;
        } else if (passed >= ys.length - 1) {
          continuousIndex = ys.length - 1;
        } else {
          const span = ys[passed + 1]! - ys[passed]!;
          const t = span !== 0 ? (readingLineY - ys[passed]!) / span : 0;
          continuousIndex = passed + clamp01(t);
        }

        const stemProgress = clamp01(continuousIndex / presentIndex);

        if (stemPathRef.current) {
          stemPathRef.current.style.strokeDashoffset = String(1 - stemProgress);
        }

        leafIndicesRef.current.forEach((nodeIndex, leafPosition) => {
          const el = leafRefs.current[leafPosition];
          if (!el) return;
          const t = clamp01(
            (continuousIndex - (nodeIndex - LEAF_SPROUT_WINDOW)) / LEAF_SPROUT_WINDOW,
          );
          const scale = 0.5 + 0.5 * t;
          const rotate = (1 - t) * -18;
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
              turnProgress >= 0.98,
            );
          }
        }
      };

      measureLayout();
      applyScrollProgress();

      let scheduled = false;
      const requestUpdate = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          applyScrollProgress();
        });
      };

      window.addEventListener("scroll", requestUpdate, { passive: true });

      const resizeObserver = new ResizeObserver(() => {
        measureLayout();
        requestUpdate();
      });
      resizeObserver.observe(stage);

      return () => {
        window.removeEventListener("scroll", requestUpdate);
        resizeObserver.disconnect();
      };
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[journey-stem-scene] disabled after init error:", error);
      }
      setHidden(true);
      return;
    }
  }, [rootId]);

  if (hidden || anchors.length === 0) return null;

  const presentIndex = presentIndexRef.current;
  const budIndex = budIndexRef.current;
  const stemPoints = anchors.slice(0, presentIndex + 1);
  const stemPathD = buildStemPath(stemPoints);
  const turnPathD =
    budIndex > presentIndex
      ? buildStemPath([anchors[presentIndex]!, anchors[budIndex]!])
      : "";
  const leafAnchors = leafIndicesRef.current.map((nodeIndex) => ({
    nodeIndex,
    anchor: anchors[nodeIndex]!,
  }));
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

      {leafAnchors.map(({ nodeIndex, anchor }, leafPosition) => {
        const side = nodeIndex % 2 === 0 ? 1 : -1;
        return (
          <span
            key={nodeIndex}
            ref={(el) => {
              leafRefs.current[leafPosition] = el;
            }}
            className="absolute text-brand-soft"
            style={{
              left: anchor.x + side * LEAF_OFFSET_X,
              top: anchor.y,
              transform: "scale(0.5) rotate(-18deg)",
              transformOrigin: "50% 50%",
              opacity: 0,
              translate: "-50% -50%",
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
          style={{
            left: bloomAnchor.x,
            top: bloomAnchor.y,
            transform: "scale(0.4) rotate(-30deg)",
            transformOrigin: "50% 50%",
            opacity: 0,
            translate: "-50% -50%",
          }}
        >
          <Flower2 size={26} strokeWidth={1.5} />
        </span>
      ) : null}

      {budAnchor ? (
        <span
          ref={budRef}
          className="absolute text-highlight"
          style={{
            left: budAnchor.x,
            top: budAnchor.y,
            transform: "scale(0.5)",
            transformOrigin: "50% 50%",
            opacity: 0,
            translate: "-50% -50%",
          }}
        >
          <Flower size={18} strokeWidth={1.5} />
        </span>
      ) : null}
    </div>
  );
}
