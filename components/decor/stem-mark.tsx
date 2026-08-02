"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/**
 * The single-line botanical mark — spec §4: minimal, never a filled flower
 * icon. One curving stem, two leaf offshoots, a tulip-bud outline at the top.
 *
 * History, because the file name changed with the job: this shipped as
 * `HeroStem`, the Landing hero illustration, until the vectorized
 * `HeroPortrait` replaced it there; it was then deleted as dead code during
 * the 2026-08-02 consistency sweep and is restored here for Landing's closing
 * section. Renamed because "hero" is no longer true of it — it now bookends
 * the page rather than opening it.
 *
 * Colour follows the rule the Journey stem settled on: the stem and its leaves
 * share --brand (one plant, one pen), and only the bud takes --accent. The
 * original used --brand-soft for the leaves, which predates that rule and read
 * as a weaker, separate material hanging off the line.
 *
 * DRAW-ON-VIEW, and why it is not just `animation` on mount. This mark sits
 * roughly a screen and a half down Landing, so a mount-triggered draw finishes
 * (~1.7s, including the staggered delays) long before a visitor scrolls to it
 * — they would arrive at a static drawing and the one nice thing about it
 * would have happened to an empty viewport. The stroke-draw is therefore
 * paused until the mark is actually on screen. Same reasoning, and the same
 * IntersectionObserver-plus-DOM-flag shape, as `JourneyMotion` and `Reveal`.
 *
 * `prefers-reduced-motion` is checked here explicitly rather than left to the
 * global duration-zero rule, matching `Reveal`: a paused animation is not
 * started by collapsing its duration, so a reduced-motion visitor would get a
 * permanently invisible stem if this were left to CSS alone. They get the
 * finished drawing immediately instead.
 */

/** Total wall-clock for the whole mark to draw, including the per-path stagger. */
const STROKE_MS = 900;

export function StemMark({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      setDrawn(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return;
        setDrawn(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      viewBox="0 0 160 220"
      fill="none"
      /**
       * Decorative here, unlike the original hero placement. The heading and
       * copy beside it carry the whole message; a screen reader gains nothing
       * from "illustrated stem with two leaves and a tulip bud" and loses a
       * little for having to hear it. Spec §14: the illustration is never a
       * required channel.
       */
      aria-hidden="true"
      data-drawn={drawn ? "" : undefined}
      className={cn("stem-mark", className)}
    >
      {/* Main stem */}
      <path
        pathLength={1}
        d="M80 210 C 78 160, 90 120, 82 60 C 78 40, 84 25, 80 10"
        stroke="var(--brand)"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ animationDelay: "0ms", animationDuration: `${STROKE_MS}ms` }}
      />
      {/* Left leaf */}
      <path
        pathLength={1}
        d="M80 140 C 55 138, 38 118, 34 92 C 60 96, 78 112, 80 140 Z"
        stroke="var(--brand)"
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ animationDelay: "280ms", animationDuration: `${STROKE_MS}ms` }}
      />
      {/* Right leaf */}
      <path
        pathLength={1}
        d="M83 100 C 108 94, 124 72, 126 48 C 100 56, 84 74, 83 100 Z"
        stroke="var(--brand)"
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ animationDelay: "440ms", animationDuration: `${STROKE_MS}ms` }}
      />
      {/* Tulip bud outline — the one --accent placement on this mark. */}
      <path
        pathLength={1}
        d="M80 10 C 66 10, 60 26, 64 40 C 68 34, 74 30, 80 30 C 86 30, 92 34, 96 40 C 100 26, 94 10, 80 10 Z"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ animationDelay: "620ms", animationDuration: `${STROKE_MS}ms` }}
      />
    </svg>
  );
}
