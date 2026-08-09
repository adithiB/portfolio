# ADR 0005 - Journey List mode is the substrate, not a mode

- **Status:** Accepted
- **Date:** 2026-08-01
- **Tier:** Interview-critical (spec §11.3, §14, resolves §17.3)

## Context

Journey has to carry a career story and, from Day 5, a scroll-driven growing
flower / tulip field (spec §9, Signature tier). The obvious way to build that is
to make the illustration the page and give accessibility a separate text
fallback. Spec §14 forecloses that: **List mode *is* the accessible path and the
default**, and the canvas is never a required information channel.

That leaves a structural question this ADR answers: what shape does today's DOM
have to be so that tomorrow's scroll-coupled layer is genuinely *additive* - and
so that the fallback never becomes the second-class copy that drifts?

## Decision

Build the story once, in semantic DOM, and treat every visual layer - today's
CSS reveals, Day 5's scene - as decoration attached to it.

1. **The story is an `<ol>` of `<li>`s** with `<h2>` titles under the page
   `<h1>`. There is no wrapper element between `<ol>` and `<li>`.
2. **Connector notes nest inside the milestone they follow**, as `<h3>` +
   `<ul>`, rather than becoming list items.
3. **All decoration is `aria-hidden`** and lives in one absolutely positioned
   rail column (`JourneyRail`). The content column has no layout dependency on
   it.
4. **Reveal state is a DOM attribute** (`data-revealed`), set by a client
   component that renders `null`. All motion is CSS keyed off that attribute.
5. **Content is data** (`lib/journey.ts`), not markup.

## Why an `<ol>`, and why nothing between it and the `<li>`s

A career story is an ordered sequence, so it is marked up as one. Assistive tech
then announces "list, 10 items … item 3 of 10", which is precisely the
orientation a sighted visitor gets for free from the stem. That is the whole
argument for §14's claim that no information is trapped in the canvas: the
*sequence* is information, and the list conveys it.

The "nothing between `<ol>` and `<li>`" rule is not theoretical. Day 2's
Lighthouse pass on the deployed Landing found a `<div>` wrapping each project
card's `<li>`, which breaks the `list`/`listitem` relationship AT depends on
([e514018](https://github.com/adithiB/portfolio/commit/e514018)). The `Reveal`
component grew an `as="li"` prop for exactly that reason. Journey avoids the
whole class of bug differently - by not wrapping list items in a motion
component at all (see below).

Connectors stay *inside* their milestone for the same reason, inverted:
promoting them to `<li>`s would inflate the item count and assert that "2020 -
2024, University" is a step in the sequence rather than commentary on the gap
between two steps.

## Why motion is an attribute, not a component

The Landing pattern is `<Reveal>` - a client component that wraps content and
holds `revealed` in React state. Reusing it here would have meant ten client
components wrapping the entire career story, pushing all of that content into
the client bundle, and re-introducing the wrapper-element problem the `as` prop
exists to work around.

Instead `JourneyMotion` renders nothing. It queries the already-server-rendered
`[data-journey-node]` elements and sets an attribute on them. Consequences:

- The story is server-rendered and static. `/journey` built to **479 B** of
  route JS at this point in the build (Day 4, before the Day-5 stem scene and
  ground-band field existed) and prerendered as static content - verified in
  the build output and by grepping the prerendered HTML for the actual
  milestone text. This is the pre-Signature-tier baseline, not a current
  figure - see the amendment below.
- The reveal contract is readable from the DOM by anything, including a layer
  written tomorrow that knows nothing about this component.
- The content is not React state, so it does not cost React state.

## Why the unrevealed default is hidden, and what backs that up

Reveal-on-scroll requires a hidden starting state. The alternative - render
visible, then let JS hide before revealing - flickers exactly where it is most
visible, above the fold. So the CSS default is hidden, and the obvious objection
("then what if that JS never runs?") gets three independent answers rather than
a promise:

1. `@media (prefers-reduced-motion: reduce)` - everything visible and static.
   Pure CSS, holds even if no JS executes.
2. `@media (scripting: none)` - everything visible. Covers JS disabled at the
   browser level. If a browser doesn't support the query the rule is simply
   ignored, so this is a mitigation, not a guarantee.
3. `JourneyMotion` reveals every node at mount when `IntersectionObserver` is
   missing **or** reduced motion is set - the reduce path is checked explicitly
   in JS rather than left to the global duration-zero rule, matching
   `Reveal.tsx` and ADR-0003's discipline. An instant snap on scroll is still a
   motion event under a reduce request.

The one uncovered case is "JS enabled but this specific effect throws", which is
also the only one CSS cannot answer.

## Why the stem is drawn per milestone

The intuitive implementation is one long SVG path down the page, which requires
measuring the list's height and re-measuring on every reflow, font load, and
breakpoint. Instead each milestone draws its own segment, positioned from just
below its own marker to `bottom: 0` - the bottom of its padding box, which is
exactly where the next milestone's marker begins. The segments join into one
continuous stem at any content height with nothing measured in JS, and
`preserveAspectRatio="none"` lets each stretch while
`vector-effect="non-scaling-stroke"` stops the stroke stretching with it.
`pathLength="1"` normalizes the draw-in, the same trick `HeroStem` uses.

This is also where the one real implementation bug of the day lived: an SVG is a
replaced element, so `height: auto` resolves from its intrinsic aspect ratio and
silently ignores `bottom`. Every segment stopped 64 px short of the next marker
- a broken stem, found by measuring marker-to-segment gaps, not by looking at
it. Fixed by wrapping the SVG in a plain element, which resolves auto height
from `top`/`bottom` the way the layout intends.

## How Day 5 attaches without a rewrite

The scroll-driven layer (§9) needs node positions and a place to draw. Both are
already there:

- `#journey-timeline` sits inside `[data-journey-stage]`, a positioned wrapper
  that exists **only** as the mount point for an absolutely positioned overlay.
  Adding the scene is adding one sibling element; no milestone markup moves.
- Every node is addressable without importing anything:
  `[data-journey-node]` carries its kind, plus `data-journey-index` and
  `data-journey-id`, and each contains `[data-journey-marker]` and
  `[data-journey-segment]`. The scene reads live marker positions from the DOM
  rather than being handed refs or re-deriving layout.
- Reveal is *viewport-triggered, not scroll-coupled*, and each node is
  unobserved after firing. Day 5 can read `data-revealed`, ignore it, or branch
  CSS off a flag on the root to replace its source - none of which touches the
  content DOM.

Explicitly **not** done today, per the same additive principle: no `three` /
`@react-three` dependency (confirmed absent from the tree), no scroll hijacking,
no Lenis coupling - Lenis stays vertical-only per ADR-0003.

## Consequences

- `--highlight` gets its single site-wide placement (spec §5) on the "what's
  next" bud. Measured at **2.76:1** against `--bg` in the light theme, below
  the 3:1 of WCAG 1.4.11 - accepted because the marker is `aria-hidden`
  decoration inside an `aria-hidden` rail, and the "What next?" heading and its
  prose carry the meaning. Recorded rather than assumed away; if it is ever made
  informational, it needs a different colour.
- The seasonal-green progression floated in §11.3 was **not** built. It adds a
  per-node colour axis with a two-theme verification cost, and the kind-based
  progression already reads as growth (sage leaves → accent bloom → brass bud).
  Designed-not-built; the decorative layer is where it belongs anyway.
- No automated tests. The repo has no test harness, and adding one on a fixed
  runway to assert on CSS layout would be poor value. Verification here is
  measurement-based instead - geometry, contrast ratios, and the accessibility
  tree, all read from a live browser (see below).

## Verification

**Measured, in the browser:**

- Semantics: `<ol>` with 10 direct `<li>` children, no intervening element;
  heading outline reads `h1 → h2 ×10` with connectors as `h3` under their
  milestone; the accessibility tree exposes every milestone's text.
- Stem geometry, revealed state: segment horizontally centred on its marker
  (Δx = 0) and ending exactly at the next marker (gap = 0 px) at every node.
- Reflow at 320 / 375 / 768 / 1280 px: no horizontal overflow at any width, the
  date label stays vertically centred on its marker (Δ = 0), and the stem stays
  continuous. It reflows because it was never two layouts - one column with an
  absolutely positioned rail - which is why there is no width at which it
  "breaks".
- Contrast, both themes, computed from the resolved tokens. This caught a real
  finding: the connector blocks were on `--inset`, where `--text-muted` measures
  **4.46:1** in the light theme - under AA. Moved to `--surface`, now **5.13:1**
  light / **5.86:1** dark. Same class of bug as Day 2's `text-faint` finding,
  and again found by measuring the pair rather than by looking at it.
- Bundle: no `three`/R3F in the dependency tree; zero dependencies added today.

**Not confirmable in this environment, and stated rather than glossed:** the
verification browser reports `document.visibilityState === "hidden"` - the same
limitation ADR-0003 records. IntersectionObserver does not fire and CSS
transitions do not advance in a non-compositing tab, so the *animation* of the
reveal could not be frame-sampled. The reveal's resolved end state was verified
instead by disabling transitions and reading computed style
(`opacity: 1`, `transform: none`, `stroke-dashoffset: 0`). The visible easing,
and the OS-level `prefers-reduced-motion` path, still need a human eye in a
foreground window on the deployed URL.

## Amendment, 2026-08-04 - the 479 B figure is a Day-4 baseline, and "how Day 5 attaches" only describes one of the two layers that shipped

**Status:** Accepted (amended, not superseded)

Two claims in this ADR were accurate when written and need dating now that
Day 5 has happened:

**The 479 B route-JS figure** is the pre-Signature-tier number, recorded
before the stem scene or the field existed. It has grown twice since -
`docs/session-notes.md` and ADR-0006's amendments record 2.83 kB, then
3.91 kB, then later figures - and this session could not obtain a current
build-verified number (a concurrent dev server in this environment makes a
production build unsafe to run). Treat ADR-0006 and `known-issues.md` as
the more current sources, though note they do not fully agree with each
other either.

**"How Day 5 attaches without a rewrite"** describes one scroll-driven
overlay reading node positions from `[data-journey-stage]` and its
`[data-journey-marker]`/`[data-journey-segment]` DOM contract - written
before Day 5, when the spec still named a single R3F tulip field as that
overlay. Two layers shipped instead (ADR-0006), and this description turned
out to fit only one of them: `JourneyStemScene` does mount inside
`[data-journey-stage]` and does read live marker positions from the DOM,
exactly as predicted. `TulipField` does not - per ADR-0006's second
amendment, it dropped all DOM-geometry reads and instead mounts once at the
`/journey` page level, `position: fixed` to the viewport, needing no node
positions at all. The DOM contract this section describes remains accurate
for the stem; it was never the field's contract.
