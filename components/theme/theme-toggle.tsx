"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

/**
 * The quiet nav theme control — spec §11.1, §12, §14.
 *
 * A real <button> with `aria-pressed`, not a styled div: it has to be
 * keyboard-operable, and the pressed state is what communicates the current
 * theme to assistive tech.
 *
 * Icon choice: we show the *current* theme (sun while light, moon while dark)
 * rather than the target. That keeps the visual and the semantics agreeing —
 * sun visible + not pressed = light — and it matches Journey's in-scene
 * sun/moon (§9), where the icon is literally the celestial body currently in
 * the sky. The two controls should read identically.
 *
 * The icon swap is CSS-driven via the `dark:` variant, so it tracks the
 * pre-paint theme script with no hydration gap and no layout shift. Only
 * `aria-pressed` waits for mount — before then we omit the attribute rather
 * than assert a state we cannot yet know, because a toggle that lies about
 * being unpressed is worse than one that is briefly a plain button.
 *
 * The theme now visibly emerges from this button — a circular reveal grown
 * from the exact point clicked, via the View Transitions API, requested
 * directly as a departure from ADR-0002's original "snap, not tween" for
 * this control. Reduced motion and unsupported browsers both fall straight
 * back to the original instant `setTheme` — this is additive, not a
 * replacement for the accessibility floor.
 *
 * The origin is the click event's own clientX/clientY, not the button's
 * `getBoundingClientRect()` center. Both should coincide, since the icon is
 * centered in the button by flex alignment — but reading the real click
 * point removes that assumption entirely rather than trusting it: the
 * reveal starts exactly where the pointer was, which is on the icon by
 * construction, with no dependency on the button and icon being perfectly
 * concentric.
 *
 * Keyboard activation (Enter/Space) is handled explicitly, not just left to
 * fall out of the above: a keyboard-dispatched click event reports
 * clientX/clientY as (0, 0), not the button's position, so a keyboard user
 * would otherwise see the reveal launch from the viewport's top-left corner
 * instead of the toggle. (0, 0) is the standard signal for "this click did
 * not come from a real pointer" — falling back to the button's own
 * bounding-rect center for that case is what keeps this control's motion
 * correct for the exact input method (0, 0) would otherwise blindsight.
 *
 * The circle's center is expressed as a PERCENTAGE of the viewport (written
 * to the --reveal-x/--reveal-y custom properties consumed by the static
 * clip-path in globals.css), not raw pixels — found by recording the
 * actual transition and measuring the result: the circle consistently
 * opened ~385 CSS px to the left of the real click point, with the
 * vertical position matching almost exactly. A pure horizontal offset like
 * that isn't explained by a wrong click coordinate (clientX/clientY were
 * confirmed correct at capture time in both this version and the
 * getBoundingClientRect() version before it) — it points at the browser
 * scaling or resizing the `::view-transition-new(root)` snapshot relative
 * to the live viewport (a documented gotcha of this API when the old/new
 * root's dimensions don't match exactly), which silently distorts absolute
 * pixel coordinates but leaves percentages correct, since a percentage
 * resolves against whatever box the browser actually renders — center and
 * box scale together.
 *
 * The reveal is a `transform: scale()` animation, not an animated
 * `clip-path`, for a reason found the same way — by recording, then
 * measuring frame-by-frame with the actual pixel data, not by guessing.
 * `will-change: clip-path` (an earlier attempt) measurably removed the
 * frame drop that used to sit at the very start of the transition, but two
 * more zero-growth frames still showed up further in (measured at roughly
 * 21% and 43% through a 500ms transition, the second one large enough to
 * read as a mid-transition "hang" — which is exactly what got reported).
 * `clip-path` is not GPU-compositable regardless of `will-change`: growing
 * it still forces the browser to rasterize the newly-revealed region on
 * every single frame, and that repaint keeps contending with the page-wide
 * style recalc the theme flip itself triggers. `transform: scale()` is
 * compositor-only — the clip-path here is set ONCE, statically, in
 * globals.css, sized generously (150%, safely past `farthest-corner`'s own
 * 100%) to cover the viewport from any click position; only the scale
 * factor animates, which is a GPU operation with nothing left for the main
 * thread to repaint frame-to-frame.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    const next = isDark ? "light" : "dark";
    const doc = document as ViewTransitionDocument;

    const isRealPointerClick = event.clientX !== 0 || event.clientY !== 0;
    let x: number;
    let y: number;
    if (isRealPointerClick) {
      x = event.clientX;
      y = event.clientY;
    } else {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || !doc.startViewTransition) {
      setTheme(next);
      return;
    }

    const xPercent = (x / window.innerWidth) * 100;
    const yPercent = (y / window.innerHeight) * 100;
    document.documentElement.style.setProperty("--reveal-x", `${xPercent}%`);
    document.documentElement.style.setProperty("--reveal-y", `${yPercent}%`);

    const transition = doc.startViewTransition(() => {
      flushSync(() => setTheme(next));
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        { transform: ["scale(0)", "scale(1)"] },
        { duration: 500, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
      );
    });
  }

  return (
    <button
      type="button"
      aria-label="Dark theme"
      aria-pressed={mounted ? isDark : undefined}
      onClick={handleClick}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-text-muted transition-colors hover:border-border-strong hover:text-brand"
    >
      <Sun aria-hidden="true" className="size-4 dark:hidden" />
      <Moon aria-hidden="true" className="hidden size-4 dark:block" />
    </button>
  );
}
