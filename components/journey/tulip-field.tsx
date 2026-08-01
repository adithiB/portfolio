"use client";

import { Flower, Flower2, Leaf } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const TWEEN_DURATION_MS = 1500;

// The ground itself is the one thing that still gets a custom rAF tween
// (below) rather than riding the site's own snap-on-theme-flip tokens —
// see the module doc for why that split is deliberate. Day matches
// `--brand-soft` exactly; night is pulled toward the dark theme's own
// `--bg` (#20261a, ADR-0002) rather than dark `--brand-soft` (which
// *lifts* for chrome-on-forest contrast) — a decorative ground wash isn't
// the case that rule was written for, and a darker night ground reads
// right where a lifted one wouldn't.
const DAY_GROUND = "#8B9A7E";
const NIGHT_GROUND = "#171D12";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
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

// Fixed positions (x fraction of the band width) and a small y jitter so
// the row doesn't look ruled off with a straightedge. `icon` and `tone`
// reuse the exact same glyphs and color tokens `journey-stem-scene.tsx`
// uses for its own flowers/leaves — "one visual world," not a second
// tulip style: same shapes, same `text-brand`/`text-brand-soft` classes,
// so they recolor in the same instant the rest of the page's chrome does
// rather than drifting out of sync with a separately-tweened tint.
const GROUND_FLOWERS: readonly {
  xFrac: number;
  yJitter: number;
  icon: typeof Flower;
  tone: string;
  size: number;
}[] = [
  { xFrac: 0.05, yJitter: 2, icon: Leaf, tone: "text-brand-soft", size: 14 },
  { xFrac: 0.14, yJitter: -3, icon: Flower, tone: "text-brand", size: 18 },
  { xFrac: 0.24, yJitter: 1, icon: Leaf, tone: "text-brand-soft", size: 13 },
  { xFrac: 0.34, yJitter: -2, icon: Flower2, tone: "text-accent", size: 20 },
  { xFrac: 0.45, yJitter: 3, icon: Flower, tone: "text-brand", size: 16 },
  { xFrac: 0.56, yJitter: -1, icon: Leaf, tone: "text-brand-soft", size: 14 },
  { xFrac: 0.66, yJitter: 2, icon: Flower, tone: "text-brand", size: 19 },
  { xFrac: 0.76, yJitter: -3, icon: Flower2, tone: "text-accent", size: 17 },
  { xFrac: 0.86, yJitter: 1, icon: Leaf, tone: "text-brand-soft", size: 13 },
  { xFrac: 0.95, yJitter: -2, icon: Flower, tone: "text-brand", size: 18 },
];

const FIREFLIES: readonly { xFrac: number; yFrac: number; delay: number }[] = [
  { xFrac: 0.2, yFrac: 0.3, delay: 0 },
  { xFrac: 0.4, yFrac: 0.55, delay: 0.6 },
  { xFrac: 0.6, yFrac: 0.35, delay: 1.2 },
  { xFrac: 0.8, yFrac: 0.5, delay: 0.3 },
];

/**
 * The tulip field — spec §9 (Signature), §12, §4, §14. Rebuilt (session
 * notes, 2026-08-01, Journey final cleanup pass) from an end-of-page
 * illustrated scene into an ambient fixed ground band, because the
 * previous shape put the field a full scroll away and framed it in its
 * own bordered box — a second, separate "widget" rather than something
 * the stem visibly grows out of.
 *
 * `position: fixed` to the viewport bottom, `pointer-events: none`,
 * `z-index: -10` — it sits behind every page's normal-flow content at
 * every scroll position, never captures a click or a scroll gesture, and
 * never fights Lenis for input (§8, unchanged: nothing here reads or
 * writes scroll position at all now). Deliberately mounted once at the
 * Journey page level, not inside `JourneyTimeline`'s stage — it no longer
 * reads any DOM geometry, so it doesn't need to live inside the
 * coordinate system the stem scene does.
 *
 * Readability is the constraint that shaped everything else here: real
 * body text scrolls *over* this band at the bottom of every viewport, so
 * nothing about it may compete with words sitting on top of it. There is
 * no sky, no bordered container, no solid fill — only a ground-color
 * gradient that fades to fully transparent well before the top of the
 * band (the "feathered edge, melts into the page" requirement, and the
 * *same* mechanism, not two), a handful of low-opacity flower/leaf icons,
 * and, at night only, a few soft fireflies. If it ever reads as competing
 * with the content above it, the fix is turning it down further, not
 * adding a backdrop behind the text — the copy above it already has its
 * own `--surface` cards and prose color for contrast; this band is not
 * allowed to be the reason that stops being true.
 *
 * No in-field sun/moon this time. The original scene had a sky for one to
 * hang in; a thin, mostly-transparent ground strip with no sky has no
 * natural place left to put a celestial body, and a `position: fixed`
 * button sitting permanently in front of scrolling content for the rest
 * of the page is exactly the kind of persistent floating control this
 * portfolio's anti-pattern list (spec §16) would otherwise flag. The nav
 * `ThemeToggle` is the sole theme control again, same as every page that
 * isn't Journey — no functional gap, since it was already present here
 * too.
 *
 * §12 simplifies for the same reason: with the field always on screen,
 * "tween iff visible" collapses to "always tween" (the one exception
 * being reduced motion, which always snaps, and the very first paint,
 * which must render the current theme's resting state directly rather
 * than animate into it). No `IntersectionObserver` is needed any more.
 * Only the ground gradient is still hand-tweened via `requestAnimationFrame`
 * — the flower/leaf icons use the same static `text-brand`/`text-accent`
 * tokens the stem's own flowers do, so they recolor in the same instant
 * as the rest of the page's chrome (§12's site-wide "snap" default)
 * instead of lagging a separate 1.5s behind it.
 */
export function TulipField() {
  const { resolvedTheme } = useTheme();
  const [hidden, setHidden] = useState(false);

  const groundRef = useRef<HTMLDivElement | null>(null);
  const firefliesRef = useRef<HTMLDivElement | null>(null);

  const dayNightRef = useRef(0);
  const isFirstApplyRef = useRef(true);
  const rafIdRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    try {
      reducedMotionRef.current = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[tulip-field] disabled after init error:", error);
      }
      setHidden(true);
    }
  }, []);

  useEffect(() => {
    if (hidden || !resolvedTheme) return;

    const applyVisual = (t: number) => {
      dayNightRef.current = t;
      if (groundRef.current) {
        groundRef.current.style.setProperty(
          "--field-ground",
          mixColor(DAY_GROUND, NIGHT_GROUND, t),
        );
      }
      if (firefliesRef.current) {
        firefliesRef.current.style.opacity = String(t > 0.55 ? (t - 0.55) / 0.45 : 0);
      }
    };

    const target = resolvedTheme === "dark" ? 1 : 0;
    const shouldSnap = isFirstApplyRef.current || reducedMotionRef.current;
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
  }, [resolvedTheme, hidden]);

  if (hidden) return null;

  const showFireflies = !reducedMotionRef.current;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[17vh] min-h-[7rem] overflow-hidden"
    >
      {/* Opacity 0.06 and a fade that reaches transparent by 45% of the
          band's own height are both measured, not eyeballed: worst-case
          (the gradient's own bottom edge, at rest, no scroll) this blends
          to a background text-muted still has to read against — computed
          at 4.6:1 light / 6.4:1 dark, just enough headroom above WCAG
          AA's 4.5:1 that a rounding difference in a real browser's alpha
          compositing can't tip it under. `--text` itself never gets close
          (8+:1 even before this margin). Loosen this only by re-running
          that contrast check, not by eye. */}
      <div
        ref={groundRef}
        className="absolute inset-0"
        style={{
          background: "linear-gradient(to top, var(--field-ground, #8B9A7E) 0%, transparent 45%)",
          opacity: 0.06,
        }}
      />

      {showFireflies ? (
        <div ref={firefliesRef} className="absolute inset-0" style={{ opacity: 0 }}>
          {FIREFLIES.map((fly, i) => (
            <span
              key={i}
              className="journey-field-firefly absolute size-1.5 rounded-full"
              style={{
                left: `${fly.xFrac * 100}%`,
                top: `${fly.yFrac * 100}%`,
                backgroundColor: "var(--highlight)",
                animationDelay: `${fly.delay}s`,
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 h-full">
        {GROUND_FLOWERS.map((flower, i) => {
          const Icon = flower.icon;
          return (
            <span
              key={i}
              className={`absolute bottom-[10%] opacity-35 ${flower.tone}`}
              style={{
                left: `${flower.xFrac * 100}%`,
                transform: `translate(-50%, ${flower.yJitter}px)`,
              }}
            >
              <Icon size={flower.size} strokeWidth={1.6} />
            </span>
          );
        })}
      </div>
    </div>
  );
}
