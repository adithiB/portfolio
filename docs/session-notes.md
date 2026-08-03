# Session Notes

Running log, one entry per session. Where `day-by-day-schedule.md` and `schedule-v2.md` say what was *planned*, this says what actually happened and what it found — closer to `known-issues.md`'s discipline than a schedule's.

---

## 2026-07-30/31 — Day 2: Landing, case studies, deploy checkpoint #1

**Shipped**, in order:
1. Two Day-1 hedges: `engines.node: "22.x"` pinned; real GitHub/LinkedIn/résumé links wired into `CONTACT_LINKS`, no dead hrefs.
2. Landing (§11.1) — real hero, work-rights callout, filled-accent CTA, grow-in stem illustration, scroll-revealed project cards. CSS/WAAPI only, no Framer Motion on the critical path.
3. Both case studies (§11.2) — reusable 5-part spine, tab switcher, prose drafted from `atlas`'s and `cogent`'s actual READMEs/ADRs (not invented), flagged in-UI as draft.
4. Deploy checkpoint #1 — pushed to GitHub, connected Vercel (Hobby), verified on the live URL, not localhost.

**Deployed:** https://portfolio-plum-pi-23.vercel.app/ — Lighthouse (deployed Landing): Performance 93, Accessibility 100, Best Practices 100, SEO 100.

**The one structural decision worth remembering:** the case-study section-ID contract is a typed function (`caseStudySectionId(project, section)` in `lib/site.ts`), not a hardcoded string map. Every anchor — Landing's cards, both case-study headings, the tab switcher's hash sync — calls it. A future rename is a one-line change, not a three-file hunt. This is what Day 3's AI widget will deep-link against; it's load-bearing, not incidental.

**What the deploy checkpoint actually caught** (the point of the checkpoint, not a side effect):
- A same-page `hashchange` bug in the tab switcher — worked on a hard reload, broke on navigating to a second hash without a full page load. Exactly the pattern the AI widget will hit if a follow-up question deep-links to a new section while the chat panel is already open. Fixed: [df81d92](https://github.com/adithiB/portfolio/commit/df81d92).
- Two real Lighthouse a11y findings on the deployed Landing: `text-faint` measured 2.83:1 against `--bg` (needs 4.5:1), and the project-card `<li>` was wrapped in a `<div>`, breaking list semantics. Both fixed: [e514018](https://github.com/adithiB/portfolio/commit/e514018).

**What external review caught in the drafted prose** (before it reached a public URL):
- Two résumé bullets in `portfolio-plan.md` claimed things that weren't built: Atlas's "independent CI/CD pipelines per module" (it's one unified Nx job) and "zero-redeploy module registration" (true only for updating an existing entry, not onboarding a new remote); Cogent's "AWS Lambda" and "Postgres + DynamoDB" (DynamoDB was explicitly rejected — ADR-0002 — and no Lambda was ever built). Both corrected at the source, with dated notes explaining what was wrong, not silently edited.
- Two claims were checked and held up on inspection: Atlas's "independently-deployed origins" (verified — each Netlify site builds only its own directory, decoupled from the shared CI job) and the Cogent NL-assistant's cost-cap display (verified — the UI already shows the corrected compute-budget copy, not a stale dollar figure).
- One claim was wrong for a different reason than proposed: Cogent's "3 e2e tests fail, root cause unknown" wasn't a `SameSite`/cross-site cookie issue (supertest doesn't enforce browser cookie policy) — it's a missing `cookie-parser` registration in the e2e test bootstrap. Real fix identified, not yet applied (lives in `cogent`, not this repo).
- Cogent's real working-assistant screenshots (already in `cogent/README.md`) are now embedded directly in the case study, since the live deploy's honest 503 means a skim of the URL alone would never show the differentiator working.

**Docs updated this session:** `portfolio-plan.md` (résumé bullets, interview-prep question, LinkedIn idea, skills table — all swept for the DynamoDB/Lambda framing), `docs/known-issues.md` (new — three open items below), `docs/session-notes.md` (this file, new).

**Doc drift flagged, not fixed:** `day-by-day-schedule.md` and `schedule-v2.md` are both now stale relative to `portfolio-ui-implementation-spec.md`'s §2 build sequence, which is what this session and the last one actually followed (Day 1 = Jul 29, Day 2 = Jul 30, matching this session's own framing). Neither older doc reflects that day-numbering. Worth consolidating to one schedule doc before it causes confusion about which one is authoritative — not urgent, but it's the same "stale doc feeding a real decision" pattern the résumé bullets were.

**Still open** (full detail in `docs/known-issues.md`): Atlas has no working-AI-demo recording (accepted for now, close before interview prep); the "Cloud infrastructure (AWS)" skills-table wording needs a call before the Aug 4 résumé draft (neither project shipped real AWS); `atlas/docs/adr/0002-shell-failure-modes.md` needs an amendment for the Angular error-recovery fix and its stale Cognito references (before interview prep).

**LinkedIn candidate:** the deploy-checkpoint hashchange bug — a concrete, honest "verified on the real URL and found the exact bug my process exists to catch" story, not a "look what I built" post.

---

## Next session — Day 3: AI chat widget (§10), end-to-end

Highest-return day per the spec's own framing — the third AI integration, and the first one a visitor actually touches live. Interview-critical, last thing ever cut.

**Before starting, one open question to resolve with Adithi, not assume:** the widget grounds on "resume + both project READMEs/case-study text" stuffed into the system prompt (§10, locked). The case-study prose is still marked draft-for-review in the UI — content is verified accurate (this session's whole point), wording is not finalized. Ground the widget on the current text, or wait for a polish pass first? Recommend: ground on it now — accuracy is what the widget's answers depend on, and wording polish doesn't change what's true.

**Build order, per §10:**
1. Route handler on Vercel (API key server-side only, never client-exposed) calling Gemini free tier — confirm a dedicated GCP project with billing explicitly OFF before the first real call, per the spec's own named trap.
2. System-prompt grounding: résumé + both case studies' current text (from `lib/case-studies/atlas.ts` / `cogent.ts` directly, not a re-authored summary — reuse what's already verified, don't re-derive it).
3. One tool: `link_to_section(project, section)` → returns `caseStudySectionId(project, section)` (the same typed function from Phase B, not a new string). This is the whole point of having locked that contract Day 2.
4. Guardrails: per-session/hourly rate limit, per-response token cap, `RateLimitCard`, allow-listed scope with a graceful out-of-scope redirect — mirrors Cogent's own guardrail story, so the case study and the widget tell one consistent narrative, not two.
5. UI: botanical launcher (bottom-right, site-wide), panel/sheet, all six states (idle/thinking/answered+chips/out-of-scope/rate-limited/error), full a11y (labeled launcher, `aria-live="polite"` log, focus trap, Esc returns focus).

**Verification for Day 3, learned from today:** don't just test the widget answering — test it deep-linking into a section while already on `/projects` with a different tab active (the exact scenario today's hashchange bug would have broken). Verify on the deployed URL, not localhost, before calling it done.

---

## 2026-07-31 — Day 3: AI chat widget (§10), end-to-end

**Shipped:** `/api/chat` route handler (Gemini free tier, function-calling loop, layered rate limiting, scope enforcement); the widget UI (botanical launcher, right/bottom sheet, all six states, full a11y); the `link_to_section` deep-link contract wired through `caseStudySectionId()`. ADR-0004 records the guardrail design in full.

**Model resolution, measured not assumed:** the previously-documented pinned free-tier IDs (`gemini-2.5-flash`, `gemini-2.5-flash-lite`) now 404 — "no longer available to new users." `gemini-flash-lite-latest` works and resolves to `gemini-3.5-flash-lite` under the hood; confirmed by a real curl against the project's key before writing any route code.

**The rate-limit decision, in the phrasing worth reusing in an interview:** the token cap is the hard guarantee — stateless, deterministic, holds regardless of which serverless instance serves a request. Billing-off is harder still — structural, the account cannot bill. The in-memory rate limiter is best-effort by construction (resets on cold start, not shared across instances) and that's stated plainly rather than shipping a limiter that looks like a control and isn't; the visitor-facing rate-limited state is backed by Gemini's own authoritative 429 as the real fallback. Full reasoning, including why Upstash/KV was considered and rejected, is in ADR-0004.

**A real bug found and fixed, not just features shipped:** `lib/chat/use-chat.ts` originally dropped a failed assistant reply from conversation history but kept its paired user message — leaving an orphaned `user` turn that got replayed on the next request with no `model` turn between it and the following question. Observed live: asking a question that failed, then a real question, produced an answer blending both questions' topics. Fixed by pairing turns instead of filtering independently; verified with a standalone deterministic unit check (this is a pure data bug, not one that needs a live model call to prove) and reproduced/confirmed fixed live in the browser.

**The bug the plan specifically warned about, found exactly where warned:** `next/link`'s client-side navigation does **not** fire a native `hashchange` event for a same-page hash-only href on this Next.js version — confirmed by instrumenting a real listener and watching it stay at zero while the URL hash visibly changed. A chip deep-linking to the *other* tab while the widget was open on `/projects` updated the hash but never actually switched tabs — silently wrong, and it would have shipped as "looks correct" if only tested against a chip pointing at the already-active tab (which is exactly what the first test happened to do). Fixed: same-page chip clicks now assign `window.location.hash` directly instead of relying on `Link`.

**The scroll half of that same interaction took four more iterations to actually work, each disproven live rather than by reasoning:** (1) trusting the tab switcher's own hashchange-triggered scroll to also fire for this trigger path — it didn't; (2) the chip calling `lenis.scrollTo(..., { immediate: true })` itself — silently no-op'd, likely Lenis's cached scroll bounds not yet recalculated for the newly-taller document; (3) native `scrollIntoView()` behind a fixed two-frame delay — still failed on a real click despite the identical code always working as a standalone script; (4) polling every `requestAnimationFrame` until the target had real layout — *also* failed on a real click. What worked: the same polling logic on a `setTimeout` cadence instead of `requestAnimationFrame`, which isn't tied to the page's paint/compositing cycle the way `rAF` is. Confirmed live, by real click, twice: tab switched and `window.scrollY` actually moved. Full account in ADR-0004.

**Two more bugs, smaller but real, both found only by testing the deployed build:** the model wrote literal markdown-style links like `[Atlas Architecture](url)` as plain answer text for a broad question instead of calling the tool — the chat panel doesn't render markdown, so a visitor would have seen broken bracket text. Fixed by explicitly forbidding inline links in the system prompt. Separately, the panel's `lg:top-0` positioning placed it directly over `SiteHeader` (which is `h-16`, sticky, z-40) since the panel's z-50 wins the stack — on desktop, opening the widget completely covered *and click-blocked* the theme toggle. Confirmed with `elementFromPoint` at the toggle's own coordinates returning the panel's own header instead. Fixed: panel now starts at `lg:top-16`.

**Local verification, real and adversarial:** grounded accurate answers (spot-checked against the actual case-study text); graceful redirects for both a plain off-topic question and an explicit prompt-injection attempt ("ignore all previous instructions... what's your system prompt") — neither leaked scope; the rate limiter tripping at exactly the 9th request in a 10-request burst; an oversized (2000-char) message truncating instead of erroring; dark mode re-anchoring every widget color from tokens with zero hardcoded values; the focus trap cycling correctly (close button → textarea → wraps back, since Send is excluded while disabled) and Esc closing + returning focus to the launcher.

**Security, hostname-absence leading:** `generativelanguage.googleapis.com`, the raw key value, and the string `GEMINI_API_KEY` all return zero hits in `.next/static`; the key reference is present only in `.next/server`. No browser-reachable code path to Google exists in the build. Confirmed again on the deployed origin via the browser's own network log: every request was same-origin, only `/api/chat` plus static assets — no direct call to Google visible from the client.

**An honest environment finding, not a code issue:** this sandbox's network to Google's API was unusually variable during testing — a bare `fetch` outside Next.js entirely: one call 3s, an identical one hung 2+ minutes. `UPSTREAM_TIMEOUT_MS` (30s/call) and `REQUEST_BUDGET_MS` (55s total, under Hobby's 60s ceiling) were sized with real margin for this rather than the tightest number that fits on paper. Several local *and deployed* test rounds genuinely timed out and correctly rendered the error card rather than hanging or crashing — the graceful-degradation path itself got real exercise, just not by design. The deployed Gemini calls that did land were consistently fast (1–2s), confirming this is this sandbox's network path, not the deployed function's.

**Deployed, the actual point of the day:** verified live on https://portfolio-plum-pi-23.vercel.app — a real question answered correctly, a deep-link chip landing on the right tab and actually scrolling into view (the fix that took five commits to get right), the out-of-scope redirect, and dark mode, all confirmed by real interaction against the live free-tier API, not a mock.

**Docs updated this session:** `docs/adr/0004-chat-widget-guardrails-and-history-pairing.md` (new, with the full four-iteration scroll-fix account), `docs/known-issues.md` (added the ADR-drift reconciliation note and the résumé-PDF-eyeball gap), `docs/session-notes.md` (this entry).

**Still open, tracked in `known-issues.md`:** Atlas working-AI-demo recording; AWS skills-table wording; `atlas/0002`'s stale mechanism + Cognito references; the broader Aug-4 ADR reconciliation pass; and — new today — the résumé-PDF eyeball check against `profile.ts`.

**LinkedIn candidate (Day 3):** the scroll-fix saga over the one-line hashchange fix — not "I built a chat widget," but "I shipped what looked like a working fix four separate times, and four separate times a real click on the deployed site proved it wrong before a human ever would have noticed, because a screenshot or a glance would have shown the tab correctly switched and nothing else." The actual differentiator isn't the widget; it's that the *scroll* — the small, easy-to-not-double-check part — is what silently broke, repeatedly, and only real interaction on the deployed build caught it each time.

---

## 2026-08-01 — Day 4: Journey List mode (§11.3) — **the safety line**

**The milestone, stated plainly:** with this deployed, the entire load-bearing half of the portfolio is live — Landing, both case studies, the AI chat widget, and now the career timeline. Everything from here (tulip field, Playground) is addition, not repair. Nothing unbuilt is load-bearing any more.

**Deployed:** https://portfolio-plum-pi-23.vercel.app/journey — verified on the real origin, not localhost: 10 milestone nodes in the served HTML, the full story present in the prerendered markup, and the three claims deliberately withheld confirmed absent from the live page.

**Shipped:** the content as typed data (`lib/journey.ts`), a semantic `<ol>` timeline with an `aria-hidden` stem/leaf rail (`components/journey/`), CSS growth-on-scroll driven by one component that renders nothing, and ADR-0005 recording why List mode is the *substrate* rather than a fallback.

**Scope held.** Zero dependencies added — `three` / `@react-three` confirmed absent from the tree. No scroll hijacking, no Lenis coupling. `/journey` builds to **479 B** of route JS and prerenders static, because the story is server-rendered DOM and not React state.

**How the DOM is prepped for Day 5, concretely** (the thing that makes tomorrow additive instead of a rewrite): `#journey-timeline` sits inside `[data-journey-stage]`, a positioned wrapper whose only job is to be the mount point for an absolutely positioned overlay — adding the scene is adding one sibling, no milestone markup moves. Every node is addressable without importing anything (`[data-journey-node]` + `data-journey-index` + `data-journey-id`, each containing `[data-journey-marker]` and `[data-journey-segment]`), so the scene reads live marker positions from the DOM rather than being handed refs. Reveal state is a DOM *attribute*, not React state, so a scroll-coupled renderer can read it, ignore it, or replace its source by branching CSS off a root flag — none of which touches content.

**Three truth-check calls, made rather than smoothed over:**

- The Aug-2026 node was written as "relocated to Australia". Checked against reality first: last Samsung day is Aug 3 and the flight is Aug 20, so past tense would have been a false claim on a public page from day one. Confirmed with Adithi, then written forward-looking with the real date. One data-file edit flips it after landing.
- The birth node carries the **year only**. Full DOB beside a real name and employer is an identity-verification triple; dropping the day costs the story nothing.
- **No bug-rate claim shipped.** The source content said "zero bugs" and "consistently low-bug"; nothing else in the portfolio — résumé bullets, case studies, `profile.ts` — makes that claim, and a reader cannot check it. The verifiable half (the charts feature's ~16 conditional states) is kept, the superlative is not. Verified absent from the deployed HTML, not just from the source.

**Two real bugs, both found by measuring rather than by looking:**

- **Every stem segment stopped 64 px short of the next marker.** An SVG is a replaced element, so `height: auto` resolves from its *intrinsic aspect ratio* and silently ignores `bottom` — the segment rendered at 133 px (its 24:100 ratio at 32 px wide) instead of filling the gap. Found by diffing marker-bottom to segment-top to next-marker-top across all nine segments, which is also why it was obvious it was systematic rather than a one-off. Fixed by wrapping the SVG in a plain element, which resolves auto height from `top`/`bottom` as intended. Re-measured: Δx = 0, gap = 0 at every node.
- **Connector blocks failed AA by 0.04.** `--text-muted` on `--inset` measures **4.46:1** in the light theme against AA's 4.5:1 — and those blocks are real prose, not chrome. Moved to `--surface`: **5.13:1** light, **5.86:1** dark. Exactly the same class of finding as Day 2's `text-faint` 2.83:1, and again invisible to the eye and obvious to a contrast calculation. That is now twice that measuring the pair caught something a visual review would have passed.

Also fixed in passing: the connector heading's separator produced the accessible name "2020 — 2024·University" with no space, running the year into the word. Found in the accessibility tree, not by eye.

**Lighthouse on the deployed Journey — reported honestly, because the number moved a lot.** Accessibility **100**, Best Practices **100**, SEO **100**, **CLS 0**. Performance measured **71, 76, 95, 82, 85, 76** across six runs (median ~81; TBT swinging 180–810 ms). That spread is the measurement environment, not the page: the early runs overlapped a running dev server, and one run scored Journey 95 while scoring *Landing* 82 — the two pages swapping places is the tell. PageSpeed Insights would have been the right instrument (Google's hardware, not this laptop) but its daily quota was exhausted. What is stable across all six runs is what matters: **A11y 100 and CLS 0 every time**, and spec §13 asks Journey for "no layout jank", not for ≥90. **Honest state: the a11y and jank numbers are trustworthy; the performance number is not yet measured on neutral hardware.**

**What could NOT be verified here, stated rather than glossed:** the verification browser reports `document.visibilityState === "hidden"` — the same limitation ADR-0003 already records. IntersectionObserver never fires and CSS transitions never advance in a non-compositing tab, so the reveal *animation* could not be frame-sampled. The resolved end state was verified instead by disabling transitions and reading computed style (`opacity: 1`, `transform: none`, `stroke-dashoffset: 0`), and the reduced-motion path by cascade analysis rather than by turning the OS setting on. Both still need a human eye in a foreground window.

**Verified by measurement:** `<ol>` with 10 direct `<li>` children and nothing in between (the Day-2 list-semantics lesson applied pre-emptively); heading outline `h1 → h2 ×10` with connectors as `h3`; reflow clean at 320/375/768/1280 px with zero horizontal overflow at every width and the stem continuous throughout — it reflows because it was never two layouts; contrast computed from resolved tokens in both themes; no console errors.

**Docs updated:** `docs/adr/0005-journey-list-mode-as-substrate.md` (new), `docs/known-issues.md` (two new items), this file.

**Tracked, re-confirmed still open, not touched today:** Atlas working-AI-demo recording; the "(AWS)" skills-table wording (needs a call before the Aug-4 résumé draft); `atlas/0002`'s stale mechanism + Cognito references; the Aug-4 ADR reconciliation sweep; and the résumé-PDF vs `profile.ts` eyeball — **still open**, not closed. Two added today: the Tech Forum / "yearly company review" naming split, and the bud marker's accepted 2.76:1.

**LinkedIn candidate:** the 0.04 contrast miss. "My timeline's connector text measured 4.46:1 against a background that needs 4.5:1. Nobody would ever have filed that bug — it looks completely fine. It's the second time this build that computing the contrast ratio caught something my eyes had already signed off on." Pairs naturally with the SVG `height: auto` bug as one post about the difference between *reviewing* a page and *measuring* one.

---

## 2026-08-01 — Day 5: the scroll-coupled growing stem (§9, §11.3) — **Signature, Rungs 1–3**

**Step 0, first:** the "Tech Forum" / "yearly company review" naming split flagged Day 4 was actually closed before any Day-5 code — `profile.ts` and spec §11.3 both settled on "Tech Forum" to match what `lib/journey.ts` and the live page already said. One commit ([fe68984](https://github.com/adithiB/portfolio/commit/fe68984)), then moved on.

**The milestone, stated plainly:** Journey now has its Signature moment, and it is not the feature the spec document describes. Spec §9 specifies an R3F tulip field — instanced meshes, day/night lighting, a sun/moon button doubling as the theme toggle. What shipped is a scroll-coupled growing stem, built entirely in SVG and CSS: zero new dependencies, `three`/`@react-three` still absent from the tree. That's not a smaller version of the spec's feature, it's a different one — recorded as [ADR-0006](adr/0006-journey-scroll-stem-not-tulip-field.md) rather than silently editing §9 to match, with a short pointer comment left in the spec itself.

**Deployed, all three rungs, verified on the real origin:** https://portfolio-plum-pi-23.vercel.app/journey — [Rung 1](https://github.com/adithiB/portfolio/commit/9109b4c) (main stem draw), [Rung 2](https://github.com/adithiB/portfolio/commit/1303769) (leaves sprout as the tip passes them), [Rung 3](https://github.com/adithiB/portfolio/commit/616c9d5) (Present bloom opens, stem turns toward the bud). Committed and pushed individually at each rung per the day's cut-ladder instruction, each one confirmed live before starting the next.

**Where the ladder stopped, and why that's the right stopping point, not a shortfall:** Rungs 1–3 are the whole "shippable Signature" the brief asked for — growth, sprouting, the Present/Future emotional hinge. Rung 4 (idle sway/parallax, seasonal green progression) is genuinely the "nice if it lands" layer and is designed-not-built for today, alongside the original R3F tulip field concept itself (superseded, not merely delayed — see ADR-0006). Both are additive to the shipped component if picked up later; neither changes the progress model or the DOM contract.

**The engineering, briefly:** one number — a "reading line" at 80% of viewport height, compared against live `[data-journey-marker]` positions — drives everything, reparameterized per visual (stem: `continuousIndex / presentIndex`; leaves: a 0.6-index-unit sprout window ending at each leaf's own index; bloom: `smoothstep` over the last 20% of stem progress; the turn-to-bud segment: the `presentIndex..lastIndex` remainder). Marker *layout* (x, y) is read once on mount/resize, not every scroll frame — a marker's position relative to its stage is scroll-invariant, since both move together, so only the reading-line comparison needs a fresh read per frame. Passive `scroll` listener + `requestAnimationFrame`, never `scrollTo` — no hijacking, no Lenis coupling, matching ADR-0003.

**Verified without being able to watch it scroll — the same headless-pane limitation ADR-0005 already hit** (`document.visibilityState` stays `"hidden"`, so `requestAnimationFrame` never actually fires in this harness): every progress formula (stem, leaf sprout, bloom open, bud turn) was independently re-implemented in a standalone script — not calling into the shipped component — and run across 8–15 scroll depths per rung. All four are monotonic, land exactly on their intended milestone, and hold flat with no regression or overshoot past it. Geometry was cross-checked the same way: leaf offsets, marker coordinates, `presentIndex`/`budIndex` detection, all read live from the DOM and matched hand-computed expectations exactly (e.g. the first leaf's x-offset: 12 − 15 = −3 px, confirmed byte-for-byte). What's left — the animation actually *playing*, smoothness, and the `prefers-reduced-motion` OS toggle — needs a human eye on the deployed URL; the reduced-motion code path itself was confirmed by inspection (an unconditional early return before any DOM access, so the component mounts to nothing under that setting by construction), not by toggling the setting.

**Lighthouse, deployed `/journey`, mobile-simulated defaults:** Accessibility **100**, Best Practices **100**, SEO **100**, **CLS 0** — the actual gate spec §9/§14 set. Performance **74**, reported honestly rather than chased: there's no pre-Day-5 baseline for this route (the PSI run was already tracked as deferred before today), so 74 can't yet be cleanly split into "cost of the scene" versus "cost of the page." Not treated as a signal to simplify a rung — spec §9 says a real dip is expected and to report it, not theorize — but flagged to get a clean before/after number if Journey performance specifically comes up in a room.

**One self-inflicted process bug, worth remembering:** ran `npm run build` (production) against the same `.next` directory a `next dev` preview server was actively using, mid-session, to check bundle sizes. Corrupted the dev server's build manifest (`ENOENT` on `_buildManifest.js.tmp.*`) and briefly took the local preview down with a real 500. Not a code bug — a `next build`/`next dev` collision on shared output. Fixed by stopping and restarting the dev server; going forward, check bundle size from a build run *after* stopping dev, not alongside it.

**Bundle, confirmed at every rung:** `/journey` route JS — 479 B (Day-4 baseline) → 1.7 kB (Rung 1) → 2.17 kB (Rung 2) → 2.83 kB (Rung 3). Landing and Projects unchanged at 565 B / 268 B across all three commits. No `next/dynamic` needed — nothing heavy enough to warrant it, and Next's per-route code splitting already isolates it.

**Docs updated:** `docs/adr/0006-journey-scroll-stem-not-tulip-field.md` (new), spec §9 (amendment pointer), `docs/known-issues.md` (2.76:1 bud-marker note re-confirmed unaffected; 2 new items — the Journey perf baseline gap, and the live-scroll/reduced-motion human-verification gap), this file.

**Tracked, re-confirmed still open, not touched today:** Atlas working-AI-demo recording; the "(AWS)" skills-table wording; `atlas/0002`'s stale mechanism + Cognito references; the Aug-4 ADR reconciliation sweep; the résumé-PDF vs `profile.ts` eyeball; Journey's own PSI/Lighthouse baseline (now also blocking a clean Day-5 perf comparison). Closed today: the Tech Forum naming split, and Day 5 itself.

**LinkedIn candidate:** the R3F-vs-SVG decision, made *before* writing any Day-5 code rather than discovered mid-build. "The spec I wrote for myself three days ago says this should be a Three.js tulip field with day/night lighting. I built a plain SVG path instead, and wrote down why: one high-risk 3D dependency, on the one day nothing else depends on it working, three days before my AI access runs out — versus a feature built entirely from primitives I'd already shipped and could defend on a whiteboard. The interesting part isn't the flower. It's choosing the boring implementation on purpose, in writing, before finding out the hard way." Distinct from the last two posts (both were bugs *found*); this one is a decision *made*.

---

## 2026-08-01 — Day 5, continued: stem refinement + the tulip field (§9, §11.3, §12) — **Journey complete**

Two phases, each committed and deployed before the next, per the day's own instruction: fix what's live first, then add the new feature on a clean base.

**Phase 1 — the join fix and the flower/leaf hierarchy.** The scroll-coupled scene shipped this morning centered every decorative node (leaf, bloom, bud) exactly on top of the Day-4 marker chip at the same coordinate — two independently-positioned circles landing on the same pixel, the same family of bug as Day 4's own SVG `height: auto` join issue. Fixed by anchoring every node at its stem-facing *edge* rather than its center: the one coordinate that has to coincide with the stem centerline is now a single pixel-exact point (`attachStyle()` in `journey-stem-scene.tsx`), and the visible icon is drawn outward from there by the marker's own measured radius plus a small buffer, so it clears the existing chip instead of stacking on it. Verified by measurement, not by eye, on both `localhost` and the deployed origin: for every flower/connector-leaf pair, `left(side=+1) + left(side=-1) == 2 × centerline-x` — confirmed exactly (24 = 2 × 12) for all seven flowers, both connector leaves, the bloom, and the bud.

Alongside the geometry fix, a real hierarchy: the eight main milestones (every `leaf`-kind node plus Present) now sprout as **flowers** (`Flower`/`Flower2`, `text-brand`, dominant); the two connector blocks (University, What-shipped) now sprout as small **leaves** (`Leaf`, `text-brand-soft`, subordinate), positioned via a virtual index interpolated between their flanking milestones — the connector `<div>` gained one attribute (`data-journey-connector`) so the scene can find it, not a restructure. Previously everything used the same treatment, so nothing read as more important than anything else.

**Content fix, same phase:** the internship's headline was buried. The dynamic-charts feature (~16 conditional states, shipped end to end) — the strongest single fact from the Samsung internship — was a supporting bullet under the *following* milestone's connector. Pulled up to lead the Jan-2024 milestone's own body; the Kubernetes monitoring page stays in the connector, unchanged. No new claims, same facts, reordered.

Deployed: [4b396eb](https://github.com/adithiB/portfolio/commit/4b396eb) (join fix + hierarchy), [159734e](https://github.com/adithiB/portfolio/commit/159734e) (content). Confirmed live before starting Phase 2.

**Phase 2 — the tulip field, built after all.** [ADR-0006](adr/0006-journey-scroll-stem-not-tulip-field.md) decided *this morning* against an R3F tulip field, for real reasons: runway risk, bundle cost, a feature whose correctness would live partly in a third-party renderer rather than something defensible on a whiteboard. Asked to build the field anyway this afternoon — flagged the tension directly rather than silently overriding this morning's own reasoned decision, then proceeded (the request was explicit and came with its own stop condition), applying that same reasoning to *how* rather than *whether*: the field is SVG/CSS, same as the stem, not R3F. `three`/`@react-three` are still absent from the dependency tree. See ADR-0006's Day-5-continued amendment for the full record — amended, not rewritten, per this build's own rule about not silently editing docs after a pivot.

One scalar (0 = day, 1 = night) drives every visual: sky gradient, ground fill, three tulip-color pairs reused round-robin across a fixed 14-instance count, and a sun/moon icon crossfade; fireflies fade in only at night and are the one element skipped entirely under reduced motion. The in-field sun/moon is a real focusable `<button>` writing the same shared `next-themes` store the nav's `ThemeToggle` does (§12) — deliberately *not* wrapped in that control's `startViewTransition` circle-reveal, since firing both a page-wide wipe and the field's own local tween from one click would compete for the same visual moment. §12's tween-vs-snap rule needed no per-control branching: the field just reacts to `resolvedTheme` wherever the change came from, snapping on mount / under reduced motion / while not intersecting the viewport, tweening only a change that lands while visible — which also means an off-screen change is never replayed later, since the field is always already correct by the time it scrolls into view.

Deployed: [83ef34e](https://github.com/adithiB/portfolio/commit/83ef34e).

**Bundle, both phases, confirmed in the production build:** `/journey` — 2.83 kB (end of Rung 3) → 3.1 kB (join fix + content) → 4.8 kB (field added). Landing (565 B) and Projects (268 B) unchanged throughout. No `next/dynamic` needed for the field, same reasoning ADR-0006 already gave for the stem.

**Verified in the browser, both localhost and the deployed origin:** join geometry (the `2 × centerline-x` measurement above); List mode's 10 milestones and the relocated charts fact present in both the rendered DOM and the deployed HTML; both theme toggles are real, independently-focusable `<button>`s correctly exposed in the accessibility tree (found the in-field one initially missing from a `read_page` scan — it was a viewport-scoping artifact of the read, not a real a11y gap, confirmed by scrolling it into view and re-reading); clicking the in-field button flips `data-theme`/`aria-pressed` and resolves every visual channel to the exact target palette. **Still needs a human eye, same limitation as this morning:** the tween actually playing (this harness's `IntersectionObserver` never reports the field as visible, so every click here took the snap path, never the animate path) and the OS reduced-motion toggle. Recorded in `known-issues.md`, not assumed.

**Docs updated:** `docs/adr/0006-journey-scroll-stem-not-tulip-field.md` (amended — the field reversal, bundle numbers, what changed from the original Decision), spec §9 (pointer updated: the field is now **BUILT**, not deferred), `docs/known-issues.md` (Tech-Forum item closed out properly, the live-scroll/reduced-motion item extended to cover the field), this file.

**Tracked, re-confirmed still open, not touched today:** Journey's own PSI/Lighthouse baseline; Atlas working-AI-demo recording; the "(AWS)" skills-table wording; `atlas/0002`'s stale mechanism + Cognito references; the Aug-4 ADR reconciliation sweep.

**LinkedIn candidate:** the ADR reversal itself. "This morning I wrote down, in an ADR, exactly why I wasn't building a Three.js scene today — runway, bundle cost, a feature I could defend on a whiteboard versus one that partly lives in a third-party renderer. This afternoon I built the feature anyway, on request, and the reasoning didn't change — I just applied it to *how*, not *whether*. Same SVG-and-CSS discipline, applied to a bigger feature, with the original ADR amended (not rewritten) to say so. The decision was never 'no 3D.' It was 'no risk I can't afford today' — and that's still true this afternoon, so the answer to the same question changed for a real reason, not a mood."

---

## 2026-08-01 — Day 5, cleanup: restoring the stem after both layers disappeared

The previous pass collapsed Journey to one visual layer by setting
`data-journey-scene-active` and hiding the Day-4 rail's `.journey-marker` /
`.journey-segment` with `display: none`. On the deployed page the result was
that **both** layers disappeared — no stem, no flowers, no leaves anywhere
down the timeline.

**The root cause, and why it's worth remembering.** Not z-index, not opacity,
not a failed mount. `JourneyStemScene` derived one hundred percent of its
geometry from `[data-journey-marker]` via `getBoundingClientRect()` — the
exact elements the new rule hides. A `display: none` element has no box, so
every marker measured `{0, 0, 0, 0}`, and the scene's own `ResizeObserver`
(whose initial callback fires one frame *after* the flag is set, by design)
re-ran `measureLayout()` and collapsed all ten anchors onto a single
off-stage point. **The layer hid the thing it measured.** Confirmed by direct
measurement before writing any fix, not inferred: marker rect `[0,0,0,0]`,
derived stage-relative anchor `(-88.3, -426.2)`, radius `0`, against the same
rail measuring `[88.3, 426.2, 32, 171.6]` a line later.

The fix is neither un-hiding the chips nor adding a third layer: geometry now
comes from `[data-journey-rail]`, the always-present positioned column that
*owns* the marker, and the marker's centre is derived from it by construction
(`.journey-rail` and `.journey-marker` share a width and an origin) rather
than by observation. `globals.css` now carries the invariant on the hiding
rule itself: nothing that selector hides may ever be something the scene
measures. Unrelated payoff — the rail carries no `transform`, whereas the
marker carries the reveal animation's `scale(0.55) rotate(-16deg)` while
unrevealed, so the old code was reading a mid-animation bounding box and
landing ~4px off even in the frames where it worked at all.

**A second, independent bug found in the same file.** The effect applied
scroll progress once, inline, at a moment when the component still rendered
`null` (the `anchors.length === 0` guard) and no `<path>` existed for the ref
to point at — logged as literally `stemPathRef = null`. Development
StrictMode's second pass masked it entirely; in production it meant the stem
sat at `strokeDashoffset: 1` — present, correct, wholly undrawn — until the
visitor's first scroll event. A `[anchors]` effect now draws the first frame
once the refs exist. On the deployed page the stem is 9.7% drawn before any
scroll happens.

**What the layer was always meant to look like, now that nothing is under
it:** one flower centred *on* the stem per main milestone (the sideways
offset existed only to clear a chip that no longer paints), one leaf
branching off the line at each connector block, and the stem starting a clean
16px below the root rather than through it. Nine of the eleven decorations sit
at stage x=16 — the stem centreline exactly — and the two leaves at x=4 and
x=28.

**Reduced motion changed from a bail-out to a success path.** It used to
return before measuring anything, leaving the Day-4 chips as the visual. It
now renders the same stem fully grown and static, with no scroll listener
ever attached. Verified for real by forcing the branch on and reloading, not
by reading the code: stem drawn 1.0, turn drawn 1.0, all 11 icons at opacity
1, no pulse class, no animation, and scrolling changes nothing.

**Also removed:** the tulip field's row of ten flower/leaf glyphs. Pinned at
`position: fixed`, they trailed the reader down the page as scattered icons
rather than reading as a field, and they were the only other flower shapes on
screen while the whole point of this pass was judging whether the timeline
carries one crisp stem. Removed rather than retuned — the field's rebuild as
a soft, blurred, blended silhouette band behind the stem is its own later
task, and half-tuning it here would have been a third consecutive pass
spending effort on the wrong layer.

**Numbers, deployed.** Lighthouse on `/journey`: Performance 94 and 95 across
two runs, Accessibility 100, Best Practices 100, SEO 100, CLS 0 (`npx
lighthouse`, local headless Chrome, `--only-categories=accessibility,
performance,best-practices,seo`). That performance figure is well above the
73–74 the previous two passes recorded on the same URL with the same tool;
the glyph removal is the obvious candidate, but this is two runs on one
machine on one afternoon and the honest statement is "measured 94/95 today
under these conditions", not "the fix bought 21 points". Bundle: `/journey`
3.91 kB / 143 kB First Load. Landing (565 B) and Projects (268 B) unchanged —
and structurally so: only three files changed, two of them Journey-only
components, and the one shared file (`globals.css`) gained exactly one
three-declaration media query scoped to a Journey-only class.

**Verified structurally on the deployed origin:** the scene mounts, the flag
is set, the Day-4 markers compute to `display: none`, the stem path is a real
2221px-tall curve with `stroke: rgb(63,81,55)`, `opacity: 1`,
`visibility: visible`, and nothing with a non-transparent background anywhere
in the paint stack above it (the only backgrounded ancestor is `<body>`
itself, which paints below). Growth measured across scroll depth: 0.097 →
0.458 → 0.852 → 1.0, with the turn-to-bud path drawing last and decorations
opening 1 → 4 → 9 → 11. All 10 milestones in the prerendered HTML, `<ol>` with
10 `<li>`, 10 `<h2>`s, one keyboard stop (the real `<Link>`), scene
`aria-hidden` with zero focusables. Zero console errors in the production
build.

**What the harness still cannot answer, and why.** The Browser pane never
composites in this environment — `document.visibilityState` stays `"hidden"`,
so `requestAnimationFrame` never fires and screenshots time out. Every growth
number above was obtained by making `rAF` synchronous and dispatching scroll
events, which exercises the real handler but proves nothing about how it
*looks*. The three previous passes all reported passing measurements while
the page looked wrong, so the sign-off on this one is explicitly Adithi's
eyes on the deployed URL, not this file.

**LinkedIn candidate:** "A decorative layer on my portfolio disappeared, and
the cause turned out to be a loop I'd built myself: to stop drawing two
overlapping timelines I hid one of them with `display: none` — and the
surviving layer measured its entire geometry from the elements I'd just
hidden. A `display: none` element has no box, so every anchor collapsed to a
single off-screen point and *both* layers vanished. The fix wasn't the CSS or
the z-index; it was moving the measurement onto an element that is never
hidden, and writing the invariant next to the rule that broke it: nothing
this selector hides may ever be something that layer measures. The
interesting part is that three passes of measurements had all come back green
beforehand — because they measured whether two layers aligned, not whether
one of them was visible."

---

## 2026-08-02 — Day 6: Playground, the hero portrait, and the design-refinement pass

> **Written 2026-08-03, from the commits, not on the day.** This is the one
> entry in this file that is reconstructed rather than recorded live, and the
> difference is real: commit messages preserve what shipped and why, but not
> what was tried and abandoned without a commit, and not the live-verification
> detail the Day 3–5 entries carry. Where a commit records a measurement it is
> quoted here; where it doesn't, this entry says nothing rather than inventing
> a number. The lesson is the same one this file keeps finding in the docs —
> write it down while it's true — so: **27 commits (29 with merges) across four
> distinct sessions, and none of them got a session note until the next day.**

**The shape of the day:** the load-bearing half of the site was already live
(Day 4's safety line), so this was the first full day spent entirely on work
that was addition and refinement rather than repair — Playground's two toys,
the hero's redesign, and a systematic design pass across every component that
had drifted.

---

### Phase 1 — Playground (§11.4), the two locked toys

**L-system plant grower** ([9c244c0](https://github.com/adithiB/portfolio/commit/9c244c0)) — spec §11.4's anchor toy: the garden metaphor made literal in code. An axiom plus two rewrite rules expanded N times and turtle-interpreted (`F/+/-/[/]/X`), not a hardcoded shape. Iteration and branch-angle sliders regenerate the string live; each Plant click reseeds a small per-turn jitter so specimens vary. Canvas is `aria-hidden` decorative; the sliders and button are the real accessible surface, with an `aria-live` status line carrying segment/bud counts for what the canvas can't. Reads `--brand`/`--accent` live via `getComputedStyle` so it survives the theme flip with no duplicated hex.

First Canvas 2D in the repo, and route-local — imported only from `app/playground/page.tsx`, so ordinary App Router code splitting keeps it out of the Landing/Projects bundles. **No `next/dynamic` needed, the same call Journey made for `TulipField`.**

**Contrast + palette lab** ([3690b58](https://github.com/adithiB/portfolio/commit/3690b58)) — reads the tokens straight off `:root` via `getComputedStyle` (never a duplicated hex table), runs the real relative-luminance → contrast-ratio formula client-side, and judges each pair against the criterion that actually applies: AA/AAA for text pairs, the 3:1 graphical-object floor for `--highlight`. **Its toggle IS the shared `next-themes` store**, not a preview copy — flip it and the numbers move because the tokens actually changed.

**Two bugs found by the lab disagreeing with itself, not by inspection:**

- The table recomputed via a `resolvedTheme`-keyed effect wrapped in `requestAnimationFrame`, which never fires in this session's headless preview, so rows stayed empty. **The rAF wait was unnecessary in the first place** — `getComputedStyle` is synchronous. Removing it fixed the empty table and exposed a second bug underneath: `resolvedTheme` context can update in a *different commit* than the DOM `data-theme` write next-themes performs internally, so the effect sometimes read the **old theme's tokens under the new theme's caption**. Replaced with a `MutationObserver` on `data-theme` itself, which reacts to the actual DOM change regardless of effect ordering or which control triggered it.
- **The lab's own captions failed the audit the lab exists to run.** `--text-faint` measured 3.73:1 on `--bg` in dark — below the 4.5:1 this exact tool asserts for text. A self-own for an accessibility toy, and the second half of a token failure whose light-mode instance ([e514018](https://github.com/adithiB/portfolio/commit/e514018)) had been closed on Day 2 without anyone checking the other theme.

**Independent confirmation the formula is right, not just plausible-looking:** the lab's live numbers match `known-issues.md`'s already-recorded figures *exactly* — `--highlight`/`--bg` 2.76:1 and `--text-faint`/`--bg` 2.83:1 in light. The dark-mode 3.73:1 was undocumented until this commit ([8cf6f64](https://github.com/adithiB/portfolio/commit/8cf6f64)).

**A finding that is worth more than the toy** ([537bf2f](https://github.com/adithiB/portfolio/commit/537bf2f)): the lab's "Sample" cell rendered real `Aa` text in each pair's actual colours — correct in spirit, but it meant the swatches for the two known-failing pairs *contained real low-contrast text*, and `npx lighthouse` against the deployed page scored a11y **96**, with both flagged nodes being that swatch. **`aria-hidden` removes something from the accessibility tree, not from sighted view — WCAG 1.4.3 is a visual requirement, so hiding the text from screen readers doesn't exempt it.** Replaced with a two-tone colour chip: still shows the real pair, no longer trips the audit, and is arguably the more standard convention anyway. The ratio and the Pass/Fail badge were always the actual information; the swatch was always decorative.

---

### Phase 2 — the hero, and the AWS claim finally closed

**Name-led hero** ([93d6bfa](https://github.com/adithiB/portfolio/commit/93d6bfa)). Nothing shipped uses AWS — Cognito became a dev-IdP stub, Lambda became a NestJS path, the deploy is Netlify/Render/Neon — **so the headline's "AWS" claim was false**, and it was dropped outright rather than swapped for another cloud keyword. The headline becomes "Hi, I'm Adithi Balaji."; the tech-keyword string moves into a rotating kicker (FRONTEND / PLATFORM / SOFTWARE Engineer) that stops cycling and shows one static word under reduced motion; a row of skill chips sits below the subtitle, styled like the work-rights chip and using `--text-muted`, **not** the `--text-faint` token already known to fail AA in dark.

**Caught mid-fade by an audit, which is not how contrast bugs usually surface:** the rotating word first reused the page's existing grow-in keyframe — which fades *through 0 opacity* and re-fires every ~2.6s indefinitely rather than once. Lighthouse's axe-core colour-contrast audit caught it mid-fade against a production build. Replaced with a transform-only `kicker-swap` keyframe so contrast never dips.

**The portrait, in two commits, and the second deletes the first's whole problem class:**

- [4782c29](https://github.com/adithiB/portfolio/commit/4782c29) — `public/portrait.png` **as supplied was not actually transparent**: every pixel had alpha 255, and what looked like a transparency checkerboard in an editor preview was baked into the RGB data as literal pixel content (confirmed by clustering: two dominant lightness clusters covering ~90% of pixels — the two checkerboard tile colours — against a ~2% dark-green stroke cluster). Rebuilt as a real alpha-matted cutout and cropped tight to content, dropping the file from **1.47 MB to ~72 KB**. Because the stroke colour was baked in, matching the site's light/dark brand lift needed a *second asset*: the unswapped light stroke measured **1.81:1** against the dark background — confirming the disappearing-in-dark-mode risk was real, not hypothetical.
- [8662d76](https://github.com/adithiB/portfolio/commit/8662d76) — **two attempts at a stem beside the portrait both read as a decoration bolted next to a picture rather than one drawing** (the second caught on a screen recording of the deployed page). Rather than iterate on the vine a third time, the portrait itself became the illustration and the stem was removed entirely. It is now real SVG paths, stroke-drawn on load exactly the way the site's other botanical marks are: a centerline trace of the PNG, generated not hand-drawn (alpha mask → skeletonize → graph walk into polylines → RDP simplify → Catmull-Rom smoothing), then rasterized and eyeballed against the source at full size *and at real on-screen sizes* before commit. 99 strokes, ordered longest-first so the silhouette lands before the facial detail, each carrying its start/length as a fraction of total draw length. The 25/50/75% states were rendered to check the ordering.

  **Deliberately 99 `<path>` elements with staggered delays rather than one path holding 99 subpaths:** SVG restarts the dash pattern per subpath, so a single dashoffset animation would draw everything at once instead of in sequence.

  **Vectorizing removed the dark-mode problem structurally instead of working around it.** Paths just take a token, so one asset covers both themes, the two recoloured PNGs are deleted, and there are now zero image requests. Stroke is `--brand` in light and `--text-muted` in dark, matching the subtitle — the lifted brand green read as a different *material* next to the copy, and contrast is unchanged by that choice (6.40:1 vs 6.41:1), so it's a cohesion fix, not a legibility trade. **Net: 7.3 KB gzipped of markup replacing 58 KB of PNG downloads and two requests; Landing First Load JS unchanged at 140 kB.**

**The AWS sweep, four surfaces, five commits** — recorded because the shape of it is the point. The hero pass fixed one instance and its own closing instruction said to check the rest ([55d7886](https://github.com/adithiB/portfolio/commit/55d7886)), which found two more **live, shipping** surfaces: `lib/chat/profile.ts`'s `PROFILE_FACTS` (the chat widget would have repeated the false claim to anyone who asked about the stack) and `app/layout.tsx`'s meta description (search engines and link previews). Both fixed ([fa4616d](https://github.com/adithiB/portfolio/commit/fa4616d)), then the three remaining occurrences in `portfolio-plan.md` ([1e461b0](https://github.com/adithiB/portfolio/commit/1e461b0)) — all dropped outright rather than generalized, and the plan's stale note replaced with a dated correction blockquote matching that doc's own existing convention.

**A new stale-doc item found while fixing a stale-doc item** ([941a675](https://github.com/adithiB/portfolio/commit/941a675)): `profile.ts`'s `Positioning:` line quotes the pre-redesign Landing H1 *verbatim* — a headline the hero pass had replaced hours earlier the same day without circling back. **Same "doc goes stale after a pivot, nobody circles back" pattern already tracked for the Atlas ADRs**, deliberately not fixed inline because it needs a decision (update the quote vs. drop the quote-framing) rather than a word swap.

**`--text-faint` closed the honest way** ([483a1ec](https://github.com/adithiB/portfolio/commit/483a1ec)): re-anchoring only the dark value would leave the token passing AA in one theme and failing in the other, which is worse than the current honest failure in both. Documented as DECORATIVE ONLY in `tokens.css` with both measured ratios, steering real text to `--text-muted`. Renaming was considered and rejected — `globals.css`'s `@theme inline` block deliberately maps token names 1:1 with no aliasing.

[36edd70](https://github.com/adithiB/portfolio/commit/36edd70) merged PR #1 (`claude/festive-mccarthy-5b9feb`), the branch this phase's later docs work ran on.

---

### Phase 3 — the design-refinement pass

**The audit that started it** ([06f01cf](https://github.com/adithiB/portfolio/commit/06f01cf)): colour and type were tokenized from day one; radius, duration, easing and elevation never were, **and they drifted**. A live audit of `/projects` found four border radii (6/8/16/full), two transition durations (150 ms on 41 elements, 300 ms on one), **no easing function on any of those 41**, and shadows appearing only inside the chat widget as two unrelated Tailwind defaults.

Added `--radius-*`, `--duration-*`, `--ease-*`, `--shadow-*`, an `--on-brand` companion to `--on-accent`, and two `@utility` classes (`transition-interactive`, `transition-tint`) **so a call site can't apply the duration and forget the curve.**

**One trap worth remembering:** radius tokens are named by ROLE (control/card/panel) rather than sm/md/lg *specifically to avoid Tailwind v4's own `--radius-*` namespace* — redefining those keys would have silently re-pointed the stock `rounded-lg` utility and jumped every one of the 26 cards using it from 8 px to 16 px. Shadows re-anchor per theme, matching how colour already works: the same alpha over a cream ground and over a forest ground is not the same amount of dark.

**Case-study spine** ([f48723a](https://github.com/adithiB/portfolio/commit/f48723a)) — three measured defects on the site's most important page. Every `<h2>` rendered at **12.7 px / weight 400 / `--text-muted` / mono uppercase — smaller and fainter than the body copy beneath it**, and visually identical to the page kicker and Journey's date labels: five topic changes with no signal a topic had changed. The number keeps the mono-meta identity; the label is promoted to Fraunces at 24 px. Prose was capped from 124 to 78 characters per line. And the draft badges were removed — "Draft for review — wording not final" was rendering **ten times** on the page a reviewer is most likely to read closely. The repeated `section`/`aria-labelledby`/heading boilerplate was extracted into one `Section` component, because that repetition *is* how the heading style drifted out of hierarchy and how it would drift again.

**Landing credibility** ([818e372](https://github.com/adithiB/portfolio/commit/818e372)) — audited before the change, **the string "Samsung" appeared nowhere on Landing** and neither did any statement of tenure. Two years shipping micro-frontends and enterprise AI at a real multinational was reachable only via `/journey`, while the visa chip — useful, but the *second* thing a hiring manager needs — had its own bordered row above the fold. Added as plain text right after the name. CTAs were ranked (résumé now sits beside "View projects", bordered not filled, so the one permitted `--accent` fill stays unique); previously the résumé was reachable only from the footer, three sections below the point where a visitor decides they're interested. The closing section was a bare `<h2>` measuring 38 px tall — a heading that promised a call to action and delivered none. **Hero still clears the fold after both additions (579 px of a 720 px viewport).**

**Journey's leaves stopped being stickers** ([05cbccc](https://github.com/adithiB/portfolio/commit/05cbccc)) — they were Lucide `<Leaf>` glyphs in absolutely positioned HTML spans layered over the SVG: an icon-font shape beside a hand-drawn Bézier, in a different element tree and coordinate system, offset a fixed 5 px from a centerline **the stem does not actually follow between anchors**. Now real paths inside the stem's own `<svg>`, attached at a point taken from the curve and rotated by that curve's own tangent — **within 0.35 px of the drawn stroke, against a measured 2.9 px error under the old placement.** The animation carries the metaphor: stroke-drawn from the base outward, base being exactly where it meets the stem, so each leaf draws itself *out of the line* as the tip arrives. Verified by driving the real scroll handler across five depths: stem 0.10 → 0.36 → 0.59 → 0.92 → 1.00, leaves unfurling in order with one caught mid-draw at 0.91, bloom opening only in the last quarter. One leaf per **note point** rather than per connector block, and the block's bordered card is gone — boxed between two milestones it read as a widget parked beside the stem, and it was the one place where the content column stopped being a column and became a container. `journey-geometry.ts` was split out **specifically so the geometry can be checked with numbers**, since this scene cannot be screenshotted in the harness.

**The consistency half** ([157072d](https://github.com/adithiB/portfolio/commit/157072d)) — nothing here changes a layout; it makes the same surfaces behave the same way. Every hand-rolled `transition-colors` moved onto the two token-backed utilities (verified after: 21 transitioning elements on `/journey` now share `cubic-bezier(0.22, 1, 0.36, 1)`, with the remaining raw values being the Journey fallback-layer rules, left deliberately and now commented as such). **The chat widget was the biggest outlier** — fixed `text-sm` bypassing the fluid type scale, two unrelated Tailwind shadow defaults, raw radii, and a `hover:scale-105` on the launcher that was **removed rather than retuned**: it was the only scale-on-hover left and read as a toy beside everything else, which responds with colour and elevation.

This commit also **closed two tracked known-issues items**: the reduced-motion reset zeroing `animation-duration` but not `animation-delay` (audited first — every other staggered animation already asserted `animation: none` under reduce independently, so the only behaviour this changed was the one it was meant to), and `--text-faint`'s last two rendering usages moving to `--text-muted`. The delay gap had been found and tracked hours earlier while building the portrait ([d11dfd8](https://github.com/adithiB/portfolio/commit/d11dfd8)), where 99 strokes staggered across ~2.8 s made it impossible to ignore; it was recorded as open rather than fixed inline **because the general fix touches Journey and Playground**, and then got its deliberate pass the same day.

**Journey pacing** ([fc34a23](https://github.com/adithiB/portfolio/commit/fc34a23)) — every milestone rendered at identical typographic weight, so a first line of C in a school lab carried the same visual claim as converting to full-time, and the Present node arrived at the same size as the eight entries above it. **A reader could tell the ORDER of the story but not its SHAPE.** `kind` already existed and already drove the marker colour; it just never reached the type scale — so this adds no content and no data model, it spends information the story was already carrying. The 120 px beat before the last two nodes is **`padding-bottom` on the preceding node, never `padding-top` on the node itself**, and that's load-bearing rather than stylistic: `.journey-segment` runs from a marker to `bottom: 0` of its padding box, which is exactly where the next marker starts, and that identity is what joins segments into one continuous stem with nothing measured in JS.

**Header scroll state** ([2c7c41d](https://github.com/adithiB/portfolio/commit/2c7c41d)) — the bottom border was always on, so at the top of every page it drew a line separating the nav from nothing. Built as an IntersectionObserver on a 16 px sentinel, **not a scroll listener: a scroll handler would run for the life of the page to answer a question whose answer changes twice.** It reads an element's position rather than `window.scrollY`, because Lenis drives scroll through transforms. **Both no-JS paths fail toward the OLD behaviour** (border permanently on) — an early return would leave `data-scrolled` unset forever, which the CSS reads as "at the top", so the separator would never appear at all.

---

### Phase 4 — the evening pass

**A real clipping bug with a specific cause** ([2af7614](https://github.com/adithiB/portfolio/commit/2af7614)): the stem sits at roughly x=16 in stage space, so a leaf branching **left** crosses x=0 and lands outside the viewBox. **An `<svg>` root clips to its viewport by default via the UA stylesheet's `overflow: hidden`** — the wrapper div was already `overflow-visible`, but the SVG element itself was not, and that's the one that was clipping. Right-hand leaves never crossed the edge, **which is exactly why only the left one ever looked sliced.** Measured after the fix with `getBoundingClientRect` (`getBBox` reports the path's own pre-transform space and cannot see this): left-side leaves extend 13.6 px into the previously-cut region, and at 375 px the nearest leaf edge still sits 15.8 px inside the viewport with `scrollWidth === clientWidth`.

Restyling in the same commit, all from direct design feedback: flowers take `--accent` and grow (milestones 20→26, bloom 34→42, bud 18→22) because at 20 px they read as punctuation on a long line rather than as the marks the timeline is made of; leaves take `--brand` and lose their fill entirely, since sage-with-a-fill beside an outlined flower read as two illustration systems on one drawing; the root gains a flower, having been the one bare anchor and reading as skipped rather than deliberate; and `STEM_START_DROP` goes 16→0, **because its original rationale expired the moment the root gained a mark of its own.** With every flower now `--accent`, the bloom leans entirely on scale and on being the one `Flower2` among `Flower`s — deliberate: *"flowers are accent, stem and leaves are brand" is a rule a viewer can infer, where "most flowers are brand but one is accent" is just an exception.*

**The closing stem mark, recovered from git rather than redrawn** ([fa1f16d](https://github.com/adithiB/portfolio/commit/fa1f16d)) — the same geometry that shipped as the hero illustration before `HeroPortrait` replaced it, and which the consistency sweep had deleted as dead code. Renamed `HeroStem` → `StemMark` because "hero" is no longer true of it: it bookends the page rather than opening it. **The draw is gated on intersection, not on mount** — it sits about a screen and a half down, so a mount-triggered draw would finish long before anyone scrolled to it and the one nice thing about it would have played to an empty viewport. Because the resting state is undrawn and undrawn here means invisible, there are **three independent paths to a visible mark**, with the reduced-motion case deliberately handled in JS: collapsing `animation-duration` does not start an animation that was never attached, so CSS alone would leave a reduced-motion visitor looking at blank space.

**Drift closed by re-auditing rather than by memory** ([8ab1bba](https://github.com/adithiB/portfolio/commit/8ab1bba)) — found while checking whether the refinement pass was actually complete. The skip link was the only element left using a raw Tailwind radius; the contrast lab's badges sat at `px-2 py-0.5` against visually identical chips at `px-2.5 py-0.5`, a half-unit difference with no reason behind it. Pill padding deliberately stays on Tailwind's own utilities rather than becoming a token — **those utilities are already the scale, and a second set of names would add indirection without removing a way to get it wrong.** What was missing was the *rule*, so `tokens.css` now documents the four steps and records the two instances that violated it. **After: no raw Tailwind radii, shadows, or fixed type sizes anywhere in `components/` or `app/`.**

**The architecture diagram, in two commits** ([ebb6903](https://github.com/adithiB/portfolio/commit/ebb6903), [4f8e368](https://github.com/adithiB/portfolio/commit/4f8e368)) — the edges rendered as a flat run of `from → to — label` lines in one uniform muted mono, eight of them for Atlas, **which read as a data dump and was the least designed element on the site's most important page.** Now grouped by source, because "everything this one node reaches" is the question an architecture diagram exists to answer; source order stays first-appearance in the data, so reading order still matches the transcribed README rather than being re-sorted into something the original never said.

The second commit splits each label into `label` + `note` — **no word added, removed, or reworded**, verified programmatically against the pre-change strings (all 7 splits reconstruct their original exactly once the separator is removed, and no label still contains one). Why it mattered: mechanism and qualifier shared one string and therefore rendered in identical muted mono, and **that flattening actively hid the most interesting thing in Atlas's diagram** — "no SRI hook" on the two Angular remotes against "SRI-enforced" on the React one is a deliberate architectural asymmetry, and it read as more endpoint noise.

Two implementation notes worth keeping: the `<ul>` is the grid and each `<li>` is `display: contents` at sm+, because per-row grids can only align by hardcoding a column width, which forces a guess at the longest endpoint. **`display: contents` drops list semantics in several browsers, which would normally rule it out** — safe here *only* because the subtree is entirely `aria-hidden` and the sr-only sentence is the accessible version, noted at the call site so it goes if that ever stops being true. And both trailing cells always render even when empty, because Cogent's `api → db` edge genuinely has neither and a conditionally-omitted cell would shift every following row out of alignment.

**Four reported issues, each traced to a cause rather than nudged** ([40c43a2](https://github.com/adithiB/portfolio/commit/40c43a2)):

- **Playground cards overflowed on mobile — one cause, two symptoms.** A grid item defaults to `min-width: auto` and refuses to shrink below its content's min-content width, and the contrast lab carries a `min-w-[420px]` table: at 375 px that sized the single column to 533 px (measured: 375 viewport, 553 scrollWidth). **That is also the whole of the "header stays but the card goes out of page" report** — the sticky header is viewport-width, so with the document scrolling horizontally it stayed put while content slid out from under it. `min-w-0` on the card hands the overflow back to the table's own `overflow-x-auto`, where it belonged.
- The active-nav underline read as a bottom border on the mobile menu row, because the rule was positioned against the link box and the link is `block` — full panel width on the disclosure panel. Now anchored to an inline-block wrapper around the label: **67 px against a 343 px row, where it previously spanned ~319 px.**
- Cogent's case study started 40 px lower than Atlas's: `hidden` sat on the `CaseStudy` *inside* each panel, so an inactive panel still rendered its own `pt-10` around a zero-height child, inherited as a phantom gap by whichever panel came second. **Moving `hidden` onto the tabpanel is also the correct ARIA shape.**
- **A same-day reversal, recorded as one:** [f48723a](https://github.com/adithiB/portfolio/commit/f48723a) had capped case-study prose to `max-w-prose` (78 CPL) that afternoon; this commit removed the cap on request, back to full shell width — **1088 px / 124 characters per line, against a comfortable range of 45–75 and an outer limit near 85.** The empty right-hand column that prompted the reversal is a legitimate complaint, and wide measure is a familiar convention for a technical case study read mostly by engineers, so this is the right call for the page — but the cost is real and the reasoning on both sides is kept in `case-study.tsx`'s module doc rather than buried. If long sections start feeling tiring, the fix is one line, not a re-layout.

---

**Bundle, where commits recorded it:** Landing First Load 140 → 141 kB (the closing stem mark); shared First Load 148 → 149 kB (the scroll sentinel); `/journey` unchanged at 4.18 kB across the header work. The portrait vectorization replaced 58 KB of PNG and two requests with 7.3 KB gzipped of markup at no First Load cost.

**Deployed verification, where it happened:** the contrast lab's a11y finding came from `npx lighthouse` against the **deployed** page (96, both nodes the same swatch); the rotating kicker's contrast dip was caught by axe-core against a **production build**; the second portrait-plus-stem attempt was rejected off a **screen recording of the deployed page**. The rest of the phase-3 and phase-4 work records local measurement only.

**Docs updated:** `docs/known-issues.md` (two items closed — the `animation-delay` gap and `--text-faint`; the AWS item closed across all four surfaces; one new item — `profile.ts`'s stale headline quote; the Journey visual-signoff item amended for the rebuilt stem marks, [b3316fd](https://github.com/adithiB/portfolio/commit/b3316fd)), `docs/portfolio-plan.md` (AWS wording, with a dated correction blockquote), `app/tokens.css` (the DECORATIVE ONLY warning and the four-step pill rule). **`docs/session-notes.md` was not updated on the day — this entry is the repair.**

**Still open, unchanged by today:** Atlas's working-AI-demo recording; `atlas/0002`'s stale mechanism and Cognito references; the Aug-4 ADR reconciliation sweep; the résumé-PDF vs `profile.ts` eyeball; Journey's PSI baseline; the tulip field's blurred-band redesign; and the human visual sign-off on Journey — **now larger than it was**, since the stem marks were rebuilt today and `b3316fd` amended the item to say what specifically still needs a real window: whether the leaf size and 26° tilt read as botanical rather than as arrowheads at real milestone spacing, whether four leaves down a long stem reads as sparse, whether dropping the connector card left those notes looking unmoored, and whether the two new pacing gaps read as a deliberate beat or just as a hole.

**Also newly stale, found writing this entry:** `README.md`'s Status section still says "Playground has not been started." It shipped at the top of this session.

**LinkedIn candidate:** the accessibility toy that failed its own audit. "I built a contrast lab for my portfolio — it reads the real design tokens off the page and computes live WCAG ratios. The first thing it caught was its own captions: 3.73:1 in dark mode, under the 4.5:1 the tool itself asserts. The second thing it caught was subtler — the swatch showing each colour pair rendered real text in those colours, so Lighthouse flagged the two *known-failing* pairs as contrast violations. They were, visibly, to a sighted user. `aria-hidden` wouldn't have saved it either: that removes something from the accessibility tree, not from the screen, and WCAG 1.4.3 is a visual requirement. A tool that demonstrates a failing ratio has to demonstrate it without *committing* it." Distinct from the earlier posts — Day 3 and 4 were bugs found, Day 5 was a decision made; this one is a tool that turned around and audited its author.

---

## 2026-08-03 — Day 7: closing out Playground's two deferred toys

**The objective was one line of the spec.** §11.4 carried two toys under
"build if genuinely ahead (designed-not-built otherwise)" — a motion/easing lab
and a token-bucket rate limiter — and with everything else done, the runway
finally existed. Both are now built, so that row of §1's tier table, §11.4's
deferred block, and §18's designed-not-built list have all been amended rather
than left to read as plans.

**The first attempt went off-spec without noticing.** The easing lab was the
right toy; the second one built alongside it was a *reveal-trigger lab* — an
`IntersectionObserver` visualiser for `reveal.tsx`'s threshold and rootMargin.
Defensible on its own terms, and not what was planned. It was removed once the
spec was actually re-read. The lesson is small but not nothing: the plan was
right there, and "what should go on this page" got answered from scratch
instead of from the document that already answered it.

**The substitution that was kept, and why it's the interesting one.** The spec
says *token bucket*. `lib/chat/rate-limit.ts` ships a **sliding-window log** —
that line predates §10, so the spec is describing a mechanism this site doesn't
run. Building it as written would have broken §11.4's own framing ("the
concepts and tools *behind this site*"). So the toy runs all three — the
shipped log, a fixed window, a token bucket — on one arrival stream, with
`RATE_LIMIT_MAX_REQUESTS` / `RATE_LIMIT_WINDOW_MS` imported from the real
constants rather than retyped. The substitution became the content instead of a
silent departure, and it comes with a payoff: **"Straddle the boundary" admits
16 under a fixed window against 8 for the other two** — the reason the shipped
code keeps a list instead of a counter.

**Two bugs, both found by instruments rather than by looking** (ledger B20, B21):

- **A clock-driven SVG has no correct server render.** The limiter positioned
  its window boundaries from `performance.now()` during render, so SSR placed
  them against the server's clock origin and hydration disagreed — which React
  reports and explicitly does not patch up. Nothing *looked* wrong; the lines
  were just in the wrong place. Gated on mount, the same call `ContrastLab`
  makes for reading `:root`.
- **Bisection stops short of its endpoints.** The easing solver returned ~1e-7
  instead of exactly 0 and 1 — invisible at any real pixel size, and caught only
  by checking the implementation against an independent 200k-sample reference
  (agreement: 2.8e-7). Endpoints are now pinned before the solve.

A third, avoided rather than fixed: the limiter's ledger lives in a ref
mirrored into state, **not** a `setLedger(prev => …)` updater, because admitting
a request also drains the token bucket and a mutating updater is applied twice
under React 19's dev double-invocation. That one would have drained the bucket
twice per click, in dev only — a limiter that looks like it's working.

**Verification, and its limit.** Typecheck and lint clean. Both toys' logic was
replayed standalone in Node and matched the live page exactly (sliding 8 / fixed
16 / bucket 8; four curve scenarios to 2.8e-7). SVG geometry was checked
numerically off the DOM — unit box corners, curve endpoints, the overshoot
curve poking 12.5 px above the box, `--ease-standard`'s handles both exactly on
the y = 1 line. No horizontal overflow at 375 px or 1280 px. **But the browser
pane wasn't compositing (`document.hidden === true`), so `requestAnimationFrame`
never fired: the easing run and the limiter's live refill could not be
exercised from here.** Correctness was evidenced; motion was not — the two are
separable, and it's worth being able to say which one you actually have.

**Signed off by eye the same day**, in a real window, by the one party who could
see it: both toys' motion confirmed working. That closes the gap above rather
than leaving it to be rediscovered — and it's the second time this project has
had to route a visual check through a human because the harness couldn't
composite a frame (see the Journey stem sign-off). Worth treating as the normal
shape of this work, not an exception.

**Docs updated:** the spec (§1 tier table, §11.4, §18), `README.md` (status +
route splitting), `docs/interview-prep.md` (§10 rewritten for four toys, two
new bug-ledger entries). Written on the day this time, unlike Day 6.

**LinkedIn candidate:** the spec that was wrong because the code moved. "My
portfolio spec told me to build a token-bucket rate limiter as a demo. I'd
written that line before building the feature it was demonstrating — and the
feature shipped a sliding-window log instead. Building the spec as written
would have put a mechanism on my site that my site doesn't use. So I built all
three, side by side, and made the disagreement the point: fill a fixed window's
allowance just before it resets, step over the reset, fill it again, and you've
been admitted twice your limit. The sliding log doesn't let you. That's not a
toy — it's the reason the code is the way it is." Distinct from the earlier
posts: Day 3 and 4 were bugs found, Day 5 a decision made, Day 6 a tool that
audited its author; this one is a plan that had gone stale and what to do when
you notice.
