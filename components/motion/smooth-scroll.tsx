"use client";

import { ReactLenis } from "lenis/react";
import { useSyncExternalStore } from "react";

import "lenis/dist/lenis.css";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** No matchMedia on the server; assume motion is fine and correct on mount. */
function getReducedMotionServerSnapshot() {
  return false;
}

/**
 * The single Lenis instance — spec §8.
 *
 * One instance at the shell root, never per-route. Two instances would each
 * hijack wheel events and fight over scroll position; mounting/unmounting one
 * per route would also drop scroll state on every navigation.
 *
 * Vertical only. `gestureOrientation: "vertical"` means horizontal wheel and
 * trackpad gestures pass straight through to the page, which is what keeps any
 * future horizontally-scrolling region (§9's deferred Explore mode) able to own
 * its own input without Lenis interfering.
 *
 * Nothing in 3D is coupled to this (§8, resolved §17.2): the Journey tulip
 * field shipped as SVG/CSS with a plain `requestAnimationFrame` hex-lerp
 * during theme tweens, not an R3F scene — `three`/`@react-three` never
 * entered the dependency tree (ADR-0006). It never reads page scroll either
 * way, so there is no Lenis<->field sync to maintain.
 *
 * Reduced motion is honoured by *not mounting Lenis at all* rather than by
 * tuning its easing — the spec asks for this to be verified with the setting
 * on, and native scroll is unambiguously the correct behaviour there.
 * useSyncExternalStore (not a one-shot useEffect) so toggling the OS setting
 * mid-session takes effect without a reload.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      options={{
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        lerp: 0.1,
      }}
    >
      {children}
    </ReactLenis>
  );
}
