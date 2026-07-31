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
