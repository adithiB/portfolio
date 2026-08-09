# STAR Stories - Portfolio Site

Behavioral-interview-ready stories drawn from the real build (2026-07-29 →
2026-08-02, 88 commits). Each is sourced from a specific ADR/bug-ledger entry
in [`interview-prep.md`](interview-prep.md) - cross-reference the tag for the
full technical depth if a follow-up question goes deeper than the story.

Pick the story that matches the question being asked, not just the one you
like best - the mapping is noted under each title.

---

## 1. The bug that didn't error - orphaned chat history
**Use for:** "Tell me about a hard bug." / "Debugging under ambiguity." / "Data integrity."
**Source:** ADR-0004, bug ledger B4

**Situation.** I'd built a chat widget for my portfolio site backed by Gemini, with conversation history sent on each request so follow-up questions had context. It worked in every manual test I ran.

**Task.** After shipping, I needed to verify it under a failure path, not just the happy path - what happens after a request errors or gets rate-limited.

**Action.** I asked a question that failed, then immediately asked a real one. The answer came back blending both questions' topics - nothing threw, no error surfaced, it just looked subtly wrong. I traced it to my history-pairing logic: I was mapping each user message and each assistant reply independently, and dropping only the assistant side of a failed exchange. That left an orphaned user turn in the transcript sent to Gemini on the next request - two consecutive "user" roles with no model turn between them, a malformed structure the model did its best to interpret anyway. I rewrote the mapping to pair turns explicitly: if the assistant side of a pair is excluded, its user turn is dropped with it. Because this was a pure data-transformation function, I verified the fix with a standalone deterministic check rather than needing a live model call, then reproduced and confirmed the original bug live in the browser before shipping the fix.

**Result.** The bug is fixed and documented in ADR-0004 with the exact failure mode. The broader lesson I took from it: a malformed transcript doesn't throw - the model produces something plausible-looking and wrong, which is a much more dangerous failure mode than a crash because nothing tells you to go look. I now specifically test degraded/error paths for exactly this class of silent-corruption bug, not just for whether an error is handled.

---

## 2. The hardest bug - the layer that measured the thing it hid
**Use for:** "Hardest bug you've hit." / "Root-cause a systems bug." / "Debugging process."
**Source:** ADR-0006, bug ledger B11

**Situation.** I built a scroll-coupled SVG illustration (a growing stem/timeline) for the career-journey page. It sat visually behind an older, simpler rail of markers I no longer needed, so to stop the two overlapping I hid the old rail with `display: none`.

**Task.** After that change, both visual layers disappeared on the deployed page - no stem, no markers, nothing. Three separate verification passes I'd already run all came back green.

**Action.** I went straight to direct DOM measurement instead of guessing. The new scene derived 100% of its geometry from `getBoundingClientRect()` calls on the exact marker elements I'd just hidden. A `display: none` element has no box, so every marker measured `{0,0,0,0}`, and the scene's own resize observer - which fires one frame after the hide flag is set, by design - recomputed the layout and collapsed all ten anchors onto a single off-screen point. I confirmed this with the actual numbers before writing any fix: a derived anchor at `(-88.3, -426.2)` with radius `0`, next to the same rail measuring real, non-zero dimensions one line later. The fix was to re-derive the marker's geometry from a wrapper element that's never hidden - the rail - computing the marker's center by construction from a shared width and origin instead of by observing an element that might not exist.

**Result.** Fixed and shipped, with the invariant written directly next to the CSS rule that had broken it: nothing that selector hides may ever be something the scene measures. The real lesson was about my verification, not the CSS: three passes had returned green because they checked whether two decorative layers *aligned with each other*, not whether either was visible at all. A measurement that can't fail when the feature is entirely absent isn't a check. I changed how I write verification steps after this - always include a "does this exist at all" assertion before "is this correct."

---

## 3. Four wrong fixes before the right one
**Use for:** "Tell me about persistence." / "A bug that took multiple attempts." / "What did you learn from failure."
**Source:** bug ledger B5/B6

**Situation.** A chip in my chat widget was supposed to deep-link into the other tab of a case-study page and scroll to a specific section. Clicking it updated the URL hash correctly but never actually switched tabs or scrolled.

**Task.** Fix the scroll behavior on a real deployed page, not in a script I could iterate on locally in isolation.

**Action.** I went through four fixes, each disproven by an actual click on the deployed site rather than by reasoning about the code: trusting the existing hash-change listener to also fire the scroll (it didn't, for this trigger path); calling the scroll library's own `scrollTo` with an immediate flag (silently no-op'd, likely stale cached scroll bounds); native `scrollIntoView()` behind a fixed two-frame delay (worked as a standalone script, failed on a real click); polling every animation frame for the target element to be ready (also failed on a real click, despite working in isolation). What finally worked was switching the same polling logic from `requestAnimationFrame` to a plain `setTimeout`. The reconciling insight: `requestAnimationFrame` is tied to the page's paint/compositing cycle, and a real click was landing in a part of that cycle a timer isn't bound to - which is exactly why every manual, script-driven reproduction of the same code succeeded while every real click failed.

**Result.** Final fix: set the hash, then poll on a 16ms timeout (bounded to 500ms) until the target has real layout, then scroll and apply a corrective offset for the fixed header. Shipped and verified with a real click on the deployed URL, not a script. What I take into interviews from this one: I shipped a fix that *looked* right four times, and four times a real click on the real deployed environment proved it wrong - a screenshot would have shown the tab correctly switched every single time. The small, easy-to-not-double-check part (how the click actually reaches the browser vs. how my test reached it) is what silently broke.

---

## 4. Reversing my own architectural decision, same day, without hiding it
**Use for:** "Tell me about changing your mind." / "Handling pushback on a technical decision." / "Judgment under time pressure."
**Source:** ADR-0006

**Situation.** My design spec called for a 3D flower-field illustration built with React Three Fiber for the career page's signature visual moment. On the day I'd scheduled to build it, I made a deliberate call not to: it was my last day with AI-pairing support before a hard deadline, 3D bugs are expensive to debug, and I judged that a scroll-coupled SVG path with a formula I could derive on a whiteboard was something I could actually defend in an interview, whereas a 3D scene's correctness partly lives inside a third-party renderer I didn't fully control. I wrote that reasoning into an ADR and built the SVG version instead.

**Task.** Later that same day, I was asked to build the field anyway.

**Action.** Rather than silently overriding my own documented decision or treating the request as invalidating my morning's reasoning, I named the tension directly, then applied the same underlying logic to a different question: not "should I build this" but "how do I build this without taking on the risk I'd already ruled out." I built the field in SVG and CSS - a hex-color interpolation plus one animation-frame loop that only runs during the brief theme-toggle transition - keeping the heavy 3D dependency out of the bundle entirely. I amended the original ADR with a dated addendum rather than rewriting it, per a documentation convention I'd set for the whole build: never silently edit a decision record to make it look like the reversal was the plan all along.

**Result.** The feature shipped, the bundle-size goal was still met (2.3kB added across all three build stages, versus the hundreds of kB a 3D library adds even with code-splitting), and the decision record shows both the original reasoning and the reversal intact. The way I frame it now: the decision was never "no 3D" - it was "no risk I can't afford today," and that same reasoning, reapplied hours later, argued for a specific implementation rather than against building the feature at all.

---

## 5. Designing a rate limiter I knew wasn't a real rate limiter
**Use for:** "Tell me about a security/reliability trade-off." / "Technical honesty." / "Working within constraints."
**Source:** ADR-0004, decision 1

**Situation.** I needed to protect a free-tier Gemini API key behind my portfolio's chat widget from abuse, running on stateless serverless functions with no database.

**Task.** Design guardrails that actually hold up, on infrastructure where the obvious approach - an in-memory request counter - resets on every cold start and isn't shared across concurrent instances.

**Action.** Instead of shipping the in-memory counter and describing it as "rate limiting" the way a first pass might, I explicitly separated my controls by what kind of guarantee they actually provide. Billing disabled on a dedicated cloud project - a hard, structural $0 ceiling regardless of traffic. A deterministic per-request output-token cap - hard, because it's stateless and holds on any instance. Input-length and history-length bounds - hard, because the token cap alone only bounds output, not the cost of what's sent in. The upstream provider's own 429 response - hard and distributed, because their quota ledger is authoritative across every instance I don't control. And only then, the in-memory sliding-window counter - labeled explicitly, in the code comment and in my own documentation, as best-effort: it blunts casual hammering before it reaches the provider, and nothing more. I considered adding a real distributed store (Redis-backed) and rejected it: it would add a second external service, a second secret, and a network round-trip to harden a risk whose actual blast radius - given billing was already off - was availability, not cost.

**Result.** Five layered controls shipped, four of them real guarantees, one honestly labeled as a mitigation rather than dressed up as more than it is. In review conversations, leading with "here's which of these five actually hold up under load, and here's the one that doesn't and why that's still the right call" gets a materially better reaction than presenting five controls and hoping nobody asks about the weakest one.

---

## 6. Building the accessible version first, not as a fallback
**Use for:** "Tell me about accessibility work." / "A time you chose the harder-but-more-correct path." / "Design decisions with real trade-offs."
**Source:** ADR-0005

**Situation.** My design spec asked for a visually rich, animated career-timeline page - an illustrated stem that grows as you scroll, marking each career milestone.

**Task.** The obvious build order is: build the visual centerpiece, then retrofit an accessible text alternative alongside it. I judged that ordering was backwards.

**Action.** I built the entire career story first as a plain, semantic ordered list - real `<h2>` headings, real list items, zero dependency on any visual layer - and made a structural rule for myself: the illustration would be pure decoration layered on top, reading its positions live from that already-rendered content, never the other way around. Concretely, the list carries `aria-hidden="false"` real content; the animated stem is `aria-hidden="true"` and derives every coordinate it draws from data attributes already sitting on the server-rendered list DOM. I also made the reveal-on-scroll animation state a plain DOM attribute set by a component that renders nothing, rather than React state - which kept the page server-rendered and meant the list mode isn't degraded performance-wise by the decoration sitting on top of it.

**Result.** Lighthouse accessibility scored 100 on the deployed page, and - more importantly than the score - nothing in the illustration layer can ever become the only place a piece of information lives, because it was never the primary copy to begin with. When I later hit a bug where the illustration briefly broke entirely (story #2 above), the accessible list version was completely unaffected, because it never depended on the thing that broke. That's the argument I make for building the accessible path as the substrate rather than a fallback: it isn't just an ethical default, it's a resilience property you get for free.

---

## 7. A verification tool that found a real bug in the thing it was built to demonstrate
**Use for:** "Tell me about testing/verification without a test framework." / "A tool paying for itself." / "Attention to detail."
**Source:** Playground contrast lab

**Situation.** I built a small interactive tool for my portfolio's "playground" section specifically to *demonstrate* my site's accessibility discipline - it reads my site's real color tokens live from the page and computes WCAG contrast ratios against the actual formula, rather than showing a canned example.

**Task.** The day I shipped it, I ran it against my own site's palette as a demo, not expecting to find anything - the tool was meant to showcase existing work, not audit it.

**Action.** It immediately flagged one of my own muted-text tokens failing the AA contrast threshold in dark mode (3.73:1 against a 4.5:1 requirement) - a failure invisible to the eye at normal reading distance, exactly the kind of thing a visual review signs off on without catching. I fixed the token usage the same day and documented the token as decorative-only going forward rather than quietly re-tuning the color to hide the failure.

**Result.** The bug is caught, fixed, and documented, and it happened again later in the build - a second contrast pair failed AA by 0.04, caught the same way after a visual pass had already approved it. What I use this for in interviews: building verification tooling that reads live state rather than a hardcoded example isn't just cleaner code, it's a tool that can't drift from what it's checking and can catch things a human eye reliably misses - this one paid for itself on day one.

---

## 8. Catching my own resume claims before an interviewer would
**Use for:** "Tell me about a mistake you caught yourself." / "Integrity / attention to detail." / "Handling being wrong."
**Source:** interview-prep.md §15

**Situation.** Before putting my portfolio site's case studies live, I had the claims in them - several drawn from my own resume language - checked directly against the actual source repos rather than assuming prose I'd already written was accurate.

**Task.** Verify every non-trivial technical claim on the public case-study pages was actually true of the shipped code, not just directionally true or true of an earlier plan.

**Action.** Four claims didn't survive the check, two of them from my own resume: "independent CI/CD pipelines per module" turned out to be one unified CI job across all packages, not per-module pipelines; "zero-redeploy module registration" was true only for updating an already-registered entry, not for onboarding a genuinely new one, which still requires a code change and redeploy. I corrected all four at the source with a dated note explaining specifically what was wrong, rather than quietly editing the language to something safer-sounding.

**Result.** Two other claims I checked the same way held up completely, which mattered to me as evidence the review was a real check and not a reflexive walk-back. Now I open with this proactively in interview conversations rather than waiting to be caught: "before this went public I had it checked against the actual repos, and four claims didn't survive, including two on my own resume - they're corrected with a dated note, not silently swapped." It preempts the worst version of that discovery happening live in the room, and it's a stronger credibility signal than never having had an error at all.

---

## Notes on use

- These map roughly to Amazon-style leadership-principle prompts (Dive Deep → #2, Ownership/Deliver Results → #3, Are Right A Lot / Disagree & Commit → #4, Insist on Highest Standards → #5/#7, Earn Trust → #8, Customer Obsession via accessibility → #6, Bias for Action → #1). Match the story to the principle being probed, not the other way around.
- Every number and claim above is sourced from `interview-prep.md` / the ADRs - if a follow-up question goes past what's written here, that document has the full depth (formulas, exact measurements, rejected alternatives).
- Atlas and Cogent-AI are separate repos with their own case-study claims (§15 of `interview-prep.md` has the strongest ones), but this file only covers stories this repo's own build history can back - don't borrow an Atlas/Cogent story and tell it as if it happened here.
