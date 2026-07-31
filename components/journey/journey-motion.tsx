"use client";

import { useEffect } from "react";

/**
 * The growth-on-scroll half of Journey — spec §11.3, §8.
 *
 * Renders nothing. It finds the milestones already in the server-rendered
 * DOM and marks each one `data-revealed` as it enters the viewport; every
 * bit of the actual motion is CSS (see the Journey block in globals.css).
 * Doing it this way rather than wrapping each milestone in a client
 * component keeps the entire story server-rendered — the content is not
 * React state, so it should not cost React state.
 *
 * Three things this deliberately does NOT do, because Day 5's tulip-field
 * layer is what adds them (§9): read scroll position, drive anything per
 * frame, or touch Lenis. A milestone is revealed once, on entry, and then
 * unobserved. Reveal is viewport-triggered, not scroll-coupled.
 *
 * `prefers-reduced-motion` is checked here explicitly rather than left to
 * the global duration-zero rule (the same pattern as Reveal.tsx): a
 * reduced-motion visitor gets every milestone revealed at mount, so nothing
 * is tied to scrolling at all — an instant snap on scroll is still a motion
 * event under a reduce request. The CSS carries the same override
 * independently, so this path is a belt, not the only strap.
 */
export function JourneyMotion({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;

    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("[data-journey-node]"),
    );

    const revealAll = () =>
      nodes.forEach((node) => node.setAttribute("data-revealed", ""));

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          observer.unobserve(entry.target);
        }
      },
      // A low threshold with a bottom margin: a milestone sprouts once it is
      // meaningfully on screen, not the instant its first pixel clears the
      // fold. Threshold stays low because a milestone carrying a connector
      // note can be taller than the viewport on mobile, and a tall element
      // would never reach a high ratio.
      { threshold: 0.1, rootMargin: "0px 0px -12% 0px" },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [rootId]);

  return null;
}
