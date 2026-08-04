# ADR 0003 — One Lenis instance at the shell root, vertical only, unmounted under reduced motion

- **Status:** Accepted
- **Date:** 2026-07-29
- **Tier:** Interview-critical (spec §8)

## Context

The site wants smooth vertical page scrolling as part of its motion register.
The spec (§8, and resolved §17.2) is explicit that this is *page smoothing only*
— nothing in 3D is coupled to scroll.

## Decision

Mount exactly one `ReactLenis root` in the root layout, above the header and
`<main>`, with `orientation: "vertical"`, `gestureOrientation: "vertical"`, and
`lerp: 0.1`.

Under `prefers-reduced-motion: reduce`, **do not mount Lenis at all** — render
children directly.

## Why one instance, at the root

Two Lenis instances each call `preventDefault()` on wheel events and each drive
their own animation loop, so they fight over a single scroll position — the
symptom is stuttering or scroll that fires twice. Mounting one *per route*
avoids that but is still wrong: the instance is torn down and rebuilt on every
navigation, dropping scroll state and re-running setup on each page change.

Root placement makes it a property of the shell, like the theme store.

## Why vertical-only matters later

`gestureOrientation: "vertical"` means horizontal wheel and trackpad gestures
pass straight through to the page untouched. That is not cosmetic — it is what
keeps the deferred Explore mode (§9, horizontal tulip walk) able to own its own
input handler without Lenis intercepting it. The spec drops the
Lenis↔Three sync entirely: the tulip field is interaction- and ambient-driven on
its own `useFrame` loop and never reads page scroll.

Also, deliberately **no `scroll-behavior: smooth`** anywhere in the CSS. It
fights Lenis for control of programmatic scrolling and produces a visible
double-animation on anchor jumps — which matters because the AI widget's
`link_to_section` chips (§10) scroll to case-study anchors.

## Why unmount rather than soften

The tempting alternative is keeping Lenis mounted and setting `lerp: 1` or
`duration: 0` under reduced motion. Rejected: it leaves a wheel-event
interceptor and an rAF loop running to reproduce, approximately, what the
browser already does natively and perfectly. Not mounting it is both simpler and
strictly more correct.

Read via `useSyncExternalStore` subscribed to the media query rather than a
one-shot `useEffect`, so a visitor toggling the OS setting mid-session gets the
correct behaviour without reloading. §8 asks for reduced motion to be verified
*with the setting on* rather than trusted to a library default.

## Consequences

- `lenis/dist/lenis.css` must be imported; it sets `html.lenis, html.lenis body
  { height: auto }`, without which the page cannot scroll in root mode.
- Any future scrollable sub-region needs `data-lenis-prevent`.
- Lenis is on the shared bundle, so it loads on Landing. At ~13 kB gzipped this
  is accepted; if Landing misses the §13 Lighthouse ≥90 target, this is the
  first thing to re-measure.

## Verification

Partially verified in the browser, and the gap is stated honestly.

**Confirmed:** the instance mounts (`<html class="lenis">`), `lenis.css` applies
(`html`/`body` resolve to `height: 1113.71px`, i.e. auto rather than viewport
height), and — the decisive check — a dispatched wheel event came back
`defaultPrevented: true`, proving Lenis is intercepting input and taking over
from native scrolling.

**Not confirmed by measurement:** the smoothness of the animation itself. The
verification browser reported `document.visibilityState === "hidden"`, which
throttles `requestAnimationFrame` to zero. Lenis is rAF-driven, so its loop
never advanced and scroll position could not be frame-sampled — the same reason
screenshots were unavailable. This is an environment limitation, not evidence of
a defect, but it does mean the visible easing curve still needs a human eye on
it in a foreground window.

## Amendment, 2026-08-04 — "the tulip field... on its own `useFrame` loop" describes a scene that was never built

**Status:** Accepted (amended, not superseded)

This ADR predates Journey by three days and its "Why vertical-only matters
later" section describes the *spec's* planned implementation, not anything
shipped yet: "The spec drops the Lenis↔Three sync entirely: the tulip field
is interaction- and ambient-driven on its own `useFrame` loop and never
reads page scroll." `useFrame` is a React Three Fiber hook, and no
`three`/`@react-three` dependency was ever added to this repo — see
ADR-0006 and its amendments, which is the authoritative record of what the
Signature moment actually is.

What shipped (`components/journey/tulip-field.tsx`) is a plain
`requestAnimationFrame` loop hand-lerping one CSS custom property between
two hex constants, gated on the shared theme store (`resolvedTheme`), not
on interaction or ambient motion — there is no idle/ambient animation in
the field at all, only a driven tween on theme change. The **conclusion**
this paragraph exists to support still holds exactly as written: the field
reads no scroll position, never fights Lenis for input, and Explore mode
(§9, horizontal tulip walk) remains deferred and unaffected either way. Only
the *mechanism* named — R3F, `useFrame` — was never real.
