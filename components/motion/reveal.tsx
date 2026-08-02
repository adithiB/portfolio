"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/**
 * Scroll-triggered reveal — spec §11.1 ("scroll-triggered card reveals"),
 * built in CSS transitions rather than Framer Motion per the §13 Landing
 * perf budget.
 *
 * `prefers-reduced-motion` is checked directly (not just left to the global
 * duration-zero rule in globals.css) so the element also skips the
 * translate-y offset entirely rather than snapping through it — a snap is
 * still a motion event under a reduce-motion request.
 *
 * `as` defaults to "div" but must be set to "li" when wrapping a list item —
 * found via Lighthouse on the deployed Landing: wrapping each card's `<li>`
 * in a `<div>` put a `<div>` directly between `<ul>` and `<li>`, which
 * breaks the list semantics assistive tech relies on (Lighthouse's
 * `list`/`listitem` audits, not a cosmetic finding).
 */
export function Reveal({
  as: Tag = "div",
  children,
  className,
  delayMs = 0,
}: {
  as?: "div" | "li";
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [skipMotion, setSkipMotion] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSkipMotion(true);
      setRevealed(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={delayMs && !skipMotion ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        // Tokens, not `duration-700 ease-out`: this was the last place on the
        // site still running Tailwind's default curve, which measured as a
        // different cubic-bezier from the one everything else had moved to.
        !skipMotion &&
          "transition-[opacity,transform] duration-(--duration-reveal) ease-standard",
        !skipMotion && (revealed ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"),
        className,
      )}
    >
      {children}
    </Tag>
  );
}
