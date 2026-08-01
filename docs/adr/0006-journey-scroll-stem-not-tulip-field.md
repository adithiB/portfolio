# ADR 0006 — The Day-5 Signature is a scroll-coupled stem, not the R3F tulip field

- **Status:** Accepted
- **Date:** 2026-08-01
- **Tier:** Signature (spec §9, §11.3, §4, §14 — may degrade, is protected from being cut outright)

## Context

Spec §9, as written, describes the Journey Signature moment as a tulip field:
React Three Fiber + Drei, instanced meshes, a day/night lighting cross-fade,
and the in-scene sun/moon doubling as the site's theme toggle. That is the
feature named in the spec document. It is not what shipped today.

Going into Day 5, the load-bearing half of the portfolio was already done —
Landing, Projects, the AI widget, and Journey List mode (Days 1–4) are each
individually interview-critical and none of them depend on anything built
today. That is deliberate (ADR-0005): List mode is the accessible path and
the substrate, and Day 5 was scoped from the start as additive and allowed
to degrade. The question this ADR answers is what it degraded *to*, and why
that's a different shape than the spec document, not just a smaller version
of the same one.

## Decision

Build the Signature moment as an SVG-and-CSS scroll-coupled growing stem —
a `pathLength`-normalized path whose draw-length tracks scroll position
through the timeline, sprouting leaves, an opening Present bloom, and a bud
the stem turns toward at the end — instead of the R3F tulip field. Zero new
dependencies; `three`/`@react-three` remain absent from the tree.

Concretely, three deferred layers, at increasing distance from what shipped:

1. **The R3F tulip field itself** (day/night ambient scene, sun/moon as a
   real focusable theme-toggle button) — not built, not attempted.
   Superseded by the stem as the Signature feature, not merely delayed.
2. **Explore mode** (horizontal tulip walk-through, milestone overlay
   cards, chunk recycling) — already deferred by ADR-0005 and the spec's
   own §17.4; unaffected by this decision either way, since it was always
   scoped as an extension of the tulip field this ADR is replacing.
3. **Rung 4 of the stem itself** (idle sway/parallax, seasonal green
   progression) — see Consequences below.

## Why, decided before writing any Day-5 code

Three reasons, in the order they actually mattered:

**Runway.** Pro access winds down Aug 5 and 3D bugs are the kind that eat a
day with no AI help left after — the build sequence (spec §2) already
front-loads "highest 3D risk" reasoning into this exact slot. Day 5 is also
the first day nothing already-shipped depends on what gets built, i.e. the
first day actually safe to spend on a real engineering bet. Spending that
bet on a new dependency (R3F, Drei, a lighting/shader pipeline, instanced
mesh perf tuning) on a single remaining risk-tolerant day is a worse
trade than spending it on a feature built entirely from primitives already
proven out earlier in the build (`HeroStem`'s `pathLength` stroke-draw,
`JourneyRail`'s per-segment curve, both shipped Day 1 and Day 4).

**What the feature is actually for.** CLAUDE.md is explicit that this
portfolio's job is to *hold up under a conversation*, not to look
impressive from a distance — "a warm intro that leads to a call where I
can't speak fluently about what I built for 20+ minutes does more damage
than not having built it." A scroll-coupled SVG path with a documented,
independently-checkable progress formula (see verification, both ADR-0005
and this one) is a feature its author can derive on a whiteboard. An R3F
scene with lighting/shader behavior is a feature whose correctness lives
partly in a third-party renderer's behavior — a materially harder thing to
defend unscripted, for a materially smaller garden-metaphor payoff than the
list mode already provides.

**The bundle-isolation goal is met either way, but more cheaply.** Spec §13
requires R3F/Drei — if used — to be `next/dynamic`'d onto `/journey` only.
The SVG/CSS approach gets the same isolation (verified below) from Next's
ordinary per-route code splitting, with no dynamic-import boilerplate and,
more importantly, no client-side bundle cost at all: `/journey` grew by
2.3 kB across all three rungs, not the hundreds of kB an R3F+Drei scene
would add even code-split.

## Consequences

- **Spec §9 now describes a feature that wasn't built.** Rather than
  rewrite it wholesale under time pressure — the exact kind of shallow doc
  edit this build has repeatedly found and had to walk back (known-issues.md's
  "ADRs drifted after mid-build pivots" pattern) — §9 gets a short pointer
  comment to this ADR instead. This ADR is the authoritative record of what
  actually shipped; §9's prose is left as the original design intent, not
  silently edited to match reality after the fact.
- **The sun/moon-as-theme-toggle idea is dropped, not deferred.** It only
  made sense as an in-scene control inside the tulip field; without that
  scene there is nothing for it to be "in." The nav's existing `ThemeToggle`
  (shipped Day 1, ADR-0002) remains the site's only theme control. No gap:
  every page including Journey already has it.
- **Rung 4 (idle sway/parallax, seasonal green progression) is
  designed-not-built for today.** Both are additive to the current
  component (a `useFrame`-equivalent idle rAF loop layered on top of the
  existing scroll-driven one; a per-node hue interpolation added to the
  existing leaf/bloom color assignment) and neither changes the progress
  model or the DOM contract, so picking this back up later — Aug 4's polish
  pass, or the Aug 5 buffer — is a real option, not a rewrite.
- **No test harness change.** Same reasoning as ADR-0005: verification here
  is measurement-based (geometry, formula replication, Lighthouse), not unit
  tests, because the repo has none and the runway doesn't justify adding one
  for CSS/scroll-position logic.

## Verification

**Measured, in the browser, on both `localhost` and the deployed origin
(https://portfolio-plum-pi-23.vercel.app/journey):**

- Additive-layer contract: `[data-journey-scene]` is `aria-hidden="true"`,
  `pointer-events: none`, contains zero focusable elements, and List mode's
  10 milestones remain fully present in the prerendered HTML — confirmed by
  grepping the build output and by DOM inspection on the live origin.
- Progress model: the stem-draw, leaf-sprout, bloom-open, and bud-turn
  formulas were each independently re-implemented in a standalone script
  (not calling into the shipped component) and run across 8–15 scroll
  depths per rung. All four are monotonic, reach exactly 1 at their
  intended milestone, and hold flat afterward with no regression or
  overshoot on further scroll — the same measurement discipline ADR-0005
  used for the stem-segment geometry.
- Bundle: no `three`/`@react-three` in the dependency tree (unchanged from
  ADR-0005's own check). `/journey`'s route JS: 479 B (Day 4 baseline) →
  1.7 kB (Rung 1) → 2.17 kB (Rung 2) → 2.83 kB (Rung 3). Landing and
  Projects unchanged at 565 B / 268 B across all three commits — code
  splitting by route, no `next/dynamic` needed since nothing heavy was
  added.
- Theming: `--brand` (the stem's stroke color) was confirmed to resolve to
  its dark-theme-lifted value on the deployed page after flipping
  `data-theme` — the token contract (spec §5) holds with zero
  scene-specific dark-mode code.
- Responsive: 375 px viewport on the deployed page shows no horizontal
  overflow with the scene mounted, including the leaves' ±15 px sideways
  offset from the marker column.
- Lighthouse, deployed `/journey`, mobile-simulated defaults (4× CPU
  throttle): **Accessibility 100, Best Practices 100, SEO 100, CLS 0** —
  meets spec §9/§14's verification gate. **Performance 74.** There is no
  pre-Day-5 Lighthouse number for `/journey` to diff against — a clean PSI
  baseline for this route was already tracked as deferred in
  `known-issues.md` before today — so this number cannot yet be cleanly
  attributed to today's change versus the page's pre-existing cost (10
  milestones' worth of prerendered content and connector blocks). Recorded
  rather than chased further under today's time-box; getting a same-day
  before/after number is worth doing later if Journey's performance
  specifically comes up in an interview.

**Not confirmable in this environment, same limitation ADR-0005 recorded:**
the harness's Browser pane cannot composite frames
(`document.visibilityState` stays `"hidden"`), so `requestAnimationFrame`
never fires here — the scroll-driven *animation itself* (smoothness, any
lag/jump, the sprout/bloom easing as it plays) was verified by replicating
its math standalone rather than by watching it run, and by a passive
`scroll`-listener-plus-rAF architecture chosen specifically because it's
the standard, lag-resistant pattern for this problem (the tech-reality-check
concern going into today). It still needs a human eye on the deployed URL
before this is called fully done. Likewise, `prefers-reduced-motion: reduce`
was verified by code inspection only — the check is an unconditional early
`return` before any DOM query or listener is attached, so the component
mounts to nothing under that setting by construction — but actually toggling
the OS setting and confirming needs the same human pass. Both are flagged in
`known-issues.md` rather than assumed.
