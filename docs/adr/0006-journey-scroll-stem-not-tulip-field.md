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

## Amendment, 2026-08-01 (Day 5, continued) — the field, built after all

**Status:** Accepted (amended, not superseded)

The Decision above held for the first half of Day 5: the stem (Rungs 1–3)
shipped as Journey's whole Signature moment, and the R3F tulip field was not
attempted. Later the same day, with the stem's join geometry cleaned up and
its content corrected, the field was revisited — not because the reasoning
above was *wrong*, but because that reasoning was about risk, and the risk
picture had changed by the time the field was actually attempted. The stem
was already shipped and proven; a field attempt that fought back could
degrade to a designed-not-built entry without losing anything already live —
the exact protection this ADR's own "Runway" reasoning described the stem
having relative to Days 1–4, now available to the field relative to the
stem.

**What shipped:** `components/journey/tulip-field.tsx`, a day/night field
mounted below the stem's own payoff (Present/bud) — built the same way the
stem was, not the way spec §9 originally described. SVG, CSS custom
properties recolored via a plain hex-lerp, and one `requestAnimationFrame`
loop that runs only for the ~1.5s of an active theme tween, not React Three
Fiber. `three`/`@react-three` remain absent from the dependency tree; the
"Why, decided before writing any Day-5 code" reasoning above (runway,
defensibility, bundle cost) applies exactly as written the first time —
here it argues for a specific implementation, not against building the
feature at all.

This reverses one specific Consequence recorded above: "the sun/moon-as-
theme-toggle idea is dropped, not deferred... there is nothing for it to be
'in.'" There is now a scene for it to be in. The in-field sun/moon is a real
focusable `<button>` writing the same shared `next-themes` store the nav's
`ThemeToggle` does (spec §12) — deliberately *not* wrapped in that control's
`startViewTransition` circle-reveal, since firing both that page-wide wipe
and the field's own local tween from the same click would compete for the
same visual moment. The field reacts to `resolvedTheme` generically
(wherever the change came from) rather than branching on which control fired
it: it snaps on mount, under reduced motion, or while not intersecting the
viewport, and only tweens a change that lands while visible — see the
component's own doc comment for the full rule and why that satisfies "never
mid-transition, never replayed" on scroll-in without any special-casing.

**Bundle, measured the same way this ADR measured the stem:** `/journey`
grew from 2.83 kB (end of Rung 3) → 3.1 kB (the stem-refinement/join-fix
pass) → 4.8 kB with the field added. Landing (565 B) and Projects (268 B)
are unchanged in the production build output — the same per-route
code-splitting argument this ADR already made for the stem covers the field
too, with no `next/dynamic` needed.

Rung 4 (idle sway, seasonal green progression) remains designed-not-built,
unaffected by this amendment.

**Verified in the browser** (same non-compositing-tab limitation as above,
so the tween's *animation* itself still needs a human pass on the deployed
URL): both sun/moon controls are real, independently-focusable `<button>`s
correctly exposed in the accessibility tree; clicking the in-field button
flips `data-theme` and `aria-pressed` and resolves every visual channel
(sky gradient stops, ground fill, all three tulip-color CSS custom
properties, sun/moon opacity crossfade) to the exact target palette in one
step — the expected "snap" path, since `IntersectionObserver` does not fire
in this environment and the field is therefore never observed as visible.

## Amendment, 2026-08-01 (Day 5, cleanup) — the field rebuilt again, sun/moon dropped for real this time

**Status:** Accepted (amended, not superseded)

The field above shipped and was verified, but it was reworked twice more
the same day, both in the Day-5 cleanup pass this ADR's own Consequences
section already points to for other reasons (the stem-restoration work,
and the ten flower/leaf glyphs coming out — see `known-issues.md` and
`docs/session-notes.md`'s Day 5 cleanup entry). This amendment records the
part of that pass that hit the field's architecture directly, which
neither of those two docs had captured and this ADR's first amendment
still describes as current.

**What changed, commit by commit** (`git log --follow -- components/journey/tulip-field.tsx`):

- [`59abbd8`](https://github.com/adithiB/portfolio/commit/59abbd8) —
  the end-of-page illustrated scene this ADR's first amendment describes
  (a bordered sky+ground container, scrolled down to) was replaced with a
  `position: fixed`, `pointer-events: none`, `z-index: -10` ambient band
  pinned to the viewport bottom, ~17vh tall, present at every scroll
  depth rather than at the end of the page. **The in-field sun/moon was
  removed in this same commit** — the redesigned band has no sky for one
  to belong in, and a permanently on-screen fixed button is exactly the
  floating-control anti-pattern spec §16 warns against. The nav
  `ThemeToggle` became the site's sole theme control again, reversing
  this ADR's first amendment back to its own original Decision. No
  functional gap: the nav toggle was already present on every page,
  including this one.
- [`6d08188`](https://github.com/adithiB/portfolio/commit/6d08188) — the
  scattered row of ten flower/leaf glyphs (also part of the first
  amendment's "what shipped") came out; see `known-issues.md`'s entry on
  the still-open footer redesign for why, and for the intended eventual
  end state (a soft, blurred silhouette band, not built).

**What the field is today:** no sky, no tulip-colored instances, no
sun/moon, no flower glyphs — only a ground-color gradient (hex constants
`DAY_GROUND`/`NIGHT_GROUND` in `tulip-field.tsx`, not `tokens.css`
variables; flagged as a token-rule exception rather than silently
accepted) that fades to transparent before the top of the band, plus a
few night-only fireflies. `§12` simplifies as a result: with the band
always on screen, "tween iff visible" collapses to "always tween" (reduced
motion and first paint still snap), so `IntersectionObserver` is no longer
part of this component at all — the opposite of the first amendment's
"only tweens a change that lands while visible."

**Why this amendment exists rather than a silent edit:** the first
amendment above is now wrong on five specific claims — the sun/moon
control, the sky/tulip-color channels the click resolves, the
`IntersectionObserver` visibility gating, the scroll position (end-of-page
vs. always-fixed), and the bundle number below — and `app/journey/page.tsx`
already refers readers to "ADR-0006 (and its amendments)", plural,
anticipating that a second one belonged here. Per this build's own
convention (ADR-0004, ADR-0005), a reversal is recorded, not quietly
corrected in place.

**Bundle, measured the same way:** by the end of the cleanup pass,
`/journey` measured 3.91 kB route JS / 143 kB First Load (`docs/session-notes.md`,
Day 5 cleanup) — down from the first amendment's 4.8 kB, consistent with
removing the glyph row and the sun/moon button rather than adding to them.
Landing (565 B) and Projects (268 B) were unchanged. This is itself now a
Day-5 number; see `known-issues.md` and the README for later, further-drifted
figures that postdate this amendment and have not been reconciled against
it.

**Lighthouse:** the first amendment recorded Performance 74 with the
sun/moon field still mounted. Two runs later the same day, after this
rebuild, `docs/session-notes.md` records 94 and 95 on the same URL/tool —
consistent with dropping the glyph row and the button, but explicitly
*not* attributed to that cause on the strength of two runs alone (see that
entry, and `known-issues.md`, for the honest "measured, not proven" framing
and the still-open PSI-baseline gap).

**Not reconciled by this amendment:** whether the always-tween /
always-visible field changes anything about ADR-0003's Lenis interaction
story. It doesn't appear to — the field still reads no scroll position —
but that ADR still describes the field as driven by a `useFrame`-equivalent
loop inside an R3F scene, which was never accurate even before this
rebuild and needs its own fix, not one bundled into this amendment.

## Amendment, 2026-08-05 — the "no test harness" note above is now stale

**Status:** Accepted (amended, not superseded)

The Decision section's Consequences recorded "the repo has none and the
runway doesn't justify adding one" as the reason Journey's scroll-position
logic was verified by measurement rather than by unit tests. That's still
true for Journey specifically — a scroll-driven SVG/CSS animation's
correctness lives in what renders in a real browser frame, which is exactly
what the Verification section above already covers by re-implementing the
progress formulas standalone and by a human pass on the deployed URL, not
something a Vitest run over jsdom would add confidence to. But the
surrounding claim, that the repo carries no test harness at all, is no
longer accurate as of 2026-08-05: Vitest is now configured
(`vitest.config.mts`) with 22 unit tests across the three pure/deterministic
modules in the chat widget — `lib/chat/loop.ts` (the tool-calling loop
guard: bounded rounds, dropped excess calls-per-round, the wall-clock
budget cutoff), `lib/chat/rate-limit.ts` (the sliding-window math), and
`lib/chat/tools.ts` (the enum-validated `link_to_section` arg resolver) —
plus a GitHub Actions workflow (`.github/workflows/ci.yml`) running lint,
typecheck, and test on every push/PR. Journey's own logic remains
untested by design, for the reason already given above, not because the
runway argument still holds in general.

## Amendment, 2026-08-05 — the human visual sign-off happened

**Status:** Accepted (amended, not superseded)

The Verification section above, and every prior amendment, left one item
open: "it still needs a human eye on the deployed URL before this is
called fully done." That happened today. Adithi watched
`https://portfolio-plum-pi-23.vercel.app/journey` directly on both a
desktop-width window and a mobile viewport and confirmed the stem/tulip-
field animation renders correctly on both — no doubled or missing shapes,
no jump or lag in the growth, reads as intended. Closed in
`docs/known-issues.md` rather than re-litigated here; see that entry for
the one piece this pass didn't cover (an explicit live OS-level
`prefers-reduced-motion` toggle, as opposed to the already code-verified
early-return branch).
