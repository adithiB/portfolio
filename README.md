# Portfolio

Personal portfolio site — Next.js 15 (App Router), TypeScript, Tailwind v4.

Built on a garden metaphor: felt everywhere through motion and line-work, drawn
literally in one place (Journey's scroll-coupled growing stem, and the tulip
field it grows toward). The full design spec is
[`docs/portfolio-ui-implementation-spec.md`](docs/portfolio-ui-implementation-spec.md);
it is the source of truth and takes precedence over the other planning docs,
except where an ADR records a later amendment — see
[ADR 0006](docs/adr/0006-journey-scroll-stem-not-tulip-field.md) for why both
of Journey's signature pieces are SVG/CSS, not the R3F scene spec §9
describes.

## Commands

```bash
npm run dev
```

| Script | Purpose |
|---|---|
| `npm run dev` | dev server on :3000 (Turbopack) |
| `npm run build` | production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

> **Don't run `build` while `dev` is running.** Both write to `.next`, and on
> Windows the production build deletes the dev server's manifests underneath it —
> the dev server then 500s with `ENOENT … _buildManifest.js.tmp`. Recovery is
> `rm -rf .next` and restart. Nothing is wrong with the code when this happens.

Full prerequisites, environment variables, and troubleshooting:
[`docs/setup-guide.md`](docs/setup-guide.md). Deployment (Vercel Hobby):
[`docs/deployment.md`](docs/deployment.md).

## Documentation

| Doc | Covers |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | System shape, rendering strategy, theming/scroll/chat data flow, why there's no database |
| [`docs/setup-guide.md`](docs/setup-guide.md) | Prerequisites, install, environment variables, running locally, troubleshooting |
| [`docs/deployment.md`](docs/deployment.md) | Vercel project setup, env vars, rollback, secrets handling |
| [`docs/api.md`](docs/api.md) | `POST /api/chat` request/response contract, rate limiting, tool-calling loop |
| [`docs/components.md`](docs/components.md) | What every component does and why, grouped by folder |
| [`docs/adr/`](docs/adr/) | Design decisions — see [Decisions](#decisions) below |
| [`docs/known-issues.md`](docs/known-issues.md) | Known limitations, open and closed |
| [`docs/roadmap.md`](docs/roadmap.md) | Designed-not-built features, open items, explicit non-goals |
| [`docs/portfolio-ui-implementation-spec.md`](docs/portfolio-ui-implementation-spec.md) | The design spec — source of truth for intent |
| [`docs/session-notes.md`](docs/session-notes.md) | Day-by-day build log |
| [`docs/project-context.md`](docs/project-context.md) | Full onboarding synthesis for an AI assistant new to this repo — goals, architecture, conventions, business logic, pitfalls, in one place |

## Architecture

```
app/
  layout.tsx        root layout — theme store, Lenis, the one landmark set
  tokens.css        design tokens, both themes (spec §5)
  globals.css       Tailwind <- token bridge, base layer, type scale
  page.tsx          Landing
  projects/         case studies
  journey/          timeline, the scroll-coupled stem overlay, the ambient ground-band scene
  playground/       technical toys
  api/chat/         chat widget route handler (server-only, spec §10)
components/
  layout/           header, nav, skip link, footer, page shell
  theme/            theme provider + nav toggle
  motion/           Lenis wrapper, scroll-reveal, per-route lerp override
  decor/            hero portrait, architecture diagram, rotating kicker, stem dividers/marks
  projects/         case-study spine, tab switcher
  journey/          timeline rail, reveal-on-scroll, the stem scene, the ground-band scene (tulip-field.tsx), shared error boundary
  playground/       the four toys — L-system grower, contrast/palette lab, easing/duration lab, rate-limit lab
  chat/             "ask about my work" widget — launcher, panel, cards
lib/
  fonts.ts          the three self-hosted faces
  site.ts           nav config, route matching, case-study section-ID contract
  cn.ts             classname joiner
  journey.ts        Journey milestone content (typed data, not markup)
  case-studies/     Atlas / Cogent-AI case-study content (typed)
  chat/             grounding corpus, Gemini client, tool loop, rate limit
docs/adr/           architecture decision records
```

### Theming

Colours are CSS custom properties on `:root` / `:root[data-theme="dark"]`,
bridged into Tailwind with `@theme inline` so utilities compile to
`var(--token)` rather than a frozen hex. One attribute flip on `<html>`
restyles the site with no JS and no React re-render.

**No component may hardcode a hex value.** If a colour is missing, add it to
`app/tokens.css`.

Note that `dark:` is re-pointed at `data-theme` (`@custom-variant` in
`globals.css`), *not* `prefers-color-scheme` — otherwise it would disagree with
the theme store.

### Route splitting

Any heavy dependency added to Journey or Playground must load via
`next/dynamic` on its own route and never reach the Landing or Projects
bundles — a structural guarantee of the §13 performance budget, not a
convention. Nothing heavy has been added to either yet: Journey's stem scene
and tulip field are both plain SVG/CSS (ADR-0006 and its amendment), so
ordinary per-route code splitting already isolates them without a dynamic
import. Playground's four toys — including the L-system grower, the repo's
first Canvas 2D — are likewise route-local, imported only from
`app/playground/page.tsx`, so they get the same per-route isolation with no
dynamic import either. `/journey`'s
route JS is 4.18 kB; Landing and Projects are unchanged at 565 B / 268 B.

### Decisions

- [ADR 0001](docs/adr/0001-css-variable-tokens-with-tailwind-theme-inline.md) — tokens as CSS variables, `@theme inline`, and the measured contrast table
- [ADR 0002](docs/adr/0002-theme-store-next-themes.md) — one theme store, light default, snap before tween
- [ADR 0003](docs/adr/0003-lenis-at-shell-root.md) — one Lenis instance, vertical only, unmounted under reduced motion
- [ADR 0004](docs/adr/0004-chat-widget-guardrails-and-history-pairing.md) — chat widget guardrails: layered, best-effort rate limiting, bounded tool loop, paired history, HMAC-verified history provenance
- [ADR 0005](docs/adr/0005-journey-list-mode-as-substrate.md) — Journey List mode is the accessible substrate, not a fallback
- [ADR 0006](docs/adr/0006-journey-scroll-stem-not-tulip-field.md) — Journey's Signature moment is a scroll-coupled SVG stem *and* an SVG/CSS tulip field (amended same day), not the spec's R3F scene

## Accessibility floor

Skip-to-content link, and one landmark set owned by the root layout —
`banner` / `main` / `contentinfo`, plus two distinctly labelled `navigation`
landmarks ("Primary", "Contact"). Pages render sections only; they must not
add their own landmarks. A global `:focus-visible` ring in `--focus` that
nothing overrides, and `prefers-reduced-motion` honoured by unmounting motion
rather than softening it.

Two tokens fail WCAG AA as text and are constrained to non-text use —
`--text-faint` and, in light theme, `--highlight`. See ADR 0001.

## Status

Foundation through Day 7 of the build are live and deployed: Landing, both
Projects case studies, the AI chat widget, Journey — List mode, the
scroll-coupled stem, and an ambient day/night ground band at the foot of
every viewport (a fixed gradient plus night-only fireflies — not the
tulip-covered field either the spec or this file's own architecture tree
below still describe; the flower glyphs and in-field sun/moon it briefly
had were both cut the same day they landed, see ADR-0006's second
amendment), all Signature tier (see ADR-0006 and its amendments for why
none of it is spec §9's R3F scene) — and Playground, now four toys: the
locked pair (the L-system plant grower and the contrast + palette lab)
plus both of spec §11.4's deferred toys — the easing + duration lab and
the rate-limiter lab. The limiter shows a **sliding-window log**, not the
token bucket the spec named: the spec was written before the chat widget
existed, and `lib/chat/rate-limit.ts` ships a log. It runs all three side
by side rather than swapping one for the other, so the substitution is the
toy's subject instead of a silent departure from the spec. See
`docs/session-notes.md` for the day-by-day account and
`docs/known-issues.md` for what's still open — including the field's own
still-deferred redesign into a soft, blurred silhouette band.
