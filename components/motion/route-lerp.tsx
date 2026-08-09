"use client";

import { useLenis } from "lenis/react";
import { useEffect } from "react";

/**
 * Per-page scroll feel - spec §8: "Landing - smooth lerp… Projects -
 * near-native (high lerp)". The spec also locks *one* Lenis instance at the
 * shell root (never per-route), so this doesn't mount a second instance -
 * it mutates the shared instance's `options.lerp` for as long as the owning
 * route is mounted, and restores the previous value on unmount so
 * navigating away doesn't leak Projects' feel onto the next page.
 *
 * No-ops if Lenis isn't mounted at all (reduced motion - `SmoothScroll`
 * renders plain children in that case, so `useLenis()` returns undefined).
 */
export function RouteLerp({ lerp }: { lerp: number }) {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    const previousLerp = lenis.options.lerp;
    lenis.options.lerp = lerp;
    return () => {
      lenis.options.lerp = previousLerp;
    };
  }, [lenis, lerp]);

  return null;
}
