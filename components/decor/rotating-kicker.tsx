"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

const WORDS = ["FRONTEND", "PLATFORM", "SOFTWARE"] as const;
const ROTATE_MS = 2600;

/**
 * Landing hero kicker - spec §11.1. Cycles the role word ahead of a fixed
 * "Engineer" rather than a static label, since the headline is name-led now
 * and no longer carries the keyword string.
 *
 * `prefers-reduced-motion` stops the interval entirely rather than just
 * zeroing the CSS transition duration (the Reveal.tsx / JourneyMotion
 * pattern): a word that silently swaps every few seconds is still an
 * auto-updating motion event under a reduce request even at 0ms, so a
 * reduced-motion visitor gets one static word - "Platform Engineer" - and no
 * timer at all.
 *
 * The per-swap animation is `kicker-swap` (globals.css), not `grow-in` -
 * `grow-in` fades through 0 opacity, and doing that every ~2.6s indefinitely
 * (rather than once, like every other `grow-in` use on this page) produced a
 * real, recurring color-contrast failure that Lighthouse's axe-core audit
 * caught against the production build. `kicker-swap` is transform-only so
 * contrast never dips below the resting `text-muted` ratio.
 *
 * No `aria-live` region: the swap isn't announced to assistive tech on every
 * tick (which would be disruptive for a decorative flourish), and the
 * subtitle right below already carries the actual positioning in full
 * sentences.
 */
export function RotatingKicker() {
  const [index, setIndex] = useState(0);
  const [skipMotion, setSkipMotion] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSkipMotion(true);
      return;
    }

    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % WORDS.length);
    }, ROTATE_MS);

    return () => window.clearInterval(id);
  }, []);

  const word = skipMotion ? "PLATFORM" : WORDS[index];

  return (
    <p className="font-mono text-label tracking-widest text-text-muted uppercase">
      <span key={word} className={cn("inline-block", !skipMotion && "animate-kicker-swap")}>
        {word}
      </span>{" "}
      Engineer
    </p>
  );
}
