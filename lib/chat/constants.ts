/**
 * Free-tier Gemini alias (spec §10). Resolved by real request against the
 * project's key on 2026-07-31 — Google no longer publishes per-model
 * free-tier availability in docs, and the previously-documented pinned IDs
 * (gemini-2.5-flash, gemini-2.5-flash-lite) now 404 with "no longer
 * available to new users." The "-latest" aliases are what's actually live;
 * this one resolved to modelVersion "gemini-3.5-flash-lite" at test time.
 * If Google moves the alias again, this is the one line to change.
 */
export const GEMINI_MODEL = "gemini-flash-lite-latest";

export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Deterministic, server-side cost/quota guarantee (spec §10, decision 1) —
 * the hard control in the rate-limit stack. Keeps answers to a genuine chat
 * reply, not an essay, and bounds latency well inside Hobby's 60s.
 */
export const MAX_OUTPUT_TOKENS = 320;

/** Bounds the tool loop so a misbehaving model can't spin (decision 2). */
export const MAX_TOOL_ROUNDS = 2;

/** Extra functionCall parts within one round are dropped, not executed. */
export const MAX_TOOL_CALLS_PER_ROUND = 3;

/**
 * Ceiling for a single upstream call when the full wall-clock budget is
 * still available. Measured directly against the free tier: a cold TLS
 * handshake alone can run ~19s from this dev environment (confirmed by
 * timing a bare `fetch`, no Next.js involved), so this has real headroom
 * rather than the tightest number that fits on paper. The loop caps each
 * call to whatever's left of REQUEST_BUDGET_MS, whichever is smaller — see
 * lib/chat/loop.ts.
 */
export const UPSTREAM_TIMEOUT_MS = 30_000;

/**
 * Wall-clock budget for the whole request (all upstream calls combined),
 * kept under Hobby's 60s function ceiling with margin for response
 * serialization and cold start. The loop checks this before starting each
 * round and passes the *remaining* time as that round's abort timeout, so
 * three sequential calls can't collectively blow past Vercel's hard 60s
 * kill — capped locally with a graceful error instead.
 */
export const REQUEST_BUDGET_MS = 55_000;

/** Hard input bound — the token cap only guarantees output size. */
export const MAX_MESSAGE_CHARS = 800;
export const MAX_HISTORY_TURNS = 8;

/** Best-effort per-instance limiter (decision 1) — see lib/chat/rate-limit.ts. */
export const RATE_LIMIT_MAX_REQUESTS = 8;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
