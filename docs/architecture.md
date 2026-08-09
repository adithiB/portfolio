# Architecture

This is a single Next.js 15 (App Router) application - no separate backend,
no database. It's a statically-rendered marketing/portfolio site with one
dynamic surface (the chat widget's route handler). If you're looking for the
line-by-line "why" behind any UI decision, that lives in
[`docs/adr/`](adr/) and [`portfolio-ui-implementation-spec.md`](portfolio-ui-implementation-spec.md)
(the spec is the source of truth for design intent; ADRs record amendments
and departures from it). This document is the system-level view: what talks
to what, and why the boundaries sit where they do.

## System shape

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                      │
│  ┌───────────────┐   ┌────────────────┐   ┌────────────────┐ │
│  │ Landing /      │   │ Journey        │   │ Playground     │ │
│  │ Projects       │   │ (scroll-coupled│   │ (4 client-side │ │
│  │ (server-        │   │  SVG stem +    │   │  toys, no      │ │
│  │  rendered)     │   │  ground band)  │   │  network)      │ │
│  └───────────────┘   └────────────────┘   └────────────────┘ │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Chat widget (mounted once, in every route's shell)        │ │
│  └──────────────────────┬──────────────────────────────────┘ │
└─────────────────────────┼──────────────────────────────────────┘
                           │ POST /api/chat  (message + trimmed history)
                           ▼
              ┌─────────────────────────────┐
              │ Route handler (Node runtime) │
              │ - input bounds               │
              │ - per-instance rate limit    │
              │ - bounded tool-calling loop  │
              └───────────────┬───────────────┘
                               │ HTTPS
                               ▼
                    Gemini free tier (Google)
```

There is no application database. Everything the site "knows" - case-study
content, Journey milestones, the chat widget's grounding facts - is typed
TypeScript data checked into `lib/`, not rows fetched at request time. See
[Data model](#data-model-no-database) below for why that's a deliberate
choice, not an oversight.

## Rendering strategy

- **Server Components by default.** Landing, Projects, and Journey render
  their content server-side; only the pieces that need browser APIs (scroll
  position, `matchMedia`, `IntersectionObserver`, theme state) are marked
  `"use client"` - the leaf components (`journey-motion.tsx`,
  `theme-toggle.tsx`, the chat widget, the Playground toys), not the pages
  that contain them.
- **No client-side data fetching for content.** Case-study copy and Journey
  milestones are imported as modules (`lib/case-studies/*.ts`,
  `lib/journey.ts`) and rendered directly - there's no loading state for
  content because there's nothing to wait for.
- **Route-level code splitting, not manual dynamic imports.** Journey's stem
  scene and Playground's four toys (including a Canvas 2D L-system grower)
  are both plain SVG/CSS/Canvas with no heavy dependency, so ordinary Next.js
  per-route splitting already keeps them out of the Landing/Projects bundles
  - see the README's [Route splitting](../README.md#route-splitting) section
  for the measured bundle sizes. If a heavy dependency (a chart library, a
  WebGL scene) is ever added to one of those routes, it must load via
  `next/dynamic` on that route only; this is a structural rule (spec §13),
  not a suggestion.

## Theming

One shared store (`next-themes`, wrapped in `components/theme/theme-provider.tsx`),
writing a single `data-theme` attribute to `<html>`. Colors are CSS custom
properties (`app/tokens.css`) bridged into Tailwind via `@theme inline`, so
utility classes compile to `var(--token)` rather than a frozen hex - flipping
the attribute restyles the whole site with no React re-render. See
[ADR-0001](adr/0001-css-variable-tokens-with-tailwind-theme-inline.md) and
[ADR-0002](adr/0002-theme-store-next-themes.md).

## Scroll

One Lenis instance, mounted at the shell root (`components/motion/smooth-scroll.tsx`),
never per-route. Per-page "feel" (Landing's smooth lerp vs. Projects'
near-native scroll) is achieved by a route-scoped component
(`components/motion/route-lerp.tsx`) mutating the shared instance's
`options.lerp` on mount and restoring it on unmount - not by creating a
second instance. Unmounted entirely under `prefers-reduced-motion`. See
[ADR-0003](adr/0003-lenis-at-shell-root.md).

## The AI chat widget

The one dynamic, server-touching feature on the site. Full request/response
contract is in [`docs/api.md`](api.md); the guardrail design (why a bounded
tool loop, why a token cap, why rate limiting is layered) is in
[ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md). In short:

1. The browser holds conversation history client-side (`lib/chat/use-chat.ts`)
   and replays a trimmed window of it with each request - no server-side
   session state.
2. `app/api/chat/route.ts` (Node runtime, not Edge - it needs `fetch` +
   `AbortController` + a server-only env read) validates the payload, checks
   a best-effort per-instance rate limit, then hands off to
   `lib/chat/loop.ts`.
3. The loop calls Gemini with one function declaration
   (`link_to_section` - `lib/chat/tools.ts`), bounded to `MAX_TOOL_ROUNDS`
   rounds; the final round disables tools outright so the model is
   structurally forced to return text, which is what closes the loop rather
   than trusting the model to stop on its own.
4. Grounding is prompt-stuffed (`lib/chat/corpus.ts` + `lib/chat/profile.ts`),
   not RAG - the corpus is small enough (résumé facts + case-study summaries)
   that retrieval would add complexity without adding capability.
5. Three independent guardrails, not one: a deterministic per-response output
   token cap (`MAX_OUTPUT_TOKENS`), a best-effort in-memory sliding-window
   rate limiter (`lib/chat/rate-limit.ts` - resets on cold start, not a hard
   guarantee), and Gemini's own daily free-tier quota as the authoritative
   backstop (a 429 is caught and surfaced as the same "rate-limited" UI
   state). This layering is deliberate - see ADR-0004 for why a heavier
   store (Redis, an edge limiter) wasn't worth it at this scale.

## Data model (no database)

There is no database, and that's a considered choice, not something deferred
for time. Everything the site serves is one of:

- **Static content** - case-study copy, Journey milestones, nav config -
  authored as typed TypeScript objects in `lib/` (`lib/case-studies/*.ts`,
  `lib/journey.ts`, `lib/site.ts`). Type-checked at build time, versioned in
  git, and requires no runtime fetch, migration, or connection pool.
- **Ephemeral, in-memory state** - the chat widget's rate-limit map
  (`lib/chat/rate-limit.ts`). Scoped intentionally to one warm serverless
  instance; it is not meant to survive a cold start, and the comment at the
  top of that file explains why a durable store wasn't worth adding for a
  best-effort layer sitting in front of Gemini's own authoritative quota.
- **Client-side, unpersisted state** - chat history (lost on page reload by
  design; there is no account system to attach it to) and theme preference
  (persisted by `next-themes` to `localStorage`, not a server-side user
  record).

If a future feature needs real persistence (e.g., logging chat transcripts,
a contact-form submission store), that's a genuine architecture decision -
provider (Postgres, a managed KV store), schema, and migration story - and
should get its own ADR rather than being bolted on silently.

## Deployment topology

Single Vercel Hobby deployment, no separate infrastructure. See
[`docs/deployment.md`](deployment.md).
