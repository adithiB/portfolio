# Deployment Guide

**Platform:** Vercel Hobby tier — locked in the spec (§18) alongside the rest
of the chat widget's design ("hosted on Vercel Hobby"), not a default that
happened to be picked. The chat route handler's timeouts
(`REQUEST_BUDGET_MS = 55_000` in `lib/chat/constants.ts`) are deliberately
kept under Hobby's **60-second function ceiling with margin**, so moving to a
different host or tier isn't just a config change — it changes a constraint
that constant was written around.

## One-time project setup

1. Push the repo to GitHub (already at `git@github.com:adithiB/portfolio.git`).
2. In the Vercel dashboard: **New Project → Import** the GitHub repo. Vercel
   auto-detects Next.js — no custom build command needed.
3. Set the **Node.js version to 22.x** in Project Settings → General, matching
   `package.json`'s `engines` field so local and deployed behavior agree.
4. Add the environment variable in Project Settings → Environment Variables:

   | Key | Value | Environments |
   |---|---|---|
   | `GEMINI_API_KEY` | the key from a dedicated, billing-off Google Cloud project (see [setup-guide.md](setup-guide.md)) | Production, Preview, Development (as needed) |

5. Deploy. Vercel runs `npm run build` (Turbopack) and serves the result.

## Ongoing deploys

Every push to `main` triggers a production deploy automatically (Vercel's
default GitHub integration). Every other branch/PR gets its own preview
deployment with its own URL — useful for reviewing a visual change before it
reaches `main`, since several ADRs in this repo (0005, 0006) recorded
decisions that only became clear once seen on a real deployed page rather
than localhost.

No manual deploy step, no CI pipeline beyond what Vercel runs itself. There
is no staging environment beyond preview deployments — this is a portfolio
site, not a multi-tenant product, so a separate staging tier wasn't judged
worth the overhead.

## What the build produces

- Server Components for Landing/Projects/Journey prerender at build time
  (static where content doesn't depend on request data).
- `app/api/chat/route.ts` deploys as a Node.js serverless function
  (`export const runtime = "nodejs"` — deliberately not Edge, since the
  handler needs `process.env` read at request time and a real
  `fetch`/`AbortController` timeout budget).
- Fonts are self-hosted via `next/font` and bundled into the build output —
  no external font CDN, no separate deploy step for them.

## Verifying a deploy

1. Confirm the four routes load: `/`, `/projects`, `/journey`, `/playground`.
2. Confirm the chat widget answers (proves `GEMINI_API_KEY` is set correctly
   in that environment) and that an out-of-scope question gets the graceful
   redirect rather than a raw error.
3. Toggle the theme control — should restyle instantly, no flash.
4. `docs/known-issues.md` records the Lighthouse figures this project holds
   itself to (Accessibility/Best Practices/SEO at 100, CLS at 0) — worth a
   spot-check after any change to Journey specifically, since that route
   carries the heaviest decorative layer.

## Rollback

Use Vercel's dashboard: **Deployments → (previous deployment) → Promote to
Production**. This is instant and doesn't require a git revert — useful if a
deploy is broken and you want the site back up before diagnosing the commit
that caused it.

## Secrets handling

`GEMINI_API_KEY` lives only in Vercel's environment variable store and local
`.env.local` (gitignored). It is never committed, never sent to the client,
and read only inside the route handler body at request time — see
[ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md) for why
that specific read pattern (not module scope) matters. If the key is ever
exposed (committed by accident, leaked in a log), rotate it in Google Cloud
Console and update the Vercel environment variable — the key carries no
billing risk itself (billing is off on that project) but does spend the
project's free daily quota if abused.
