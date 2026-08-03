# ADR 0002 — One shared theme store (next-themes), light default, snap before tween

- **Status:** Accepted
- **Date:** 2026-07-29
- **Tier:** Interview-critical (spec §12)

## Context

Two controls must write the same theme state: the quiet nav sun/moon on every
page, and the featured in-scene sun/moon inside the Journey tulip field (§9).
They can never be allowed to disagree.

There is also a hard requirement the naive solution fails: a returning visitor
who chose dark must not see a flash of the light theme on load.

## Decision

A single `next-themes` provider at the root of the app shell, configured:

| Option | Value | Reason |
|---|---|---|
| `attribute` | `"data-theme"` | matches the selector ADR 0001's tokens are written against |
| `defaultTheme` | `"light"` | §5 locks light as default |
| `enableSystem` | `false` | see below |
| `disableTransitionOnChange` | `true` | delivers §12's "snap" |
| `storageKey` | `"portfolio-theme"` | explicit, not the library default |

## Why not build it by hand

The only genuinely hard part of a theme store is the **flash of wrong theme**.
Reading `localStorage` in a `useEffect` is too late — the browser has already
painted. Avoiding it requires a blocking `<script>` injected into the document
head that sets the attribute before first paint, which is exactly what
next-themes does. Hand-rolling ~40 lines to re-derive that, plus cross-tab
`storage` sync, is complexity that buys nothing. This is CLAUDE.md's
"don't force abstraction that doesn't earn its keep" applied in reverse: don't
rebuild a solved primitive either.

The cost is one small dependency, and the escape route is cheap — everything
downstream depends on the `data-theme` attribute, not on next-themes' API, so
replacing it means reimplementing one provider.

## Why `enableSystem: false`

With system detection on, a visitor whose OS is set to dark would *never* see
the light palette, even though §5 locks it as the default and the whole warm
ivory identity is built around it. Deterministic beats clever here. A visitor
who wants dark is one click away, and the choice then persists.

## Why "snap" is correct today, not a shortcut

§12's rule is: **tween iff the tulip scene is mounted and in view; otherwise
snap.** No tulip scene exists yet, so today every toggle correctly snaps.

`disableTransitionOnChange` is what makes the snap clean: without it, any CSS
transition on a colour property would drag the whole site through a slow
crossfade. It stays correct when the Day-5 tween lands, because that tween is
rAF-interpolated *lighting inside the R3F scene* — not a CSS transition — so
suppressing CSS transitions does not touch it.

## Consequences

- `suppressHydrationWarning` is required on `<html>`. That is not a bug
  workaround: the pre-paint script deliberately makes client markup differ from
  server markup on that one element.
- The nav toggle's `aria-pressed` cannot be rendered on the server, since the
  server does not know the visitor's stored theme. It is omitted until mount
  rather than defaulting to `false` — a toggle that *lies* about its state is
  worse than one that is briefly a plain button. The icon has no such problem
  because it swaps via CSS and tracks the pre-paint script exactly.

## Verification

Measured in the browser. Clicking the nav toggle moved every layer at once:
`aria-pressed` false→true, `data-theme` light→dark, body background
`#F6F1E7`→`#20261A`, text `#232520`→`#F3EEE2`, `--brand` `#3F5137`→`#8FB07E`,
body weight 400→420 with 0.01em tracking added (§6's dark type correction), and
`localStorage["portfolio-theme"]` set to `"dark"`.

Persistence confirmed across a **full page load on a different route**
(`/projects`), not just a client-side navigation. No hydration warnings in the
console.

## Amendment, 2026-08-04 — this ADR's Context and "why snap" sections describe a control that no longer exists

**Status:** Accepted (amended, not superseded)

This ADR's Context opens with "**Two controls** must write the same theme
state: the quiet nav sun/moon on every page, and the featured in-scene
sun/moon inside the Journey tulip field." Only the nav control exists
today. The in-scene control was real for part of one day — built
2026-08-01 ([`83ef34e`](https://github.com/adithiB/portfolio/commit/83ef34e),
recorded in ADR-0006's first amendment) — and removed the same day during
the Day-5 cleanup pass
([`59abbd8`](https://github.com/adithiB/portfolio/commit/59abbd8), recorded
in ADR-0006's second amendment), because the field's redesign left no sky
for a sun/moon to sit in and a permanently on-screen fixed button is the
floating-control anti-pattern spec §16 warns against. The nav `ThemeToggle`
is the site's sole theme control, same as when this ADR was originally
written the day before either commit landed. The "two controls must never
disagree" framing was correct in the Context's own terms but described a
requirement that stopped applying within the same day it was introduced;
this ADR was never revisited to say so until now.

**"Why 'snap' is correct today" also needs a correction, not just an update.**
That section reasoned: "No tulip scene exists yet, so today every toggle
correctly snaps... It stays correct when the Day-5 tween lands, because
that tween is rAF-interpolated *lighting inside the R3F scene* — not a CSS
transition." Two things were true when written and are worth separating
now that a tulip scene exists: the *conclusion* still holds
(`disableTransitionOnChange` still doesn't touch the field's tween, so
`ReactLenis`/CSS-transition suppression and the field's own animation
coexist exactly as designed), but the *reasoning* was speculative — no
R3F scene was ever built (see ADR-0006), and there is no `useFrame` loop
anywhere in this codebase. What actually shipped
(`components/journey/tulip-field.tsx`) is a plain `requestAnimationFrame`
loop hand-lerping one CSS custom property (`--field-ground`) between two
hex constants over 1.5s, gated on `resolvedTheme` — not a shader or a
lighting pipeline. It stays correct for the same reason the original
reasoning gestured at (it isn't a CSS transition, so
`disableTransitionOnChange` has nothing to suppress) but for a much
simpler mechanism than the ADR describes.

No change to the Decision or the provider config table above — both are
still exactly what's configured in `theme-provider.tsx`.
