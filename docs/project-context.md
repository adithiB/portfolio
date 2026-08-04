# Project Context — Full Onboarding Doc for AI Assistants

**Purpose of this file.** Everything a new AI assistant needs to work in this
repo competently on turn one, without reading the whole codebase or every ADR
first. It is a synthesis, not a replacement — where a decision has real
nuance, this file gives the conclusion and points at the source of record.
Start here, then follow the links only when a task needs that specific depth.

**Repo:** `git@github.com:adithiB/portfolio.git` · single Next.js app, ~97
commits at time of writing · Windows dev environment (PowerShell primary,
Git Bash available).

---

## 1. What this project actually is

This repo is **one of three pieces** of a 40-day portfolio build for a
frontend/platform engineer (Adithi Balaji, ~2 years at Samsung
Electro-Mechanics, Angular + Module Federation) relocating to Australia on a
MATES visa. The other two pieces — **Atlas** (polyglot micro-frontend
platform) and **Cogent-AI** (multi-tenant LLM cost/observability platform) —
are **separate repositories**, not part of this codebase. This repo only
*references* them: their case-study content lives here as typed data
(`lib/case-studies/atlas.ts`, `lib/case-studies/cogent.ts`), authored from
those repos' own READMEs/ADRs.

**This repo is the third piece: the portfolio site itself** — a Next.js
marketing/case-study site with one live AI feature (a grounded chat widget).
Full three-project context: `../CLAUDE.md` (the constitution — read this
first if you haven't) and [`docs/portfolio-plan.md`](portfolio-plan.md) (the
40-day master plan, resume bullets, why-these-projects reasoning).

**Why this matters for how you should behave in this repo:** the site's job
is explicitly *not* "get noticed cold" — networking/referrals are doing that
work in parallel. The site's job is to **hold up under a real 20-minute
technical conversation**. That standard drives almost every decision you'll
find in the ADRs: prefer a mechanism the author can defend on a whiteboard
over one that's more impressive but partly opaque (see ADR-0006, the R3F →
SVG/CSS reversal, as the clearest example). When extending this codebase,
optimize for **explainability and defensible correctness**, not feature
count or visual maximalism.

**Timeline context:** built in ~7 focused days (2026-07-29 → 2026-08-04) with
a hard external deadline (relocation, AI-tool access winding down
2026-08-05). The code and docs bear visible marks of that — same-day
pivots, same-day reversals, and a documented culture of recording
corrections rather than silently rewriting history (see §7).

---

## 2. Goals (in priority order)

1. **Landing** — a recruiter understands who Adithi is in under 30 seconds.
2. **Projects case studies** — an engineer can evaluate Atlas or Cogent-AI in
   under 5 minutes, with ADR-linked depth available if they want more.
3. **The AI chat widget** — proves AI-literacy *live*, in the same 60 seconds
   someone decides whether to keep reading, rather than just claiming it in
   prose.
4. **Journey** (career timeline) — accessible-first career story, with a
   scroll-coupled SVG "growing stem" as the memorable signature moment.
5. **Playground** — four self-contained technical toys that double as proof
   of the site's own design-system discipline (e.g., the contrast lab reads
   the *real* live token values, so it can't drift from the palette).

Full tier table (interview-critical / signature / nice-to-have /
designed-not-built) and the day-by-day build sequence:
[`docs/portfolio-ui-implementation-spec.md`](portfolio-ui-implementation-spec.md)
§1–2. **This spec file is the source-of-truth design document** — when its
prose disagrees with what's actually built, an ADR records the departure
(the spec itself is *not* silently edited after the fact — see §7).

---

## 3. Architecture

### System shape

Single Next.js 15 (App Router) app. No separate backend, no database. One
dynamic surface: the chat widget's route handler.

```
Browser
 ├─ Landing / Projects        — server-rendered, static content
 ├─ Journey                   — scroll-coupled SVG stem + fixed ambient ground band
 ├─ Playground                — 4 client-side toys, no network
 └─ Chat widget (mounted once in root layout, present on every route)
        │ POST /api/chat  (message + trimmed history)
        ▼
   Route handler (Node.js runtime, not Edge)
        │ input bounds → rate limit → bounded tool-calling loop
        ▼
   Gemini free tier (Google)
```

Full diagram and reasoning: [`docs/architecture.md`](architecture.md).

### Rendering strategy

- **Server Components by default.** Only leaf components that need browser
  APIs are `"use client"` — never whole pages. E.g. `journey-motion.tsx`,
  `theme-toggle.tsx`, the chat widget, the Playground toys are client;
  `app/page.tsx`, `app/projects/page.tsx`, `app/journey/page.tsx` are not.
- **No client-side data fetching for content.** All copy is imported as
  TypeScript modules (`lib/case-studies/*.ts`, `lib/journey.ts`) and rendered
  directly server-side.
- **Route-level code splitting, not manual `next/dynamic`.** Journey's stem
  scene and Playground's four toys (including a Canvas 2D L-system grower)
  are plain SVG/CSS/Canvas with zero heavy dependencies, so ordinary
  per-route splitting already keeps them isolated. **Rule for future work:**
  if you ever add a genuinely heavy dependency (charting lib, WebGL) to
  Journey or Playground, it *must* load via `next/dynamic` scoped to that
  route — this is a structural rule (spec §13), not a suggestion, and is
  what's kept Landing at 565 B / Projects at 268 B of route JS throughout
  the build.

### Theming

One CSS-variable-driven theme, defined on `:root` and `:root[data-theme="dark"]`
in `app/tokens.css`, bridged into Tailwind v4 via `@theme inline` (**not**
plain `@theme` — that copies resolved values and would freeze the theme).
Utilities compile to `var(--token)`, so flipping the `data-theme` attribute
restyles the whole site with **no JS, no React re-render**. Store is
`next-themes` (`components/theme/theme-provider.tsx`), light default,
`enableSystem: false` (deterministic default beats OS-detected dark),
`disableTransitionOnChange: true` (clean snap, no colour crossfade).

**Hard rules for any future component:**
- Never hardcode a hex value. Missing colour → add it to `tokens.css`.
- Tailwind's `dark:` variant is re-pointed at `data-theme` (not
  `prefers-color-scheme`) via `@custom-variant` in `globals.css` — using the
  stock variant would silently disagree with the theme store.
- Dark mode is a **re-anchor**, not an inversion: `--brand` (Forest) *lifts*
  from `#3F5137` to `#8FB07E` in dark because the dark background is itself
  forest-toned — reusing the light green as chrome would vanish into it.

Full rationale, alternatives rejected, and the measured contrast table:
[ADR-0001](adr/0001-css-variable-tokens-with-tailwind-theme-inline.md),
[ADR-0002](adr/0002-theme-store-next-themes.md).

### Scroll

Exactly **one** `ReactLenis root` instance, mounted at the shell root
(`components/motion/smooth-scroll.tsx`), vertical-only. Per-route "feel"
(Landing's smooth lerp vs. Projects' near-native) is achieved by
`components/motion/route-lerp.tsx` mutating the *shared* instance's
`options.lerp` on mount/unmount — never a second instance (two instances
each call `preventDefault()` on wheel events and fight each other).
Unmounted entirely (not slowed) under `prefers-reduced-motion`. No CSS
`scroll-behavior: smooth` anywhere — it fights Lenis and double-animates
anchor jumps, which matters because the chat widget's deep-link chips rely
on clean anchor scrolling. Full rationale: [ADR-0003](adr/0003-lenis-at-shell-root.md).

### The AI chat widget — the one dynamic feature

This is the most architecturally interesting part of the repo and the part
most likely to need future work. Full contract:
[`docs/api.md`](api.md). Full guardrail design: [ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md).

**Pipeline** (`lib/chat/`):
1. `use-chat.ts` (client) holds conversation history in React state, sends a
   trimmed window with each request, no server session.
2. `app/api/chat/route.ts` (`export const runtime = "nodejs"`) validates the
   payload, checks a best-effort per-IP rate limit, hands off to
   `lib/chat/loop.ts`.
3. `loop.ts` calls Gemini (`lib/chat/gemini-client.ts`, raw REST `fetch`, no
   SDK — keeps the client bundle free of any Gemini code) with one tool,
   `link_to_section` (`lib/chat/tools.ts`), bounded to `MAX_TOOL_ROUNDS = 2`;
   the final round sets `toolConfig.mode = "NONE"` so the model is
   *structurally* forced to return text.
4. Grounding is **prompt-stuffed**, not RAG (`lib/chat/corpus.ts` +
   `lib/chat/profile.ts`) — the corpus (~17KB) is small enough that
   retrieval would add complexity with no capability gain. The corpus is
   built from the *same* case-study objects `/projects` renders, so it can't
   drift from the page it deep-links into.
5. Three independent, honestly-labeled guardrails (not one): a deterministic
   per-response `MAX_OUTPUT_TOKENS = 320` cap (the only *hard*, stateless
   guarantee), a best-effort in-memory sliding-window rate limiter
   (`lib/chat/rate-limit.ts`, resets on cold start — **known, accepted
   gap**), and Gemini's own daily free-tier quota as the authoritative
   backstop (a 429 is caught and surfaced identically to the local limiter).

**Security-relevant detail:** the model never emits a URL or arbitrary text
for the tool. It emits a `(project, section)` pair, both constrained by
`enum` in the function declaration (closed sets from `lib/site.ts`), so a
hallucinated slug is structurally impossible to *emit*. `executeLinkToSection`
is pure (no I/O), so the loop can never hang on tool execution.

**Secret handling:** `GEMINI_API_KEY` is read via `process.env` **inside the
route handler body**, never at module scope — a build-time capture would be
a real leak risk. Verified by grepping `.next/static` for the hostname, the
key value, and the key *name* — all absent from the client bundle.

**If you're asked to modify the chat widget:** read ADR-0004 in full first —
it documents a real bug that was caught and fixed (`toHistoryTurns` pairing
logic in `use-chat.ts`, see §7 below) and several non-obvious client-side
scroll/hash-navigation fixes that took multiple iterations to get right on a
real deployed page, not localhost.

### Data model — no database, deliberately

Three tiers of state, each already the right tool for its scope (full
reasoning: [`docs/architecture.md`#data-model](architecture.md#data-model-no-database)):

- **Static content** (case studies, Journey milestones, nav config) — typed
  TS objects in `lib/`, versioned in git, checked at build time.
- **Ephemeral in-memory state** — the chat rate-limit map. Intentionally
  scoped to one warm serverless instance.
- **Client-side, unpersisted state** — chat history (lost on reload by
  design, no account system) and theme preference (`localStorage`, not a
  server record).

If a future feature needs real persistence, that's a new architecture
decision (provider, schema, migration story) and deserves its own ADR — do
not bolt it on silently.

---

## 4. Coding conventions

- **Strict TypeScript everywhere**, `noEmit`, path alias `@/*` → repo root.
  No `any` in the reviewed source; unions and `readonly` are used
  pervasively for data shapes (see `lib/chat/types.ts`, `lib/site.ts`).
- **`"use client"` only on the component that actually needs it**, placed on
  the narrowest leaf, never on a page or a wide subtree. This is enforced by
  convention, not tooling — check before adding a new client component that
  you couldn't push the boundary narrower.
- **No hardcoded colours.** Every colour is a token from `tokens.css`,
  referenced via Tailwind utility (`bg-bg`, `text-text-muted`) or
  `var(--token)`. The one flagged exception in the codebase
  (`DAY_GROUND`/`NIGHT_GROUND` hex constants in `tulip-field.tsx`) is
  explicitly commented as a deliberate departure, not an oversight — that's
  the pattern to follow if you ever need another exception: comment it, cite
  why, don't do it silently.
- **Comment style:** sparse, but where present, comments are *substantial*
  — they explain **why**, often with a measured number or a rejected
  alternative, not what the code does. Look at `lib/fonts.ts`, `lib/cn.ts`,
  `components/motion/reveal.tsx` for the house style: a short doc comment
  above the export citing the spec section, the alternative considered, and
  (when relevant) what was actually measured in the browser to justify the
  choice. New code in this repo should match that register — don't write
  comments that restate the code, and don't skip a comment where a
  non-obvious constraint or rejected alternative exists.
- **`cn()` not clsx/tailwind-merge** (`lib/cn.ts`) — a 4-line joiner,
  deliberately not a dependency, because nothing yet needs Tailwind
  class-conflict resolution. Re-evaluate only if that need actually arises.
- **No CSS-in-JS, no styled-components.** Tailwind utilities + the token
  bridge is the only styling mechanism.
- **ESLint:** `next/core-web-vitals` + `next/typescript` via flat config
  (`eslint.config.mjs`). `.claude/**` is ignored (agent worktrees carry their
  own build output that isn't project source).
- **`npm run typecheck` and `npm run lint` are manual steps**, not
  git-hooked. Run both before considering a change complete — this is
  explicitly called out in `setup-guide.md` as not automated.
- **No test harness in this repo.** Verification throughout the build has
  been *measurement-based* — reading computed styles/contrast ratios in a
  live browser, checking the accessibility tree, replicating animation math
  in a standalone script and asserting monotonicity, grepping build output
  — documented per-ADR under each "Verification" section, not asserted by a
  test suite. If you add tests, that's a real scope decision (see
  ADR-0005's "no automated tests" consequence for the reasoning that's held
  so far); don't assume a framework is already wired in.

---

## 5. Naming conventions

- **Files:** kebab-case for all `.ts`/`.tsx` (`chat-widget.tsx`,
  `journey-stem-scene.tsx`, `route-lerp.tsx`). Components export
  PascalCase (`ChatWidget`, `JourneyStemScene`).
- **Hooks:** `use-` prefixed filename, camelCase export (`use-chat.ts` →
  `useChat`, `use-focus-trap.ts` → `useFocusTrap`).
- **Directories are feature/domain-based**, not type-based beyond the
  top-level split: `components/{layout,theme,motion,decor,journey,projects,
  chat,playground}/`, `lib/{chat,case-studies}/`. When adding a new
  component, put it in the folder matching what it's *for*, not a generic
  `common/` bucket.
- **Slugs are load-bearing contracts, not cosmetic labels** — this is the
  one naming rule most likely to bite you if broken:
  - `ProjectSlug = "atlas" | "cogent"` and `CaseStudySection["slug"]`
    (`"problem" | "architecture" | "decisions" | "tradeoffs" | "results"`)
    are defined once in `lib/site.ts`. `caseStudySectionId(project, section)`
    produces `#atlas-architecture` etc. — these anchor IDs are what the chat
    widget's `link_to_section` tool deep-links to (via a Gemini function
    `enum`), what the case-study page's own section headings carry as `id`,
    and what `tab-switcher.tsx`'s hash-sync logic reads. **Renaming a slug
    breaks the chat widget silently** (the model would emit an enum value
    that no longer resolves) unless every one of those call sites is updated
    together.
  - CSS custom-property names map **1:1** onto the spec's token names with
    zero aliasing (`--text-muted` → Tailwind utility `text-text-muted`, not
    a prettier alias). This is deliberate (ADR-0001) — awkward utility names
    are the accepted cost of a traceable 1:1 mapping back to the design
    spec.
- **DOM data-attributes as a public contract**, not incidental: Journey's
  accessible timeline exposes `[data-journey-node]`,
  `[data-journey-marker]`, `[data-journey-segment]`,
  `[data-journey-index]`, `[data-journey-id]`, `data-revealed`. These exist
  specifically so a decorative layer (the stem scene) can read live
  positions from already-server-rendered DOM without prop-drilling or refs
  crossing a server/client boundary. If you add another decorative layer
  attached to Journey, prefer reading these attributes over inventing a new
  channel.

---

## 6. Business logic — where the "real" logic lives

Most of this site is presentational; the business logic worth understanding
is concentrated in a few places:

| Concern | Where | What it does |
|---|---|---|
| Chat request/response contract | `lib/chat/types.ts`, `app/api/chat/route.ts` | The `ChatResponse` discriminated union (`answered` / `out-of-scope` / `rate-limited` / `error`) is what every UI state renders from — always HTTP 200 for a well-formed request, errors live in the body's `kind`. |
| Tool-calling loop | `lib/chat/loop.ts` | Bounded Gemini function-calling loop; the one place with real control flow and a real (if unlikely) unreachable-fallback branch. |
| Chat history pairing | `lib/chat/use-chat.ts`'s `toHistoryTurns` | Non-obvious: rate-limited/error replies are *not* replayed as model turns (they never came from the model), and if the assistant side of a pair is excluded, its user turn is dropped too — see the documented bug in ADR-0004 for why this matters. |
| Deep-link resolution | `lib/chat/tools.ts`'s `executeLinkToSection` | Pure function, closed-enum validation, the structural guarantee that a hallucinated section can't become a broken link. |
| Rate limiting | `lib/chat/rate-limit.ts` | Sliding-window log keyed on `x-forwarded-for`/`x-real-ip`, explicitly labeled best-effort (see §3 above). |
| Case-study content structure | `lib/case-studies/types.ts`, `atlas.ts`, `cogent.ts` | The five-part spine (Problem → Architecture → Decisions → Tradeoffs → Results) both projects share; also feeds the chat corpus and the architecture-diagram component. |
| Journey content/order | `lib/journey.ts` | Typed milestone list (root/leaf/bloom/bud kinds drive typographic weight); the *sequence itself* is treated as information (list semantics matter for a11y, see ADR-0005). |
| Nav/route-active logic | `lib/site.ts`'s `isActiveRoute` | Exact match for Home, prefix match otherwise. |
| Reveal-on-scroll state | `components/journey/journey-motion.tsx`, `components/motion/reveal.tsx` | Renders nothing; sets a DOM attribute (`data-revealed`) that CSS keys off — deliberately not React state, to keep Journey server-rendered and cheap. |
| Theme sync | `components/theme/theme-provider.tsx`, `theme-toggle.tsx` | Single source of truth is `data-theme` on `<html>`; do not introduce a second theme signal. |

---

## 7. Important files (quick map)

```
CLAUDE.md                          the constitution — read first for tone/priorities
README.md                          entry point, commands, current status
docs/
  architecture.md                  system shape, why no DB
  api.md                           POST /api/chat contract
  components.md                    per-component purpose map (source has the full rationale)
  setup-guide.md                   env vars, install, troubleshooting
  deployment.md                    Vercel Hobby specifics, rollback
  portfolio-plan.md                the 40-day master plan across all 3 repos, resume bullets
  portfolio-ui-implementation-spec.md   THE DESIGN SPEC — source of truth for intent
  roadmap.md                       designed-not-built + open items + explicit non-goals
  known-issues.md                  open/closed tracked items — check before assuming something's done
  session-notes.md                 day-by-day build log
  interview-prep.md                Q&A prep drawn from the real commit history
  adr/000{1..6}-*.md               architecture decisions, several with dated amendments — read amendments, not just the original Decision

app/
  layout.tsx                       root shell: theme store, Lenis, landmark set
  tokens.css                       design tokens, both themes
  globals.css                      Tailwind<->token bridge, @custom-variant dark
  api/chat/route.ts                the one API route

lib/
  site.ts                          nav config, PROJECTS, CASE_STUDY_SECTIONS — the slug contract
  chat/                            the chat widget's entire server-side pipeline
  case-studies/{types,atlas,cogent}.ts   typed case-study content
  journey.ts                       typed Journey milestones

components/
  journey/tulip-field.tsx          the most-amended piece of UI in the repo — read ADR-0006's amendments before touching it
  journey/journey-stem-scene.tsx   the scroll-coupled SVG stem, Journey's actual Signature feature
  chat/                            launcher/panel/cards for the widget
```

---

## 8. Generated code vs. handwritten

Almost everything is handwritten. The one exception:

- **`components/decor/portrait-strokes.ts`** — SVG path data for the hero
  portrait's stroke-drawn illustration. **Generated**, not hand-authored:
  produced from a source PNG by a throwaway Python script (alpha mask →
  `skimage.morphology.skeletonize` → graph walk → Ramer-Douglas-Peucker
  simplify → Catmull-Rom smoothing into cubic beziers), then eyeballed
  against the source before committing. The script itself is not checked
  into this repo (throwaway). If the portrait ever needs to change, the
  path is: regenerate via a similar pipeline, don't hand-edit the emitted
  path data.
- `next-env.d.ts`, `tsconfig.tsbuildinfo` — standard Next.js/TS generated
  files, gitignored/build artifacts, never hand-edit.
- Everything else — every component, every ADR, every doc, all `lib/`
  content — is handwritten (in the sense of authored through this build's
  own AI-assisted-but-human-directed process; there is no CMS, no
  codegen pipeline, no scraped/templated content).
- `public/resume.pdf` is an **external, manually-maintained artifact** — its
  text layer is glyph-encoded (custom font subset, no usable ToUnicode map)
  and could not be programmatically extracted or diffed against the site's
  copy. This is a standing, explicitly flagged gap: `lib/chat/profile.ts`'s
  résumé facts were built from `CLAUDE.md`/`portfolio-plan.md`/case-study
  bullets, not verified against the actual PDF text. See §10.

---

## 9. Reasoning behind every major decision (condensed)

Full text is in each ADR; this is the "can you defend this in conversation"
summary. **Note the amendment pattern** (§10 below) — several of these were
revised same-day, and the ADR's *Decision* section is sometimes stale
relative to its own *Amendment* section. Always read to the bottom of an ADR.

- **[ADR-0001](adr/0001-css-variable-tokens-with-tailwind-theme-inline.md) —
  CSS-variable tokens + `@theme inline`.** Chosen over `dark:` variants on
  every utility (doubles every colour decision at the call site, scales
  badly past two themes) and over CSS-in-JS (puts colour on the JS critical
  path, works against the Lighthouse ≥90 target). `@theme inline` (not
  plain `@theme`) is the load-bearing detail — it emits a live reference,
  not a frozen resolved value.
- **[ADR-0002](adr/0002-theme-store-next-themes.md) — `next-themes`, not
  hand-rolled.** The hard part of a theme store is avoiding a flash of
  wrong theme on load, which needs a blocking pre-paint `<script>` — a
  solved problem not worth re-deriving. `enableSystem: false` because the
  whole warm-ivory identity is built around light being the default,
  regardless of OS setting.
- **[ADR-0003](adr/0003-lenis-at-shell-root.md) — one Lenis instance,
  vertical-only, unmounted (not softened) under reduced motion.** Two
  instances fight over scroll position; unmounting is simpler *and* more
  correct than faking reduced motion with `lerp: 1`.
- **[ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md) —
  layered, honestly-labeled guardrails.** Rejected a durable distributed
  rate-limit store (Upstash/Redis) — the blast radius of a determined bot is
  *availability*, not money (billing is off), and the daily quota already
  fails closed. Paying real complexity to partially harden an
  already-bounded risk wasn't worth it at this scale. Also: prompt-stuffed
  grounding over RAG (corpus too small to need retrieval), non-streaming
  responses (an `aria-live="polite"` region conflicts with token-level
  streaming — the accessibility requirement wins).
- **[ADR-0005](adr/0005-journey-list-mode-as-substrate.md) — List mode is
  the accessible path, not a fallback bolted onto a canvas.** Built the
  story once as semantic `<ol>`/`<li>` DOM, with every visual layer
  (reveals, later the stem scene) as *additive* decoration reading from data
  attributes on that DOM — so tomorrow's visual layer never risks becoming
  the only copy of the information.
- **[ADR-0006](adr/0006-journey-scroll-stem-not-tulip-field.md) — the
  Signature moment shipped as SVG/CSS, not React Three Fiber.** The spec
  named an R3F tulip field; it was never built. Reasoning: 3D risk on the
  one day with no AI-assist runway left after a bug, versus a feature built
  entirely from primitives already proven earlier in the build
  (`pathLength` stroke-draw). Also: a scroll-coupled SVG path with a
  documented, whiteboard-derivable progress formula is a materially easier
  thing to defend unscripted than a scene whose correctness partly lives in
  a third-party renderer. **This ADR has two same-day amendments** — the
  field was built after all, then substantially reworked (sun/moon control
  removed, ten flower glyphs removed) later the same day. Read all three
  sections before touching `tulip-field.tsx`.

---

## 10. Common pitfalls (things that have already bitten this build)

- **Never run `npm run build` while `npm run dev` is running.** Both write
  to `.next`; on Windows, the production build deletes the dev server's
  manifests out from under it, producing `ENOENT … _buildManifest.js.tmp`.
  This is environmental, not a code bug. Recovery: `rm -rf .next` and
  restart `dev`. (This is why several verification passes in ADRs/session
  notes could not get a fresh production bundle-size number mid-session —
  a concurrent dev server made a build unsafe to run.)
- **`next/link`'s client-side navigation does not fire a native `hashchange`
  for a same-page hash-only href** (confirmed on Next.js 15.5.22). Anything
  that needs a same-page hash change to be observable (the chat widget's
  `ChipRow`) must assign `window.location.hash` directly rather than relying
  on `Link`.
- **The verification/browser-automation environment used throughout this
  build cannot composite frames** (`document.visibilityState` stays
  `"hidden"`) — `requestAnimationFrame` never fires, `IntersectionObserver`
  never reports visibility, and screenshots can time out. This is recorded
  as an environment limitation in multiple ADRs, not a defect. **Practical
  consequence for you:** any animation/scroll-coupled feature's *visual*
  correctness (smoothness, timing, "does it actually look right") cannot be
  verified in that kind of harness — it needs a human eye on a real
  deployed URL, or (as this build did) independent replication of the
  underlying math in a standalone script to at least verify the formula is
  monotonic/correct, which is a real check but not a substitute for looking
  at it move. If you're doing similar verification work, be explicit about
  which of the two you actually did — this codebase has an established
  norm of stating that distinction rather than blurring it (see
  known-issues.md's explicit callout that "a measurement that cannot fail
  when the feature is entirely absent is not a check").
- **`GEMINI_API_KEY` must be read inside the route handler body, never at
  module scope.** A module-scope read risks being captured into a build
  artifact; this is a deliberate, documented pattern (ADR-0004 decision 6),
  not an accident of where the line happens to sit.
- **Bundle-size figures across docs disagree and are dated, not current.**
  `/journey`'s route-JS size is quoted differently in the README, multiple
  ADR amendments, and known-issues.md — each is accurate *as of the commit
  it was measured against*, and several explicitly say they were never
  reconciled against later ones. Don't treat any single quoted number as
  current without re-measuring; treat ADR-0006's amendments and
  known-issues.md as the more recent sources, but note they don't fully
  agree either.
- **Docs and ADRs drift after same-day pivots and don't always get
  corrected.** This is a named, tracked pattern in `known-issues.md` (see
  "ADRs drifted after mid-build pivots"), not a one-off. Before relying on
  an ADR's *Decision* or *Context* section as current truth, check for a
  dated **Amendment** below it — several (0002, 0003, 0005, 0006) have one
  or more, and the amendment is what's authoritative, not the original
  prose (which is deliberately left unedited as a record of original
  intent, per this build's own convention — see §11's "reconciliation, not
  silent edits" discipline).
- **The résumé PDF (`public/resume.pdf`) has not been verified against the
  chat widget's grounding facts** — its text layer can't be programmatically
  extracted (glyph-encoded font subset). If you're asked to reconcile the
  two, this needs a human reading the actual rendered PDF, not a diff tool.
  Specifically flagged as needing a check for two already-corrected claims
  that might still be sitting uncorrected in the PDF itself: Atlas's
  "independent CI/CD pipelines per module" / "zero-redeploy module
  registration," and Cogent's "AWS Lambda" / "Postgres + DynamoDB."
- **`--text-faint` and (in light theme) `--highlight` fail WCAG AA as text**
  — this is a known, accepted, documented constraint (ADR-0001), not a bug
  to silently fix by re-tuning the palette. `--text-faint` is
  decorative/disabled-state only; `--highlight` has exactly one accepted
  sub-AA placement (Journey's "what's next" bud, which is `aria-hidden`
  decoration backed by real text). Don't "fix" these by changing the hex
  values — the four brand hues are locked by the design spec.

---

## 11. A documentation convention worth knowing before you write anything

This build has a consistent, explicit norm: **when a decision or a doc turns
out to be wrong or stale, add a dated amendment rather than silently editing
the original.** This shows up in ADR-0002, 0003, 0005, and 0006 (each has
one or more "Amendment, <date> — ..." sections appended below the original
Decision), and in `portfolio-plan.md`'s inline "> **Corrected <date>.**"
blockquotes. The stated reason (ADR-0006): rewriting a doc wholesale under
time pressure to match reality after the fact is "the exact kind of shallow
doc edit this build has repeatedly found and had to walk back." If you're
asked to update a doc in this repo and the existing content is stale rather
than simply incomplete, **follow this convention** — append a dated
amendment/correction rather than rewriting history, unless the user
explicitly asks for a clean rewrite.

---

## 12. Future plans

Full detail: [`docs/roadmap.md`](roadmap.md), [`docs/known-issues.md`](known-issues.md#open).

**Designed but deliberately not built (legitimate end states, not
unfinished work):**
- Journey **Explore mode** — a horizontal walk-through alternative to List
  mode. List mode already serves all the content; Explore would be a second
  presentation of the same data, not new information.
- A richer assistive-tech surface for the tulip field (e.g. "view as
  table") beyond what List mode already provides.

**Open items actually worth picking up:**
- The footer tulip field's redesign into a soft, blurred tulip-silhouette
  band behind the crisp stem (currently just a ground gradient + night-only
  fireflies) — deferred deliberately after two prior passes were spent
  iterating on the wrong layer; this is a design problem, not a bug fix.
- A clean PageSpeed Insights baseline for `/journey` from *before* any
  decorative scene existed, so a Lighthouse number can be attributed to a
  specific layer rather than "the two scenes together."
- `lib/chat/profile.ts`'s positioning line quotes a pre-redesign Landing
  headline that no longer exists — needs a decision (update the quote, or
  drop the quote-framing), not a mechanical fix.
- The human eyeball of `public/resume.pdf` described in §10.

**Explicitly out of scope** (per `CLAUDE.md`'s standard for this specific
piece of the three-project build): accounts, a CMS, a real database-backed
content pipeline, multi-locale support — anything that would turn this site
into a fourth product in its own right rather than a vehicle for the two
case studies. If a future request pushes in that direction, flag the
scope question explicitly rather than building it.

---

## 13. If you're asked to add a feature here

Quick decision checklist, derived from the patterns above:

1. **Which tier does it belong to?** (interview-critical / signature /
   nice-to-have / designed-not-built — CLAUDE.md's framing). State it before
   building, out loud, the way this build's own docs do.
2. **Does it need a new colour?** Add it to `tokens.css` in both theme
   blocks first; never inline a hex.
3. **Does it need client interactivity?** Push `"use client"` to the
   narrowest leaf component, not the page.
4. **Does it touch Journey's DOM contract** (`[data-journey-*]`
   attributes)? Read ADR-0005 first — the contract exists so decorative
   layers stay additive.
5. **Does it touch the chat widget?** Read ADR-0004 in full — the guardrail
   layering, the history-pairing bug, and the hash-scroll fix are all
   non-obvious and easy to accidentally regress.
6. **Does it add a dependency heavier than what's here (Tailwind, Lenis,
   next-themes, lucide-react)?** Route-scope it with `next/dynamic` if it
   lands on Journey or Playground; never let it reach Landing/Projects.
7. **Record the decision.** If it's interview-critical or reverses something
   documented, it likely earns an ADR (or an amendment to an existing one,
   per §11) — check `docs/adr/` for the numbering convention and follow the
   existing ADR template (Context / Decision / Alternatives considered /
   Consequences / Verification).
