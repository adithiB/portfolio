# ADR 0001 - Theme tokens as CSS custom properties, bridged with `@theme inline`

- **Status:** Accepted
- **Date:** 2026-07-29
- **Tier:** Interview-critical (spec §5)

## Context

The palette has to switch between two themes that are *re-anchored*, not
inverted. `--brand` is Forest `#3F5137` in light but lifts to `#8FB07E` in dark,
because the dark background *is* forest - reusing the light green as interactive
chrome would make it vanish into the page. `--accent` likewise lifts and
re-saturates, and `--on-accent` flips from near-white to near-black.

So the theme switch is not "same colours, darker surface". Every semantic role
resolves to a different hue per theme.

## Decision

Define every colour as a CSS custom property on `:root` and
`:root[data-theme="dark"]`, then bridge them into Tailwind with **`@theme
inline`**:

```css
@theme inline {
  --color-bg: var(--bg);
  --color-brand: var(--brand);
}
```

Components use `bg-bg` / `text-brand` and never a hex value.

## Why `inline` specifically

This is the load-bearing detail. Plain `@theme` copies the *resolved value* into
the generated utility, so `bg-bg` would compile to `background-color: #F6F1E7`
and stay light forever. `@theme inline` emits the *reference*, so it compiles to
`background-color: var(--bg)` and re-resolves the moment `data-theme` changes.

One attribute flip restyles the site with **no JavaScript and no React
re-render** - the browser's own cascade does the work.

## Alternatives considered

**Tailwind's `dark:` variant on every utility** (`bg-white dark:bg-slate-900`).
Rejected: it doubles every colour decision at the call site, and it puts the
theme mapping in a thousand JSX strings instead of one file. It also scales
badly to a third state - and the tulip field's day/night is effectively that.

**Two stylesheets swapped at runtime.** Rejected: a flash on switch, double the
CSS payload, and no way to interpolate between them later.

**Styling via React context / CSS-in-JS.** Rejected: a theme change would
re-render the tree, and it puts colour on the JS critical path, which works
against the §13 Lighthouse ≥90 target on Landing.

## Consequences

- A missing colour must be added to `tokens.css`; there is no escape hatch, and
  that is the point.
- Tailwind's stock `dark:` variant compiles to `prefers-color-scheme`, which
  would silently disagree with our store. It is re-pointed at `data-theme` in
  `globals.css` (`@custom-variant dark`) so there is one source of truth.
- Utility names read a little awkwardly (`text-text-muted`). Accepted
  deliberately: a 1:1 mapping to the spec's token names means any utility traces
  back to §5 with no indirection.

## Verification

Measured in the browser, flipping `data-theme` and reading computed styles.
Everything §5 claims meets WCAG AA does:

| Pair | Light | Dark |
|---|---|---|
| `--text` on `--bg` | 13.75 | 13.40 |
| `--text` on `--surface` | 14.70 | 12.28 |
| `--text-muted` on `--bg` | 4.80 | 6.40 |
| `--brand` on `--bg` | 7.63 | 6.41 |
| `--on-accent` on `--accent` | 6.15 | 6.48 |

**Two tokens fail as text and are therefore constrained to non-text use:**

| Pair | Light | Dark |
|---|---|---|
| `--text-faint` on `--bg` | **2.83** | 3.73 |
| `--highlight` on `--bg` | **2.76** | 7.18 |

The spec never claimed AA for these, so this is a usage constraint rather than a
palette defect - but it is a real constraint and it binds future work:

- `--text-faint` must not carry body copy. Decorative rules, disabled states,
  and large display text only.
- `--highlight` (Brass) at 2.76 in light misses even the 3:1 floor for
  meaningful UI components. **This binds Day 4:** the Journey timeline's
  "what's next" node (§11.3) cannot rely on Brass alone to convey state - it
  needs a text label, a border, or a shape difference alongside the colour.

Deliberately not tuning the four brand hues to fix this; §5 locks them, and the
correct fix is a usage rule, not a redesign.
