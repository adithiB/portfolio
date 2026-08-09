"use client";

import { useEffect, useRef } from "react";

/**
 * Sets `data-scrolled` on `<html>` once the page has left the very top, so the
 * sticky header can gain a separator only when there is actually something
 * underneath it to separate from (spec §11.1's "navigation should disappear
 * into the experience"; the header's own styling lives in globals.css).
 *
 * Built as a sentinel + IntersectionObserver rather than a scroll listener on
 * purpose. A scroll handler runs on every scroll event for the entire life of
 * the page to answer a question whose answer changes twice; an observer on a
 * 16px element at the top of the document fires exactly on those two
 * crossings and costs nothing in between. The §13 perf budget is the reason,
 * and it is the same reason `JourneyMotion` observes instead of listening.
 *
 * Renders a positioned element rather than reading `window.scrollY`, because
 * Lenis (spec §8) drives scroll through transforms and a `scrollY` poll would
 * need to be re-derived from it; an element's intersection with the viewport
 * is true regardless of who is doing the scrolling.
 *
 * State goes to a DOM attribute rather than React state, following
 * `JourneyMotion`'s pattern for the same reason: the header is
 * server-rendered and has no business re-rendering because the page moved.
 *
 * `position: absolute` at the document top means it takes no space in flow and
 * cannot affect the header's own layout. IntersectionObserver does no
 * occlusion testing, so the sticky header sitting over it is irrelevant - what
 * is measured is the sentinel's position against the viewport, not whether it
 * is visible.
 */
export function ScrollSentinel() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;

    /**
     * Degrade to the header's previous behaviour - border permanently on -
     * rather than to its new one. An early `return` here would leave
     * `data-scrolled` unset forever, which the CSS reads as "at the top of the
     * page", so the separator would never appear at all and the nav would sit
     * on scrolling content with nothing dividing it. Failing toward the always
     * -bordered state costs a line of chrome at the top of a page; failing the
     * other way costs legibility everywhere else.
     *
     * This is the JS-side twin of the `@media (scripting: none)` rule in
     * globals.css, which covers the case where this effect never runs at all.
     */
    if (!node || !("IntersectionObserver" in window)) {
      document.documentElement.toggleAttribute("data-scrolled", true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        document.documentElement.toggleAttribute(
          "data-scrolled",
          !entry!.isIntersecting,
        );
      },
      { threshold: 0 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.removeAttribute("data-scrolled");
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 h-4 w-px"
    />
  );
}
