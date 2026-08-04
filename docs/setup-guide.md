# Setup Guide

## Prerequisites

- **Node.js 22.x** (pinned in `package.json`'s `engines` field — matches the
  Vercel deployment's runtime, so "works locally" and "works deployed" mean
  the same Node version).
- npm (repo ships a `package-lock.json`; don't switch package managers).
- A Google account able to create a Google Cloud project, if you want the
  chat widget working locally — everything else runs without it.

## Install

```bash
git clone https://github.com/adithiB/portfolio.git
cd portfolio
npm install
```

## Environment variables

Copy the template and fill in real values:

```bash
cp .env.example .env.local
```

`.env.local` is gitignored — never commit real secrets. There is currently
one variable:

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Only for the chat widget | Server-side Gemini API key for the "Ask about my work" route handler (`app/api/chat/route.ts`). Never sent to the client — read inside the handler body at request time, not at module scope (see [ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md)). |

**Getting a key:** create a dedicated Google Cloud project with **billing
turned off**. Enabling billing on a Gemini project deletes that project's
free tier entirely, so a dedicated no-billing project is deliberate, not
optional caution. Generate an API key for that project in
[Google AI Studio](https://aistudio.google.com/) and paste it into
`.env.local`.

**Without a key:** the rest of the site works normally. The chat route
handler checks for the key at request time and returns a graceful
`"Couldn't reach the assistant"` response (HTTP 200, not a crash) if it's
missing — see `app/api/chat/route.ts`. Fine for working on anything other
than the chat widget itself.

## Run

```bash
npm run dev
```

Starts the dev server on `:3000` with Turbopack.

> **Don't run `npm run build` while `npm run dev` is running.** Both write to
> `.next`, and on Windows the production build deletes the dev server's
> manifests out from under it — the dev server then 500s with
> `ENOENT … _buildManifest.js.tmp`. Recovery is `rm -rf .next` and restart.
> Nothing is wrong with the code when this happens — see the
> [README](../README.md#commands).

## Other commands

| Script | Purpose |
|---|---|
| `npm run build` | production build |
| `npm run start` | run the production build locally |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

Run `typecheck` and `lint` before committing — neither is currently wired
into a git hook, so they're a manual step.

## Verifying the setup

1. `npm run dev`, open `http://localhost:3000`.
2. Landing, `/projects`, `/journey`, and `/playground` should all render.
3. If you configured `GEMINI_API_KEY`, open the chat launcher (bottom-right)
   and ask something in scope ("What's Atlas?") — you should get a grounded
   answer with deep-link chips back to the case studies.
4. Toggle the theme control in the header — the whole site should restyle
   with no flash or layout shift.

## Troubleshooting

- **Chat widget always says "Couldn't reach the assistant."** Confirm
  `.env.local` exists (not just `.env.example`), the key has no surrounding
  quotes/whitespace, and you restarted `npm run dev` after adding it — env
  vars are read at server start, not hot-reloaded.
- **Dev server 500s with an `ENOENT` on `_buildManifest.js.tmp`.** You ran
  `build` while `dev` was running. `rm -rf .next` and restart `npm run dev`.
- **Fonts look wrong / missing.** The three faces (Fraunces, Inter, JetBrains
  Mono) are self-hosted via `next/font` (`lib/fonts.ts`) — no network fetch,
  no FOUT. If they're missing, it's a build issue, not a CDN issue; check
  `npm run build` output for font-loading errors.
