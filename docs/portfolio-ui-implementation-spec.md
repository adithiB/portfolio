# Portfolio — UI Implementation Specification

**Purpose.** Implementation-ready spec for the portfolio site. It closes every open design decision so Claude Code can be handed one section at a time ("implement §X") with nothing left to invent. Companion to `const.md` and `portfolio-plan.md`; it inherits their time-boxing tiers and the standard that the portfolio's job is to *hold up under a real conversation*, not to get noticed cold.

**What this version optimizes for.** Two things, in this order: (1) the pages and features that must survive a recruiter skim or an interview are built and live *first*, so the site is defensible from day 3 even if nothing after it ships; (2) the "fun" — the tulip field and the Playground — is real and deliberate (it's a personal site, it should read as a person), but it is layered on top of the load-bearing core so it can degrade or defer without touching anything that matters. Every feature below carries a tier; the build sequence in §2 is dependency-ordered and pre-marks the cut lines.

**Concept (locked).** A personal portfolio built on a **garden metaphor** — felt everywhere through motion and line-work, drawn literally in exactly one place (the tulip field). Sophisticated, not childish. Works for a recruiter skimming in 30 seconds and an engineer evaluating depth in 5 minutes. "Fun and brains" is the deliberate identity — but the brains (two flagship case studies + a live AI feature) are the load-bearing half and are protected from every time cut.

**Stack (locked).** Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 (reads `var(--token)`) · Framer Motion (UI interaction) · React Three Fiber + Drei (tulip field only) · Lenis (smooth vertical scroll) · Lucide React (icons) · `next/font` self-hosting the three faces · Vercel. Deliberately a React project for the AU market; Atlas remains the Angular/Module-Federation flagship *in content*, so Angular depth is still demonstrated through the case study.

---

## 1. Tiers (applied to every feature below)

- **Interview-critical** — must ship, must be defensible unscripted. Full rigor. *Never cut.*
- **Signature** — the memorable personal moment. Protected, but may **degrade** (simpler scene) rather than be cut.
- **Nice-to-have** — ships if the week is on track; a shortcut here is stated, not hidden.
- **Designed-not-built** — deferred with a short ADR. This is a legitimate interview answer, not a failure.

| Feature | Tier |
|---|---|
| Foundation (tokens, type, shell, routing, theme store) | Interview-critical |
| Landing (specific positioning + work-rights callout) | Interview-critical |
| Projects case studies (Atlas, Cogent-AI) | Interview-critical |
| **AI chat widget** ("ask about my work") | Interview-critical |
| Journey — **List mode** (timeline; also the accessible path) | Interview-critical |
| Tulip field — day/night, sun-as-toggle, ambient | Signature |
| Landing hero moment (cursor-reactive stems) | Nice-to-have |
| Playground — L-system grower + contrast/palette lab | Nice-to-have |
| Playground — motion/easing lab; token-bucket limiter | ~~Designed-not-built~~ → **both built 2026-08-03**, the limiter as a sliding-window log (see §11.4) |
| Journey — **Explore mode** (horizontal tulip walk) | Designed-not-built |

---

## 2. Build sequence (Jul 29 – Aug 5) — dependency-ordered, cut lines marked

Runway is eight continuous focused days. Pro access winds down Aug 5, and 3D bugs are the kind that eat a day with no AI left to help after — so risky 3D is front-loaded into the back-middle, not the last day, and Aug 5 is held as buffer/docs.

| Day | Date | Build | Outcome |
|---|---|---|---|
| 1 | Tue Jul 29 | **Foundation (§5–8):** tokens (both themes), `next/font`, Tailwind v4 var wiring, app shell + persistent nav + shared theme store, Lenis at shell root, routing. Landing scaffold. | Nothing renders right until this exists. |
| 2 | Wed Jul 30 | **Landing (§11.1) complete** + **Projects case studies (§11.2)**. | Load-bearing pages live and deployable. **Deploy checkpoint #1.** |
| 3 | Thu Jul 31 | **AI chat widget (§10) end-to-end.** | Third AI integration done; site is conversation-ready. This is the highest-return day. |
| 4 | Fri Aug 1 | **Journey List mode (§11.3).** | Career story live; the accessible path is complete. Site is now *fully defensible* even if no 3D ships. |
| 5 | Sat Aug 2 | **Tulip field day/night (§9).** Highest 3D risk lives here — if it fights, it *degrades* to a simpler static-ish field; it does not cascade, because everything load-bearing already shipped. | Signature moment. |
| 6 | Sun Aug 3 *(last day at Samsung — formalities)* | **Playground (§11.4): L-system grower + contrast/palette lab** (the locked pair). | Fun, on-brand, self-contained. |
| 7 | Mon Aug 4 | Polish pass, responsive/a11y verification, README + **ADRs** (incl. "designed-not-built" for Explore mode and any unbuilt toys). Motion/easing lab *if time*. | **Deploy checkpoint #2 (final).** |
| 8 | Tue Aug 5 *(Pro winds down)* | Reserved buffer / docs only. Token-bucket toy or an Explore-mode attempt **only** if everything else is done and solid. No new risky build on the last Pro day. | — |

**Architect so the cuts are free:** build List mode as Journey's primary experience with the tulip field (and, later, Explore) as an *additive* layer — never structure the page around a horizontal-scroll container. Keep Playground a fully self-contained route that can simply not ship. Do this and you never have to pre-commit to a cut: whatever is unfinished on Aug 4 becomes an ADR instead of a wound.

---

## 3. Sitemap

| Page | Route | Purpose | Motion register |
|---|---|---|---|
| Landing | `/` | Positioning, work-rights, project overview | Elevated, restrained: smooth scroll + tasteful reveals + one hero moment |
| Projects | `/projects` | Atlas & Cogent-AI case studies | Quiet, near-native scroll — nothing competes with reading |
| Journey | `/journey` | Career timeline + the tulip field | Light-hearted; the signature lives here |
| Playground | `/playground` | Curated technical toys | Loosest feel; each toy can run its own loop |

Persistent nav links all four from anywhere. No Module Federation — single-owner app; use App Router file routing + `next/dynamic` so heavy deps (R3F/Drei on Journey; canvas toys on Playground) are code-split onto their route and never bundled into Landing/Projects.

---

## 4. Metaphor application guide

Subtle everywhere, literal only in the tulip field:
- Section dividers → one thin **curved line** (a stem), never flower icons.
- Hover → small **upward nudge**, soft easing (growth), never a bounce.
- Loading → a line **drawing/filling** (growing), never a spinner.
- Icons → minimal single-line botanical marks (leaf, stem).
- The tulip field is the one place the metaphor is *drawn*; everywhere else it is *felt* through motion and line.

---

## 5. Color tokens (both themes)

Defined on `:root` (light, default) and `:root[data-theme="dark"]`. Tailwind v4 references these via `var(--…)`; **no hardcoded hex in components.** One `data-theme` flip re-resolves everything.

**Honesty note on provenance.** `--brand` (Forest), `--brand-soft` (Sage), `--accent` (Plum berry), and `--highlight` (Brass) are the locked brand palette from the original spec. The structural tokens (`--bg` variants, borders, muted/faint text, inks, tints) are **derived** to make the set build-ready — tune them, but keep the four brand hues.

```css
/* Light (default) */
:root {
  --bg:#F6F1E7;        --surface:#FCF9F0;    --inset:#EFE9DB;
  --border:#E1DAC8;    --border-strong:#D0C7B0;
  --text:#232520;      --text-muted:#6E6A5E; --text-faint:#96907F;

  --brand:#3F5137;     --brand-ink:#33422D;                 /* Forest — interactive chrome */
  --brand-soft:#8B9A7E;                                     /* Sage  — quiet structure/decoration */
  --accent:#8C4B63;    --accent-ink:#6E3A4E;                /* Plum berry — the sparing 10% accent */
  --accent-tint:rgba(140,75,99,.10);  --on-accent:#FDFBF5;
  --highlight:#B98A3E;                                      /* Brass — rare emphasis only */
  --focus:#3F5137;
}

/* Dark — re-anchored, NOT inverted. Forest is the base, so the interactive green must LIFT. */
:root[data-theme="dark"] {
  --bg:#20261A;        --surface:#262D1F;    --inset:#1A2015;
  --border:#343C2A;    --border-strong:#454F38;
  --text:#F3EEE2;      --text-muted:#A7A892; --text-faint:#7C7E69;

  --brand:#8FB07E;     --brand-ink:#B5CDA6;                 /* lifted — reads as chrome on the forest bg */
  --brand-soft:#A9BB9B;                                     /* sage, lifted */
  --accent:#D98AA3;    --accent-ink:#F0B6C6;                /* lifted AND re-saturated; on-accent flips dark */
  --accent-tint:rgba(217,138,163,.15);  --on-accent:#2E1620;
  --highlight:#D9A860;
  --focus:#8FB07E;
}
```

**Usage rule (prevents green-on-green mud — the Cogent discipline, reused).**
- `--brand` (Forest / lifted): links, active-nav "stem underline", default button border+text, focus ring.
- `--brand-soft` (Sage): stem dividers, subtle section tints, illustration fills. **Never place `--brand` and `--brand-soft` as adjacent fills without a border between them.**
- `--accent` (Plum berry): the ~10% highlight — timeline bud markers, the "active/current" bloom, hover accent, and the single filled hero CTA (see §7).
- `--highlight` (Brass): extremely rare — at most one or two placements total (e.g. the "what's next" node).

**Dark-mode principle (interview-ready, from the original):** light-mode accents get their character from *restraint*; dark-mode accents get theirs from *lift*. Here that principle also forces `--brand` to lift in dark — because the dark background *is* forest, a straight reuse of `#3F5137` as chrome would vanish. Both `--brand` and `--accent` re-anchor per theme, which is exactly why they live in CSS variables.

Contrast: `--text` on `--bg`/`--surface`, `--on-accent` on `--accent`, and `--brand` on `--bg` all meet WCAG AA in both themes — **verify in build** (§14).

---

## 6. Typography

| Role | Face | Usage |
|---|---|---|
| Display / headlines | **Fraunces** | Wordmark + page headlines only — carries almost all the "garden" personality |
| Body | **Inter** | Nav, paragraphs, cards — neutral, fast to read |
| Labels / meta | **JetBrains Mono** | Tech-stack tags, dates, versions — the engineering nod (also echoes Atlas's mono meta) |

Scale ~1.25–1.333: hero 44–56px · section header 28–32px · body 16–17px · label 12–13px. All three self-hosted via `next/font` (no layout shift, no external request — matters for the Landing perf budget, §13). Dark mode: bump body weight one step and add ~0.01em tracking — thin strokes lose contrast on the dark ground otherwise.

---

## 7. Buttons (locked)

Default action = **bordered `--brand`** (border + text, transparent fill) with a `ghost` (text-only) partner — the calm, Atlas-style discipline; a filled button reads heavy on these warm surfaces. **One exception:** the Landing hero CTA ("View projects") may be a single **filled `--accent`** button — the one place a strong primary call-to-action earns emphasis. Filled `--accent` appears nowhere else.

---

## 8. Motion system

- **One Lenis instance** at the shell root (not per-route). It drives **vertical page smoothing only.**
- **Framer Motion** for UI interaction (reveals, hover nudges, panel transitions).
- Respect `prefers-reduced-motion` **by testing with it on**, not by trusting library defaults — reveals become instant/opacity-only, the tulip field's day↔night tween becomes an instant swap, hover nudges drop.

**Per-page feel:** Landing — smooth lerp + scroll-triggered card reveals + the one hero moment (§11.1). Projects — near-native (high lerp), minimal reveal. Journey — smooth scroll + the tulip interaction. Playground — snappiest; toys run their own loops.

**Resolved — what Lenis syncs to (see §17.2):** *nothing in the 3D scene.* With Explore mode deferred, no camera is scroll-coupled. The tulip field is interaction-driven (the sun click) and ambient (idle sway on its own R3F `useFrame` rAF); it does not read page scroll. **There is no Lenis↔Three sync in MVP** — the earlier requirement is dropped. (If Explore mode is ever built, its horizontal camera translation is its own contained input handler — still not Lenis, which stays vertical-only.)

---

## 9. Signature interaction — the tulip field (Signature tier)

> **Amendment, 2026-08-01 (Day 5):** Journey's Signature moment shipped as two additive layers, both SVG/CSS with zero new dependencies rather than the R3F scene this section describes: a scroll-coupled growing stem (Rungs 1–3), and — after ADR-0006 first decided against it, then revisited that call the same day — the tulip field itself, built below the stem's payoff. **The field is BUILT, not deferred.** See `docs/adr/0006-journey-scroll-stem-not-tulip-field.md` and its amendment for the decision, the reversal, and why both still avoid `three`/`@react-three`. The prose below is left as the original design intent (R3F, `useFrame`, fog), not edited to match the SVG/CSS implementation after the fact — same discipline as ADR-0005's own amendments.

Lives on Journey, beneath the timeline. **Ambient and interaction-driven, not a mode the visitor must enter.**

- **Instanced meshes**, fixed tulip count; scene loaded behind an interaction / on route (via `next/dynamic`), never in the Landing/Projects bundle. Idle sway via `useFrame`.
- **Day and night share one geometry** — only lighting, sky gradient, fog, and tulip tint change:
  - *Day:* warm directional light, pale warm sky, saturated tulips (terracotta / brass / pink).
  - *Night:* cool low-angle moonlight, forest→ink sky gradient, desaturated blue-shifted tulips, a few glowing firefly points — the one thing night has that day doesn't.
- **The in-scene sun/moon *is* the theme control.** It is a **real focusable `<button>`** (overlaid/aligned to the rendered sun, keyboard-operable — not a bare click handler), so it satisfies §14. Activating it plays a 1–2s cross-fade (light color/intensity, sky, tulip tint) and writes site-wide theme state.
- Tween lighting via rAF interpolation, not discrete state jumps.

**Deferred:** the horizontal **Explore mode** (walk-through with per-milestone highlight cards, endless-runner chunk recycling). Designed-not-built ADR; attempt only inside the Aug 5 buffer if everything else is solid (§17.4). Its content is *already fully delivered by List mode*, so deferring it loses spectacle, not information.

---

## 10. AI chat widget — "Ask about my work" (Interview-critical)

The third live AI integration and the one feature every referral contact will actually touch. Reuses Cogent-AI's cost-cap/guardrail story almost verbatim — a few hundred lines, not a project.

**Provider (locked — $0, no card, no subscription).** Google **Gemini free tier** (a Flash / Flash-Lite model), called from the Vercel route handler. The free tier includes **function calling** (so `link_to_section` works without upgrading) and needs no credit card. **Billing stays OFF** on a dedicated Google Cloud project used only for this widget — enabling billing on a Gemini project deletes the free tier entirely on that project (every call bills from the first token), so isolating it is the safeguard. Same discipline as `prompting-guide.md`'s API-billing trap, different vendor. Hosting is Vercel **Hobby** (free, personal/non-commercial — a portfolio qualifies); the route handler must return within Hobby's **60s function timeout**, which the token cap already guarantees. One honest caveat to state if asked: free-tier inputs/outputs may be used for model improvement — a non-issue here, since the widget only ever sees a public résumé and public project docs. The provider is swappable behind the route handler (`const.md` interface discipline); Gemini is the locked default.

**Placement.** A small botanical launcher (leaf/seed icon) fixed bottom-right, present site-wide; opens a panel/sheet (right sheet ≥1024px, bottom sheet below). Reachable from every page.

**Grounding (locked decision, interview point).** Resume + both project READMEs/case-study text are **stuffed directly into the system prompt** — **no vector DB / RAG.** The corpus is small enough to fit in context, so a retrieval layer would be complexity with no near-term value (mirrors `const.md`: don't force abstraction that doesn't earn its keep). "Why no vector store" is itself a defensible answer.

**Function-calling (the live proof).** One tool — `link_to_section(project, section)` — returns a deep link the UI renders as a clickable chip that scrolls the visitor to that case-study section. This is what demonstrates function-calling working live, in the same 60 seconds someone decides whether to keep reading.

**Guardrails (the Cogent story, miniaturized — server-enforced).** All model calls go through a Next.js route handler / serverless function; **the API key is never client-side.** Enforce a **per-session/hourly message rate limit** and a **per-response token cap.** On trip → a friendly `RateLimitCard` ("I've hit my limit for now — the case studies below have the full detail"). Scope is legible up front, allow-list style: the widget states what it answers ("Ask about Atlas, Cogent-AI, or my background"); out-of-scope questions get a graceful redirect, **never a hallucinated answer.** The rate limit does double duty (interview point): it caps cost *and* protects the shared free-tier daily quota, so one visitor — or a bot hammering the endpoint — can't exhaust it and take the widget offline for everyone else. Same second-order-effects instinct as Cogent's cost cap, applied to a shared free resource instead of a dollar figure.

**States.** idle · thinking · answered (+ link chips) · out-of-scope (redirect card) · rate-limited (`RateLimitCard`) · backend error ("Couldn't reach the assistant — retry").

**A11y.** Launcher is a real labeled `<button>`; input is labeled; the response log is `aria-live="polite"`; the panel traps focus, Esc closes and returns focus to the launcher; link chips are buttons with descriptive labels.

---

## 11. Per-page specs / wireframes

### 11.1 Landing (`/`)
**Desktop:** Nav (wordmark · links · quiet sun/moon theme toggle) → **hero**: kicker **"Frontend / Platform Engineer"**, headline positioning on **"Module Federation · AI-Integrated Systems · AWS"** (specific, not "frontend developer" — specificity is the named differentiator), subtitle, and a **work-rights callout** ("Australia — MATES (subclass 403), full work rights, no sponsorship required"), filled `--accent` CTA "View projects", stem illustration beside the text (grows in once on load) → curved stem divider → 2-col project card grid (Atlas, Cogent-AI: category tag · JetBrains-Mono tech chips · one-liner · "Case study →") → curved divider → minimal footer ("Let's build something thoughtful" + email / LinkedIn / GitHub / résumé).
**Hero moment (nice-to-have):** the hero tulip stems lean toward cursor position — deliberately the *one* Landing flourish, not several.
**Mobile:** nav → hamburger (theme toggle stays visible — it's core); hero stacks full-width, CTA full-width, stem shrinks below the text; cards stack single-column. Hero uses `flex-wrap` so it reflows naturally — test where it actually wraps, don't assume the 640px line.

### 11.2 Projects (`/projects`) — interview-critical, specified to match
These are the strongest assets, so the *content structure* is pinned here (not just layout) and aligned to `portfolio-plan.md`. Both case studies share one section spine, in this order:

1. **Problem / context** — what it is and who the pattern is for (Atlas: the seam platform-infra teams use so one team's bug doesn't block every release; Cogent: per-team LLM spend visibility, the Helicone/Langfuse category).
2. **Architecture** — the diagram, plus the runtime/data-flow story in a few sentences.
3. **Key decisions (linked ADRs)** — 3–5 decisions, each a one-line claim linking to its ADR. This section carries the depth; it's what "hold up under conversation" is measured against.
4. **Tradeoffs & what I'd change** — including the deliberate cuts (kind/Helm/ArgoCD → ADRs; Cognito → dev stub; single ingestion path) framed as *prioritized, not unfinished*.
5. **Results / status** — live URL, demo GIF, and the résumé-bullet summary.

**Front-and-center angle per project (locked):** Atlas leads on cross-framework federation + role-gated remote loading; Cogent leads on "why two databases" and "why the cost-capped AI feature." **The prose is not written in this spec** — it's drawn from the existing ADR library, READMEs, and `const.md`/`portfolio-plan.md`; this section fixes the *scaffold* so the writing task on build day is "fill these five sections from those sources," not "invent a structure."

**Desktop:** Nav (Projects active, stem underline) → tab switcher (Atlas / Cogent-AI) → single-column case study following the spine above. A small in-page section nav (Problem · Architecture · Decisions · Tradeoffs · Results) is nice-to-have if it doesn't add motion. Deliberately restrained: no botanical motion, high-lerp near-native scroll — this is the reading page. Link chips from the AI widget (§10) deep-link into these sections, so the section anchors must be stable IDs.
**Mobile:** same spine, tabs and type compressed, spacing tightened; the optional section nav collapses to a simple top-of-page jump list or is dropped.

### 11.3 Journey (`/journey`)
**Desktop:** Nav (Journey active) → page title → **List mode (default, the accessible path):** vertical timeline (stem line, bud markers in `--accent`) — B.Tech at Amrita → Samsung Electro-Mechanics (highlight: team placed first at the company Tech Forum; nominated Quarter's Best Performer) → building the PADO Model Store → what's next (`--highlight` node) → curved divider → the **tulip field (§9)** with the in-scene sun/moon doubling as the theme control.
**Mobile:** timeline compresses; tulip field full-width; the field renders at reduced instance count / lower shadow fidelity but keeps the day/night transition and sun interaction. (Explore mode, if ever built, is desktop-only and off by default here.)

### 11.4 Playground (`/playground`) — the workshop behind the garden
Framing (locked): these are the concepts and tools *behind this site*, not generic games — each is self-justifying, and none needs Three.js (plain Canvas 2D / SVG / Framer Motion).
**Desktop:** Nav (Playground active) → title + one-line intro → 2-col grid of toy cards, each with a hover lift/tilt (the one page cards visibly move). **Build the locked pair first:**
- **Procedural plant grower (L-system)** — click to plant, watch a recursive stem/tulip draw itself. The garden metaphor made literal in code; ~recursion on a canvas. *Anchor toy.*
- **Contrast + palette lab** — the re-anchored light/dark palette, toggleable, with live WCAG contrast ratios and AA/AAA pass-fail. Makes the accessibility + deliberate-palette discipline interactive.

*Build if genuinely ahead (designed-not-built otherwise)* — **both built 2026-08-03:**
- **Motion / easing lab** — compare native ease vs. spring vs. the "growth" easing on a moving marker, bezier drawn alongside. (Cleaner than a Lenis-vs-native scroll demo.) **Built as specified**, with the spring replaced by an overshoot bezier that is plotted as *rejected*: §4 is "growth, never a bounce", so the argument the toy makes is that no curve in tokens.css has a control point above y = 1. Reads `--ease-*` and `--duration-*` live off `:root`, so it can't drift from tokens.css.
- **Token-bucket rate limiter** — requests arrive, tokens drain, throttling kicks in; reinforces the guardrail through-line. Keep it a *mechanism* visualizer, **not** a spend dashboard — the moment it looks like a lesser Cogent it works against you. **Built, but not as a token bucket.** This line predates §10: what `lib/chat/rate-limit.ts` actually ships is a **sliding-window log**, and a toy demonstrating a mechanism this site doesn't run breaks §11.4's own framing ("the concepts and tools *behind this site*"). It runs the shipped log, a fixed window and a token bucket on one arrival stream instead — so the substitution becomes the content rather than a silent departure, and the payoff ("a fixed window admits 2× its limit across a boundary") is the reason the shipped code is a log. No spend, no cost, no money on screen: request admission only.

**Explicitly excluded** (each trips its own rule): a decorative particle/cursor-trail toy (§16 lists decorative particles as an anti-pattern); a "Module Federation visualizer" and a "cost simulator" (weaker clones of Atlas/Cogent that point the interviewer at the toy when the real thing is one click away).
**Mobile:** single column; hover motion is desktop-only decoration — any hover-dependent toy needs a touch equivalent or a clear "desktop-only" marker, never silently broken.

### 11.5 Dark mode (prototype on Journey)
Journey shows both the re-anchored palette and the tulip field's night state together: bg → deep forest, text → warm off-white, brand/soft greens lift, timeline bud markers shift to the lifted+re-saturated `--accent`, and the field switches to its *night palette* (moonlight, dark sky gradient, fireflies) rather than merely dimming the day version.

---

## 12. Theme toggle behaviour (locked — resolves §17.1)

One shared theme store. Two controls write to it: the quiet nav sun/moon (every page) and the featured in-scene sun/moon (Journey). Both are keyboard-operable buttons.

**The rule: tween iff the tulip scene is mounted and in view; otherwise snap.**
- Toggle fired while the Journey tulip field is live and visible (from *either* control) → play the 1–2s day↔night scene tween, then settle.
- Toggle fired anywhere else (other pages; Journey with the field scrolled out of view or before it mounts) → set state instantly, no tween.
- **On arrival at Journey,** the field initializes directly to the current theme's final state, **resting — never mid-transition** (initialize, don't replay).

This removes the "nav toggle snaps a visible scene and looks broken" failure. The in-scene sun/moon is the *featured* control on Journey; the nav toggle remains the always-available global one.

---

## 13. Performance budget

- Lighthouse **≥ 90** on Landing and Projects (the pages recruiters hit first).
- Journey/Playground may run lower given heavier content but must avoid layout jank and hold **~60 FPS** on a mid-range laptop during interaction.
- **Three.js and all canvas-toy code stay out of the Landing/Projects bundles entirely** — lazy routes (`next/dynamic`) enforce this structurally (§3).
- **Framer Motion vs. the Landing score:** prefer CSS / Web Animations for the simple Landing reveals; reserve Framer Motion for interactions that genuinely need orchestration, and keep it off the Landing critical path if it threatens ≥90.
- Never block scrolling while Three assets load; the theme transition stays responsive even if the scene is still initializing.

---

## 14. Accessibility

- **List mode IS the accessible path (resolves §17.3).** All Journey milestone content lives in the DOM in List mode — fully keyboard- and screen-reader-operable, and the default. The tulip field's WebGL canvas is therefore **not a required information channel**: give it a concise `aria-label` (or `aria-hidden` with the content already exposed in List mode), the same way Atlas exposes an `sr-only` summary beside its canvas charts. No information is trapped in the canvas.
- `prefers-reduced-motion` honored **everywhere** — verify the tulip field transition and each Playground toy degrade, not just page scroll (§8).
- Visible focus rings (`--focus`) on every interactive element — nav links, both theme toggles (incl. the in-scene sun/moon `<button>`), project cards, chat launcher + input, Playground controls. Never suppress the outline without replacing it.
- Keyboard operability for all of the above, including the sun/moon (real button, not a click-only handler) and the chat panel (focus trap, Esc, focus return).
- Contrast: verify ink-on-ivory and text-on-accent (both themes) at **WCAG AA** minimum — and the contrast/palette lab (§11.4) is itself the tool that proves it.
- Skip-to-content link (useful given Journey's heavier scene). Alt text / labels for anything conveying information visually.

---

## 15. Responsive philosophy

Breakpoints: mobile `<640px` · tablet `640–1024px` · desktop `1024px+`. Side-by-side layouts (cards, nav links) stack below tablet; nav collapses to a light top bar + hamburger (not a heavy off-canvas drawer). Tulip field: reduced instance count + lower shadow/lighting fidelity on mobile, day/night + sun interaction retained. Spacing scale is rem-based and consistent across breakpoints, with tighter section padding on mobile.

---

## 16. Anti-patterns (check before adding anything in build)

Glassmorphism · scroll-jacking · autoplay hero video · long typing/reveal animations · excessive page transitions · decorative particle backgrounds · **infinite scrolling** · hidden/buried navigation.

**Infinite-scroll reconciliation (resolves §17.4):** because Explore mode is deferred, no endless/recycling mechanic ships in MVP — this list is clean as written. *If* Explore mode is later built, document in its ADR why it is not the anti-pattern: it's an **opt-in, self-contained horizontal** area with **finite** milestones that **visibly resolves** (fades to horizon), entered deliberately via a toggle — distinct from unbounded, vertical, content-hijacking infinite scroll, and distinct from scroll-jacking (it never remaps the page's vertical scroll).

---

## 17. Resolved decisions (closing the loop — nothing below should require invention)

1. **Dual theme-toggle interaction** → §12. Tween iff the scene is mounted and visible; snap otherwise; initialize resting on arrival.
2. **What Lenis syncs to** → §8. Nothing in 3D; Explore is deferred, the field is interaction/ambient-driven, the Lenis↔Three sync is dropped. Lenis is vertical-only.
3. **3D accessibility** → §14. List mode is the accessible path and default; the canvas carries no required information.
4. **Infinite-scroll vs. the anti-pattern list** → §16. No infinite mechanic in MVP; reconciliation documented for if/when Explore is built.
5. **Chat widget** → restored, Interview-critical, built Day 3 (§10), last thing ever cut.
6. **Landing positioning** → restored: specific "Frontend / Platform Engineer" headline + work-rights callout (§11.1), not the generic "frontend developer" label.
7. **Section numbering** → contiguous (no gaps).
8. **Chat widget cost** → §10. Gemini free tier + Vercel Hobby = $0, no card, no subscription; billing kept off on an isolated project; provider swappable behind the route handler.
9. **Case-study depth** → §11.2. Content spine pinned to match `portfolio-plan.md`; prose sourced from existing ADRs/READMEs rather than authored in this spec.

---

## 18. Locked / Explicitly deferred

**Locked (no redesign):** garden metaphor felt everywhere, literal only in the tulip field · four-page sitemap, persistent nav, App-Router routing + `next/dynamic` splitting · Ledger-adjacent warm palette, light default, dark re-anchored (brand green *lifts* in dark) · Fraunces/Inter/JetBrains Mono via `next/font` · bordered `--brand` default button, single filled `--accent` hero CTA · one shell-level Lenis, vertical-only, no 3D sync · tulip field ambient + day/night with the in-scene sun/moon as a real focusable theme button · chat widget: **Gemini free tier** (billing off, dedicated project), prompt-stuffed grounding (no RAG), one `link_to_section` tool, server-enforced rate + token cap (also protecting the free quota), allow-listed scope, hosted on Vercel Hobby · case-study spine locked (Problem · Architecture · Decisions/ADRs · Tradeoffs · Results), copy sourced from ADRs/READMEs not written in this spec · Journey List mode default and accessible · build order = load-bearing → signature → joy, cut lines per §1–2.

**Designed-not-built (ADR, not failure):** Journey **Explore mode** (horizontal walk, chunk recycling, per-milestone cards) — content already served by List mode · ~~Playground **motion/easing lab** and **token-bucket limiter** beyond the locked pair~~ **— both built 2026-08-03; the limiter ships as a sliding-window log, see §11.4** · a "view as table"/richer AT surface for the tulip field beyond List mode.

> Ambiguity check: if a build question isn't answered by a "Locked" line, it belongs in "Designed-not-built" — nothing should require invention during the build.

---

## 19. Portfolio goals (the alignment check)

- A recruiter understands who you are in **under 30 seconds** (Landing: specific positioning + work-rights, above the fold).
- An engineer can evaluate Atlas or Cogent-AI in **under 5 minutes** (Projects: restrained, readable, ADR-linked).
- The **live chat widget** proves AI-literacy in the first 60 seconds rather than claiming it.
- The **tulip field** is remembered as the emotional signature — not the whole portfolio.
- The site demonstrates **engineering quality as much as visual polish** — and the load-bearing half ships first, so that's true even on a bad build day.
