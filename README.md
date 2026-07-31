# Portfolio

Personal portfolio site — Next.js 15 (App Router), TypeScript, Tailwind v4.

Built on a garden metaphor: felt everywhere through motion and line-work, drawn
literally in exactly one place (the tulip field on Journey). The full design
spec is [`docs/portfolio-ui-implementation-spec.md`](docs/portfolio-ui-implementation-spec.md);
it is the source of truth and takes precedence over the other planning docs.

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

## Architecture

```
app/
  layout.tsx        root layout — theme store, Lenis, the one landmark set
  tokens.css        design tokens, both themes (spec §5)
  globals.css       Tailwind <- token bridge, base layer, type scale
  page.tsx          Landing
  projects/         case studies
  journey/          timeline + tulip field
  playground/       technical toys
  api/chat/         chat widget route handler (server-only, spec §10)
components/
  layout/           header, nav, skip link, footer, page shell
  theme/            theme provider + nav toggle
  motion/           Lenis wrapper
  projects/         case-study spine, tab switcher
  chat/             "ask about my work" widget — launcher, panel, cards
lib/
  fonts.ts          the three self-hosted faces
  site.ts           nav config, route matching, case-study section-ID contract
  cn.ts             classname joiner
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

Heavy dependencies (R3F/Drei on Journey, canvas toys on Playground) load via
`next/dynamic` on their own route and must never reach the Landing or Projects
bundles — this is a structural guarantee of the §13 performance budget, not a
convention.

### Decisions

- [ADR 0001](docs/adr/0001-css-variable-tokens-with-tailwind-theme-inline.md) — tokens as CSS variables, `@theme inline`, and the measured contrast table
- [ADR 0002](docs/adr/0002-theme-store-next-themes.md) — one theme store, light default, snap before tween
- [ADR 0003](docs/adr/0003-lenis-at-shell-root.md) — one Lenis instance, vertical only, unmounted under reduced motion
- [ADR 0004](docs/adr/0004-chat-widget-guardrails-and-history-pairing.md) — chat widget guardrails: layered rate limiting, bounded tool loop, paired history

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

Day 1 (Foundation) complete. Landing is a scaffold; Projects, Journey and
Playground are stubs. See spec §2 for the build sequence.
