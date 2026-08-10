"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/**
 * Easing + duration lab - spec §11.4, same rule as the other two toys: this is
 * a mechanism this site actually runs, not a generic demo.
 *
 * It reads `--ease-standard` / `--ease-exit` and the four `--duration-*` values
 * live from `:root` (tokens.css), parses the `cubic-bezier()` string, and both
 * plots and *runs* the real curve. So this can't drift from tokens.css any more
 * than the contrast lab can drift from the palette - same reason, same
 * `getComputedStyle` approach rather than a duplicated table.
 *
 * The point it exists to make is spec §4's "growth, never a bounce": every
 * shipped curve decelerates into its target and none has a control point above
 * y = 1. The rejected overshoot curve is plotted alongside them precisely so
 * that claim is visible rather than asserted - you can see its handle sit above
 * the unit box and see the dot pass its target and come back.
 *
 * Unlike the contrast lab, no MutationObserver on `data-theme`: duration and
 * easing are declared outside both theme blocks in tokens.css (they're
 * theme-independent by design), so a theme flip cannot change these numbers.
 * Colours here are Tailwind token utilities, which re-resolve on their own.
 */

type Bezier = readonly [number, number, number, number];

type CurveDef = {
  readonly id: string;
  readonly label: string;
  /** Read live from `:root` when this curve is one of the site's own tokens. */
  readonly token?: string;
  /** Only reached if the token is removed from tokens.css - kept in sync by hand. */
  readonly fallback: Bezier;
  readonly note: string;
  /** Whether this site actually uses the curve. The two that don't are styled apart deliberately - the plot is an argument, and the reader should be able to see which side each line is on. */
  readonly shipped: boolean;
};

const CURVES: readonly CurveDef[] = [
  {
    id: "standard",
    label: "--ease-standard",
    token: "--ease-standard",
    fallback: [0.22, 1, 0.36, 1],
    note: "The site default. It moves quickly toward its destination, reaching 76% after a quarter of the duration and 96% halfway through, then settles into place. That’s why a hover lift feels like it arrives rather than slides.",
    shipped: true,
  },
  {
    id: "exit",
    label: "--ease-exit",
    token: "--ease-exit",
    fallback: [0.4, 0, 0.6, 1],
    note: "Symmetric ease-in-out, for things leaving. It starts slowly, which is wrong for an arrival and right for a departure.",
    shipped: true,
  },
  {
    id: "native",
    label: "ease (browser default)",
    fallback: [0.25, 0.1, 0.25, 1],
    note: "Not a token - this is what CSS gives you when no timing function is named, and tokens.css records that 41 elements on this site were silently running it before the motion pass. It eases in as well as out, so it leaves slowly and then arrives abruptly; --ease-standard is ahead of it for the entire middle of the clock.",
    shipped: false,
  },
  {
    id: "linear",
    label: "linear",
    fallback: [0, 0, 1, 1],
    note: "The reference line. Used deliberately in exactly one place - the hero portrait's 99 strokes, where an eased curve per stroke would make one continuous pen lurch and stall 99 times.",
    shipped: true,
  },
  {
    id: "overshoot",
    label: "overshoot (rejected)",
    fallback: [0.34, 1.56, 0.64, 1],
    note: "Not in tokens.css, and this toy is the argument for why. Its second control point sits at y = 1.56, so the value overshoots its target and springs back - a bounce. Spec §4 is growth, never a bounce.",
    shipped: false,
  },
];

type DurationDef = { readonly token: string; readonly label: string; readonly fallbackMs: number };

const DURATIONS: readonly DurationDef[] = [
  { token: "--duration-fast", label: "fast", fallbackMs: 150 },
  { token: "--duration-base", label: "base", fallbackMs: 220 },
  { token: "--duration-slow", label: "slow", fallbackMs: 400 },
  { token: "--duration-reveal", label: "reveal", fallbackMs: 700 },
];

function parseCubicBezier(raw: string): Bezier | null {
  const match =
    /^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/.exec(
      raw.trim(),
    );
  if (!match) return null;
  const values = match.slice(1, 5).map(Number);
  return values.some(Number.isNaN) ? null : (values as unknown as Bezier);
}

function parseDurationMs(raw: string): number | null {
  const value = raw.trim();
  const ms = /^(-?[\d.]+)ms$/.exec(value);
  if (ms) return Number(ms[1]);
  const s = /^(-?[\d.]+)s$/.exec(value);
  if (s) return Number(s[1]) * 1000;
  return null;
}

/** One axis of a cubic Bézier whose first and last control points are pinned at 0 and 1 - which is what a CSS `cubic-bezier()` is. */
function axisAt(c1: number, c2: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t;
}

/**
 * Value of the curve at a given *progress along the clock* - not at parameter
 * t. This distinction is the whole reason easing needs solving rather than just
 * evaluating: CSS gives you x (elapsed / duration) and wants y, but the curve is
 * parameterised by t, and x(t) ≠ t. Bisection rather than Newton–Raphson
 * because CSS constrains x₁ and x₂ to [0, 1], which makes x(t) monotonic, so
 * bisection always converges - 24 halvings is well past float precision here and
 * costs nothing at 60fps.
 */
function easeAt(curve: Bezier, progress: number): number {
  // Pinned rather than solved: bisection converges to within ~1e-7 of the
  // endpoints but not onto them, and "the dot stops at 0.9999999" is a question
  // nobody should have to ask about a toy whose whole subject is the curve.
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;

  const [x1, y1, x2, y2] = curve;
  let lo = 0;
  let hi = 1;
  let t = progress;
  for (let i = 0; i < 24; i++) {
    t = (lo + hi) / 2;
    if (axisAt(x1, x2, t) < progress) lo = t;
    else hi = t;
  }
  return axisAt(y1, y2, t);
}

/* Plot geometry, in SVG user units. The y domain deliberately runs past 1 so an
   overshooting curve has somewhere to go - clipping it at the unit box would
   hide the exact thing this toy is here to show. */
const PLOT_W = 300;
const PLOT_H = 210;
const PAD = 22;
const Y_MIN = -0.1;
const Y_MAX = 1.2;

function px(x: number): number {
  return PAD + x * (PLOT_W - PAD * 2);
}

function py(y: number): number {
  return PLOT_H - PAD - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * (PLOT_H - PAD * 2);
}

function curvePath(curve: Bezier): string {
  const [x1, y1, x2, y2] = curve;
  const points: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    points.push(`${px(axisAt(x1, x2, t)).toFixed(2)},${py(axisAt(y1, y2, t)).toFixed(2)}`);
  }
  return `M ${points.join(" L ")}`;
}

/** The track shows a little past 1 so an overshoot stays inside the card instead of spilling into the document's scroll width. */
const TRACK_MAX = 1.15;

function trackLeft(value: number): string {
  return `${(value / TRACK_MAX) * 100}%`;
}

export function EasingLab() {
  const [mounted, setMounted] = useState(false);
  const [curves, setCurves] = useState<Record<string, Bezier>>({});
  const [durations, setDurations] = useState<Record<string, number>>({});
  const [curveId, setCurveId] = useState("standard");
  const [durationToken, setDurationToken] = useState("--duration-base");
  const [reduceMotion, setReduceMotion] = useState(false);

  const easedDotRef = useRef<HTMLSpanElement>(null);
  const linearDotRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<SVGCircleElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const rootStyle = getComputedStyle(document.documentElement);

    const nextCurves: Record<string, Bezier> = {};
    for (const curve of CURVES) {
      const raw = curve.token ? rootStyle.getPropertyValue(curve.token) : "";
      nextCurves[curve.id] = (raw && parseCubicBezier(raw)) || curve.fallback;
    }

    const nextDurations: Record<string, number> = {};
    for (const duration of DURATIONS) {
      const raw = rootStyle.getPropertyValue(duration.token);
      nextDurations[duration.token] = parseDurationMs(raw) ?? duration.fallbackMs;
    }

    setCurves(nextCurves);
    setDurations(nextDurations);
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setMounted(true);
  }, []);

  const selected = CURVES.find((curve) => curve.id === curveId) ?? CURVES[0];
  const selectedCurve = curves[selected.id] ?? selected.fallback;
  const durationMs = durations[durationToken] ?? 220;

  const apply = useCallback(
    (progress: number, eased: number) => {
      if (easedDotRef.current) easedDotRef.current.style.left = trackLeft(eased);
      if (linearDotRef.current) linearDotRef.current.style.left = trackLeft(progress);
      if (markerRef.current) {
        markerRef.current.setAttribute("cx", String(px(progress)));
        markerRef.current.setAttribute("cy", String(py(eased)));
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = `t ${progress.toFixed(2)} → ${eased.toFixed(3)}`;
      }
    },
    [],
  );

  const run = useCallback(() => {
    if (frameRef.current !== undefined) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = undefined;
    }

    if (reduceMotion) {
      apply(1, 1);
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      apply(progress, easeAt(selectedCurve, progress));
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = undefined;
      }
    };
    frameRef.current = requestAnimationFrame(step);
  }, [apply, durationMs, reduceMotion, selectedCurve]);

  // Re-runs on curve/duration change as well as on mount: changing a control
  // and immediately seeing the difference is the entire interaction here, so
  // making the user press Run again after every change would be friction, not
  // restraint.
  useEffect(() => {
    if (!mounted) return;
    run();
    return () => {
      if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
    };
  }, [mounted, run]);

  if (!mounted) {
    return <p className="text-body text-text-muted">Reading live motion tokens…</p>;
  }

  const [cx1, cy1, cx2, cy2] = selectedCurve;

  return (
    <div>
      <div className="overflow-hidden rounded-card border border-border bg-inset">
        <svg
          viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
          className="block w-full text-text-muted"
          role="img"
          aria-label={`Plot of ${selected.label}, cubic-bezier(${selectedCurve.join(", ")})`}
        >
          {/* The unit box: x is elapsed time, y is the animated value. */}
          <rect
            x={px(0)}
            y={py(1)}
            width={px(1) - px(0)}
            height={py(0) - py(1)}
            className="fill-none stroke-border"
            strokeWidth={1}
          />
          <line
            x1={px(0)}
            y1={py(1)}
            x2={px(1)}
            y2={py(1)}
            className="stroke-border-strong"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <text x={px(0)} y={py(1) - 5} className="fill-current" fontSize={8}>
            value = target
          </text>
          <text x={px(0)} y={py(0) + 12} className="fill-current" fontSize={8}>
            0
          </text>
          <text x={px(1) - 14} y={py(0) + 12} className="fill-current" fontSize={8}>
            time
          </text>

          {/* Every curve, faintly - the comparison is the information. */}
          {CURVES.map((curve) =>
            curve.id === selected.id ? null : (
              <path
                key={curve.id}
                d={curvePath(curves[curve.id] ?? curve.fallback)}
                className="fill-none stroke-border-strong"
                strokeWidth={1}
                opacity={0.7}
              />
            ),
          )}

          {/* Control handles for the selected curve: this is what makes "no
              control point above y = 1" a thing you can see rather than read. */}
          <line
            x1={px(0)}
            y1={py(0)}
            x2={px(cx1)}
            y2={py(cy1)}
            className="stroke-accent"
            strokeWidth={1}
            opacity={0.5}
          />
          <line
            x1={px(1)}
            y1={py(1)}
            x2={px(cx2)}
            y2={py(cy2)}
            className="stroke-accent"
            strokeWidth={1}
            opacity={0.5}
          />
          <circle cx={px(cx1)} cy={py(cy1)} r={2.5} className="fill-accent" />
          <circle cx={px(cx2)} cy={py(cy2)} r={2.5} className="fill-accent" />

          <path d={curvePath(selectedCurve)} className="fill-none stroke-brand" strokeWidth={2} />
          <circle ref={markerRef} cx={px(0)} cy={py(0)} r={3.5} className="fill-brand" />
        </svg>
      </div>

      <p className="mt-3 font-mono text-label text-text-muted">
        {selected.token ? `${selected.token}: ` : ""}
        cubic-bezier({selectedCurve.map((n) => n.toFixed(2)).join(", ")}){" "}
        <span ref={readoutRef} />
      </p>

      {/* The same curve, run as motion. The linear row underneath is the
          control: without something travelling at a constant speed alongside
          it, "decelerates into its target" is hard to actually perceive. */}
      <div className="mt-4 space-y-3">
        {(
          [
            { key: "eased", label: selected.label, ref: easedDotRef, tone: "bg-brand" },
            { key: "linear", label: "linear (control)", ref: linearDotRef, tone: "bg-border-strong" },
          ] as const
        ).map((row) => (
          <div key={row.key}>
            <div className="flex items-baseline justify-between text-label text-text-muted">
              <span>{row.key === "eased" ? "eased" : "constant speed"}</span>
              <span className="font-mono">{row.label}</span>
            </div>
            <div className="relative mt-1.5 h-1.5 rounded-full bg-inset">
              {/* Where the value reaches its target. A dot past this line is an overshoot. */}
              <span
                aria-hidden="true"
                className="absolute -top-1 h-3.5 w-px bg-border-strong"
                style={{ left: trackLeft(1) }}
              />
              <span
                ref={row.ref}
                aria-hidden="true"
                className={cn("absolute -top-1 size-3.5 -translate-x-1/2 rounded-full", row.tone)}
                style={{ left: trackLeft(0) }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {CURVES.map((curve) => {
          const active = curve.id === selected.id;
          return (
            <button
              key={curve.id}
              type="button"
              aria-pressed={active}
              onClick={() => setCurveId(curve.id)}
              className={cn(
                "transition-tint rounded-full border px-3 py-1.5 font-mono text-label",
                active
                  ? "border-brand bg-brand text-on-brand"
                  : curve.shipped
                    ? "border-border text-text-muted hover:text-text"
                    : "border-accent-ink/40 text-accent-ink",
              )}
            >
              {curve.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-label text-text-muted">Duration</span>
        {DURATIONS.map((duration) => {
          const active = duration.token === durationToken;
          return (
            <button
              key={duration.token}
              type="button"
              aria-pressed={active}
              onClick={() => setDurationToken(duration.token)}
              className={cn(
                "transition-tint rounded-full border px-3 py-1.5 font-mono text-label",
                active
                  ? "border-brand bg-brand text-on-brand"
                  : "border-border text-text-muted hover:text-text",
              )}
            >
              {duration.label} · {durations[duration.token] ?? duration.fallbackMs}ms
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-body text-text-muted">{selected.note}</p>

      <button
        type="button"
        onClick={run}
        className="transition-interactive mt-4 inline-flex items-center gap-2 rounded-full border border-brand px-4 py-2 text-body font-medium text-brand hover:bg-brand hover:text-on-brand"
      >
        Run again
      </button>

      {reduceMotion ? (
        <p className="mt-3 text-label text-text-muted">
          Reduced motion is on, so the run jumps to its end state - the curves
          themselves are static drawings and stay fully readable.
        </p>
      ) : null}
    </div>
  );
}
