"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const TWEEN_DURATION_MS = 1500;

// Sky and ground colors are picked to match the site's own tokens where one
// exists (`NIGHT_SKY_TOP` is literally the dark theme's `--bg`, measured in
// ADR-0002 as `#20261A`) rather than invented independently of the palette.
const DAY_SKY_TOP = "#F7E7C4";
const DAY_SKY_BOTTOM = "#F3D6A0";
const NIGHT_SKY_TOP = "#20261A";
const NIGHT_SKY_BOTTOM = "#0E100C";
const DAY_GROUND = "#8B9A7E"; // --brand-soft
const NIGHT_GROUND = "#28311F";

// Three tulip color pairs, reused round-robin across the fixed instance
// count — spec §9's "day and night share one geometry, only lighting/tint
// change." Night versions are the same hues pulled cooler and duller
// (desaturated, blue-shifted), not a different palette.
const TULIP_PALETTES: readonly [day: string, night: string][] = [
  ["#C1673E", "#5B6A8C"], // terracotta -> slate blue
  ["#B98A3E", "#6E7A92"], // brass (--highlight) -> cool grey
  ["#C97B92", "#71708C"], // pink -> muted violet
];

// Fixed instance positions (x fraction of the field width, small y jitter
// in local SVG units) — "fixed tulip count," not randomized per render.
const TULIPS: readonly { xFrac: number; yJitter: number; scale: number }[] = [
  { xFrac: 0.04, yJitter: 0, scale: 0.9 },
  { xFrac: 0.1, yJitter: -4, scale: 1.05 },
  { xFrac: 0.16, yJitter: 3, scale: 0.85 },
  { xFrac: 0.23, yJitter: -2, scale: 1 },
  { xFrac: 0.3, yJitter: 4, scale: 0.95 },
  { xFrac: 0.37, yJitter: 0, scale: 1.1 },
  { xFrac: 0.44, yJitter: -3, scale: 0.9 },
  { xFrac: 0.52, yJitter: 2, scale: 1 },
  { xFrac: 0.6, yJitter: -4, scale: 0.85 },
  { xFrac: 0.68, yJitter: 3, scale: 1.05 },
  { xFrac: 0.76, yJitter: 0, scale: 0.95 },
  { xFrac: 0.84, yJitter: -2, scale: 1.1 },
  { xFrac: 0.91, yJitter: 4, scale: 0.9 },
  { xFrac: 0.97, yJitter: -1, scale: 1 },
];

const FIREFLIES: readonly { xFrac: number; yFrac: number; delay: number }[] = [
  { xFrac: 0.18, yFrac: 0.55, delay: 0 },
  { xFrac: 0.34, yFrac: 0.4, delay: 0.6 },
  { xFrac: 0.5, yFrac: 0.6, delay: 1.2 },
  { xFrac: 0.66, yFrac: 0.42, delay: 0.3 },
  { xFrac: 0.82, yFrac: 0.58, delay: 0.9 },
];

const VIEWBOX_W = 1000;
const VIEWBOX_H = 320;
const GROUND_Y = 272;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(value: number, edge0: number, edge1: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r} ${g} ${b})`;
}

/**
 * The tulip field — spec §9 (Signature), §12, §4, §14. Built after
 * ADR-0006 initially decided against an R3F version of this same feature;
 * see the amendment at the bottom of that ADR for why it was revisited and
 * why this build stays SVG/CSS rather than adding `three`/`@react-three`.
 *
 * Day and night share one geometry (§9): every element below renders
 * exactly once, in both themes. Only three things change between them,
 * each a plain color mix driven by one scalar (`dayNightRef`, 0 = day,
 * 1 = night): the sky gradient, the ground, and the tulips' own tint.
 * Fireflies are the one element night has that day doesn't (§9), so they
 * fade in rather than recolor.
 *
 * The sun/moon is a real `<button>` overlaid on the SVG, not a click
 * handler on an SVG shape — it needs to be focusable and keyboard-operable
 * (§14). It calls `setTheme` directly, deliberately *not* wrapped in the
 * nav `ThemeToggle`'s `startViewTransition` circle-reveal: that flourish
 * belongs to that control. This one's feedback is the field's own tween,
 * which would otherwise visually compete with a second, independent
 * full-page wipe happening at the same time.
 *
 * §12's tween-vs-snap rule, resolved with one shared value and no
 * per-control branching: this component reacts to `resolvedTheme`
 * (from the shared `next-themes` store both controls write) wherever the
 * change came from. On mount, and on any change while the field is not
 * intersecting the viewport (tracked by IntersectionObserver) or reduced
 * motion is on, it *snaps* straight to the resolved state. Only a change
 * while visible, motion allowed, animates. Because it snaps rather than
 * ignoring off-screen changes, `dayNightRef` is always already correct by
 * the time the field scrolls into view later — there is nothing to
 * initialize or replay on arrival, which is what "never mid-transition"
 * actually requires.
 */
export function TulipField() {
  const { resolvedTheme, setTheme } = useTheme();
  const [hidden, setHidden] = useState(false);
  const [mounted, setMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const skyTopStopRef = useRef<SVGStopElement | null>(null);
  const skyBottomStopRef = useRef<SVGStopElement | null>(null);
  const groundRef = useRef<SVGRectElement | null>(null);
  const sunRef = useRef<HTMLSpanElement | null>(null);
  const moonRef = useRef<HTMLSpanElement | null>(null);
  const firefliesRef = useRef<SVGGElement | null>(null);

  const dayNightRef = useRef(0);
  const isVisibleRef = useRef(false);
  const isFirstApplyRef = useRef(true);
  const rafIdRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => setMounted(true), []);

  // Visibility tracking, independent of the theme-reaction effect below so
  // it doesn't need to re-subscribe every time the theme changes.
  useEffect(() => {
    try {
      reducedMotionRef.current = window.matchMedia(REDUCED_MOTION_QUERY).matches;
      const container = containerRef.current;
      if (!container || !("IntersectionObserver" in window)) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) isVisibleRef.current = entry.isIntersecting;
        },
        { threshold: 0.15 },
      );
      observer.observe(container);
      return () => observer.disconnect();
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[tulip-field] disabled after init error:", error);
      }
      setHidden(true);
      return;
    }
  }, []);

  useEffect(() => {
    if (!mounted || !resolvedTheme) return;

    const applyVisual = (t: number) => {
      dayNightRef.current = t;
      if (skyTopStopRef.current) {
        skyTopStopRef.current.style.stopColor = mixColor(DAY_SKY_TOP, NIGHT_SKY_TOP, t);
      }
      if (skyBottomStopRef.current) {
        skyBottomStopRef.current.style.stopColor = mixColor(
          DAY_SKY_BOTTOM,
          NIGHT_SKY_BOTTOM,
          t,
        );
      }
      if (groundRef.current) {
        groundRef.current.style.fill = mixColor(DAY_GROUND, NIGHT_GROUND, t);
      }
      const container = containerRef.current;
      if (container) {
        TULIP_PALETTES.forEach(([day, night], i) => {
          container.style.setProperty(`--tulip-color-${i}`, mixColor(day, night, t));
        });
      }
      if (sunRef.current) sunRef.current.style.opacity = String(1 - t);
      if (moonRef.current) moonRef.current.style.opacity = String(t);
      if (firefliesRef.current) {
        firefliesRef.current.style.opacity = String(smoothstep(t, 0.55, 1));
      }
    };

    const target = resolvedTheme === "dark" ? 1 : 0;
    const shouldSnap =
      isFirstApplyRef.current || reducedMotionRef.current || !isVisibleRef.current;
    isFirstApplyRef.current = false;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (shouldSnap) {
      applyVisual(target);
      return;
    }

    const start = dayNightRef.current;
    const startTime = performance.now();

    const step = (now: number) => {
      const raw = clamp01((now - startTime) / TWEEN_DURATION_MS);
      const eased = raw * raw * (3 - 2 * raw);
      applyVisual(start + (target - start) * eased);
      if (raw < 1) {
        rafIdRef.current = requestAnimationFrame(step);
      } else {
        rafIdRef.current = null;
      }
    };
    rafIdRef.current = requestAnimationFrame(step);

    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    };
  }, [resolvedTheme, mounted]);

  if (hidden) return null;

  const showFireflies = !reducedMotionRef.current;

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl"
      style={{ aspectRatio: "1000 / 320" }}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="An illustrated field of tulips, day or night depending on the site theme"
      >
        <defs>
          <linearGradient id="field-sky" x1="0" y1="0" x2="0" y2="1">
            <stop ref={skyTopStopRef} offset="0%" stopColor={DAY_SKY_TOP} />
            <stop ref={skyBottomStopRef} offset="100%" stopColor={DAY_SKY_BOTTOM} />
          </linearGradient>
          <symbol id="field-tulip" viewBox="0 0 20 34">
            <path d="M10 34 L10 14" stroke="var(--brand)" strokeWidth="1.6" strokeLinecap="round" />
            <path
              d="M10 3 C6.2 3 4 6.8 4 10.5 C4 13 5.4 15 6 15.5 L14 15.5 C14.6 15 16 13 16 10.5 C16 6.8 13.8 3 10 3 Z"
              fill="currentColor"
            />
          </symbol>
        </defs>

        <rect x="0" y="0" width={VIEWBOX_W} height={VIEWBOX_H} fill="url(#field-sky)" />

        {showFireflies ? (
          <g ref={firefliesRef} className="journey-field-fireflies" style={{ opacity: 0 }}>
            {FIREFLIES.map((fly, i) => (
              <circle
                key={i}
                cx={fly.xFrac * VIEWBOX_W}
                cy={fly.yFrac * GROUND_Y}
                r={2.4}
                fill="var(--highlight)"
                className="journey-field-firefly"
                style={{ animationDelay: `${fly.delay}s` }}
              />
            ))}
          </g>
        ) : null}

        <rect ref={groundRef} x="0" y={GROUND_Y} width={VIEWBOX_W} height={VIEWBOX_H - GROUND_Y} fill={DAY_GROUND} />

        {TULIPS.map((tulip, i) => {
          const paletteIndex = i % TULIP_PALETTES.length;
          const x = tulip.xFrac * VIEWBOX_W;
          const y = GROUND_Y - 34 * tulip.scale + tulip.yJitter;
          return (
            <use
              key={i}
              href="#field-tulip"
              x={x - 10 * tulip.scale}
              y={y}
              width={20 * tulip.scale}
              height={34 * tulip.scale}
              style={{ color: `var(--tulip-color-${paletteIndex})` }}
            />
          );
        })}
      </svg>

      <button
        type="button"
        aria-label="Dark theme"
        aria-pressed={mounted ? resolvedTheme === "dark" : undefined}
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        className="absolute inline-flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border/60 bg-surface/40 text-text backdrop-blur-sm transition-colors hover:border-border-strong"
        style={{ left: "83%", top: "22%" }}
      >
        <span ref={sunRef} className="absolute inline-flex items-center justify-center">
          <Sun aria-hidden="true" className="size-5" />
        </span>
        <span ref={moonRef} className="absolute inline-flex items-center justify-center" style={{ opacity: 0 }}>
          <Moon aria-hidden="true" className="size-5" />
        </span>
      </button>
    </div>
  );
}
