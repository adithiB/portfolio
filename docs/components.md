# Component Documentation

Every component listed here carries its own module-level doc comment in the
source file with the full rationale - this page is a map, not a replacement.
Where a decision is non-obvious, the source comment is the canonical
explanation and is cross-referenced to the spec/ADR that drives it.

## `components/layout/` - shell, present on every route

| Component | Purpose |
|---|---|
| [`page-shell.tsx`](../components/layout/page-shell.tsx) | `PageShell`/`PageTitle` - the one place that owns max-width and gutters, so routes never redeclare them and drift apart. |
| [`site-header.tsx`](../components/layout/site-header.tsx) | Persistent nav. One `<nav aria-label="Primary">` with one `<ul>`, restyled (not duplicated) across breakpoints, so the accessibility tree never carries two copies of the same landmark. |
| [`site-footer.tsx`](../components/layout/site-footer.tsx) | Site-wide contact links. Lives in the shell (not just on Landing) so any page can reach contact info without navigating home; renders as a direct `<footer>` child of `<body>` for the implicit `contentinfo` landmark. |
| [`skip-link.tsx`](../components/layout/skip-link.tsx) | First focusable element on the page; `sr-only focus:not-sr-only` rather than `display:none` so it can actually receive focus. Matters most on Journey, where decorative layers sit between the nav and content. |
| [`scroll-sentinel.tsx`](../components/layout/scroll-sentinel.tsx) | Sets `data-scrolled` on `<html>` via an `IntersectionObserver` (not a scroll listener) once the page leaves the top, so the sticky header gains a separator only when needed. |

## `components/theme/` - the shared theme store

| Component | Purpose |
|---|---|
| [`theme-provider.tsx`](../components/theme/theme-provider.tsx) | Wraps `next-themes`, writing one `data-theme` attribute to `<html>` - the single store both theme controls (nav toggle, Journey's in-scene sun/moon) read and write, so they can never disagree. `enableSystem={false}` deliberately keeps light as the default regardless of OS preference. |
| [`theme-toggle.tsx`](../components/theme/theme-toggle.tsx) | The quiet nav sun/moon control. Real `<button aria-pressed>`, shows the *current* theme rather than the target so the icon and the semantics agree. |

## `components/motion/` - the one shared scroll instance

| Component | Purpose |
|---|---|
| [`smooth-scroll.tsx`](../components/motion/smooth-scroll.tsx) | Mounts the single site-wide Lenis instance; unmounted entirely (not just slowed) under `prefers-reduced-motion`, since Lenis renders plain children in that case. See [ADR-0003](adr/0003-lenis-at-shell-root.md). |
| [`route-lerp.tsx`](../components/motion/route-lerp.tsx) | Per-route scroll "feel" (e.g. Landing's smooth lerp vs. Projects' near-native scroll) by mutating the *shared* Lenis instance's `options.lerp` on mount and restoring it on unmount - never a second instance. |
| [`reveal.tsx`](../components/motion/reveal.tsx) | Scroll-triggered card reveal, built in CSS transitions (not Framer Motion) to respect Landing's performance budget. `as` must be set to `"li"` when wrapping a list item, or it breaks `<ul>`/`<li>` semantics. |

## `components/decor/` - botanical decoration

| Component | Purpose |
|---|---|
| [`hero-portrait.tsx`](../components/decor/hero-portrait.tsx) | Landing's hero illustration - a vectorized, stroke-drawn SVG trace of the original portrait PNG (paths generated, not hand-authored; see `portrait-strokes.ts`), so the stroke color can follow a theme token instead of being baked into a raster image. |
| [`architecture-diagram.tsx`](../components/decor/architecture-diagram.tsx) | Renders each case study's architecture as tiers of boxes plus a real, grouped-by-source edge list - deliberately not a rendered Mermaid graph, to avoid pulling that runtime onto `/projects` and to avoid asserting a spatial layout that isn't verified true. |
| [`rotating-kicker.tsx`](../components/decor/rotating-kicker.tsx) | Landing hero's cycling role word ahead of a fixed "Engineer". Stops the interval entirely (not just the CSS transition) under reduced motion, since an auto-swapping word is a motion event even at 0ms duration. |
| [`stem-divider.tsx`](../components/decor/stem-divider.tsx) | Section divider - one thin curved SVG line, never a flower icon, per spec §4. Purely decorative (`aria-hidden`). |
| [`stem-mark.tsx`](../components/decor/stem-mark.tsx) | The single-line botanical mark bookending Landing's closing section - one curving stem, two leaf offshoots, a tulip-bud outline. |

## `components/journey/` - the `/journey` route's timeline

| Component | Purpose |
|---|---|
| [`journey-timeline.tsx`](../components/journey/journey-timeline.tsx) | Assembles the milestone list with per-kind typographic weight, so the page communicates the *shape* of the story (which milestones matter more), not just its order. |
| [`journey-rail.tsx`](../components/journey/journey-rail.tsx) | The decorative half of one milestone (stem segment, leaf, icon) - entirely `aria-hidden`, since the milestone's own heading/prose already carries every bit of information. |
| [`journey-motion.tsx`](../components/journey/journey-motion.tsx) | Marks milestones `data-revealed` as they enter the viewport via `IntersectionObserver`; renders nothing itself, all motion is CSS. Deliberately does not read scroll position or touch Lenis - that's the stem scene's job. |
| [`journey-stem-scene.tsx`](../components/journey/journey-stem-scene.tsx) | The scroll-coupled growing SVG stem - Journey's signature interaction. See [ADR-0006](adr/0006-journey-scroll-stem-not-tulip-field.md) for why this (and the ground band below) ship as SVG/CSS rather than the spec's original R3F scene. |
| [`tulip-field.tsx`](../components/journey/tulip-field.tsx) | The fixed ambient ground band at the foot of every Journey viewport - day/night gradient tween plus night-only fireflies. Uses a custom `requestAnimationFrame` tween (not the site's snap-on-theme-flip token approach) because a decorative ground wash has different needs than a text/UI color flip. |
| [`silent-error-boundary.tsx`](../components/journey/silent-error-boundary.tsx) | Shared boundary wrapping every decorative Journey layer: if a decorative scene throws during render, it silently removes itself and the accessible timeline renders untouched - a broken decoration must never take the real content down with it. |

## `components/projects/` - the `/projects` case-study spine

| Component | Purpose |
|---|---|
| [`case-study.tsx`](../components/projects/case-study.tsx) | Renders one project's locked five-part spine (Problem · Architecture · Decisions/ADRs · Tradeoffs · Results). Prose runs at the full shell width by deliberate reversion - history of that trade-off is in the file's own header comment. |
| [`tab-switcher.tsx`](../components/projects/tab-switcher.tsx) | Switches between Atlas/Cogent-AI and keeps the URL hash in sync both ways - including on a same-page `hashchange` fired while already on `/projects` (which is exactly how the chat widget's deep-link chips behave). Also exports `HEADER_OFFSET`, the single source of truth for sticky-header scroll offset, shared with the chat widget's chips. |

## `components/chat/` - "Ask about my work"

Full request/response contract: [`docs/api.md`](api.md). Guardrail design:
[ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md).

| Component | Purpose |
|---|---|
| [`chat-widget.tsx`](../components/chat/chat-widget.tsx) | Top-level composition - mounted once in the root layout so the launcher/panel are reachable from every route, same as the header/footer. |
| [`chat-launcher.tsx`](../components/chat/chat-launcher.tsx) | The fixed bottom-right launcher button. Real `<button>` with `aria-expanded`/`aria-controls` tying it to the panel. |
| [`chat-panel.tsx`](../components/chat/chat-panel.tsx) | The conversation panel - message log, input, focus trap while open (`use-focus-trap.ts`), `inert` (not `hidden`) when closed so it stays transitionable and out of the tab order simultaneously. |
| [`chat-cards.tsx`](../components/chat/chat-cards.tsx) | The non-bubble UI states: `ChipRow` (deep-link chips - `link_to_section` made visible), `OutOfScopeCard`, `RateLimitCard`, `ErrorCard`, `ThinkingIndicator`. |

## `components/playground/` - the four technical toys

| Component | Purpose |
|---|---|
| [`toy-card.tsx`](../components/playground/toy-card.tsx) | Shared card chrome (hover lift/tilt) wrapping each toy. |
| [`lsystem-grower.tsx`](../components/playground/lsystem-grower.tsx) | The garden metaphor made literal in code - a real bracketed L-system (axiom + rewrite rules, turtle-drawn), not a hardcoded plant shape. |
| [`contrast-lab.tsx`](../components/playground/contrast-lab.tsx) | Live WCAG contrast checker reading the *actual* site theme store and `getComputedStyle` values off `:root` - can't drift from `tokens.css` because it never duplicates a color table. |
| [`easing-lab.tsx`](../components/playground/easing-lab.tsx) | Plots and runs the site's real `cubic-bezier()` easing tokens, read live from `tokens.css`, alongside a deliberately-included rejected overshoot curve for contrast. |
| [`rate-limit-lab.tsx`](../components/playground/rate-limit-lab.tsx) | Simulates the exact sliding-window-log algorithm `lib/chat/rate-limit.ts` ships - a deliberate departure from the spec's original "token bucket" naming, called out explicitly rather than silently substituted. |

## Non-component modules worth knowing about

- [`lib/site.ts`](../lib/site.ts) - nav config, project list, and the
  case-study section-slug contract (`caseStudySectionId`) the chat widget's
  deep links depend on.
- [`lib/journey.ts`](../lib/journey.ts) - typed Journey milestone content.
- [`lib/case-studies/`](../lib/case-studies/) - typed Atlas/Cogent-AI
  case-study content (`types.ts` defines the shared shape both case studies
  fill in).
- [`lib/chat/`](../lib/chat/) - the chat widget's server-side pipeline;
  documented in full in [`docs/api.md`](api.md).
