"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * The single shared theme store - spec §12.
 *
 * Two controls will write to it: the quiet nav sun/moon (every page) and the
 * in-scene sun/moon on Journey (§9). Both read the same state, so they can
 * never disagree.
 *
 * `attribute="data-theme"` matches the selector the spec's tokens are written
 * against (`:root[data-theme="dark"]`), so the store's only job is to set one
 * attribute - no class juggling, no context-driven re-render of styled
 * components.
 *
 * `enableSystem={false}` is deliberate: the spec locks light as the default. If
 * system detection were on, a visitor whose OS is dark would never see the
 * default the palette was designed around.
 *
 * `disableTransitionOnChange` gives us §12's "snap" behaviour - it suppresses
 * CSS transitions for the duration of the flip so the theme change is
 * instantaneous rather than a slow site-wide colour crossfade. This stays
 * correct with the shipped Journey tulip-field tween (ADR-0006): that tween
 * is a plain `requestAnimationFrame` hex-lerp over CSS custom properties
 * (`components/journey/tulip-field.tsx`), not a CSS transition, so it is
 * unaffected.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
      storageKey="portfolio-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
