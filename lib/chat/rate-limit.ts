import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/chat/constants";

/**
 * Best-effort, per-instance rate limit - spec §10, decision 1.
 *
 * NOT the hard guarantee. This map lives in one warm serverless instance's
 * memory: it resets on cold start and is never shared across concurrent
 * instances, so a determined visitor spread across enough cold starts (or
 * just unlucky routing) can exceed it. That's an accepted, named gap - the
 * actual hard guarantees are the per-response token cap (deterministic,
 * stateless) and Gemini's own daily quota (authoritative, distributed,
 * fails closed with a real 429). This layer exists only to blunt casual
 * hammering before it reaches Google, which is what the free daily quota
 * actually needs protecting from - one visitor exhausting it for everyone.
 *
 * At scale, the correct fix is an edge-layer limiter (Vercel WAF) or a
 * durable atomic counter (Redis INCR+EXPIRE) - not a bigger version of this
 * map. Adding a paid store now to partially harden an availability risk
 * that's already bounded by billing-off wasn't worth the new dependency,
 * secret, and fail-open/fail-closed decision it would force.
 */
const requestLog = new Map<string, number[]>();

export function isRateLimited(key: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  const timestamps = (requestLog.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(key, timestamps);
    return true;
  }

  timestamps.push(now);
  requestLog.set(key, timestamps);
  return false;
}

/** Best-effort visitor key. Vercel sets this; falls back for local dev. */
export function getClientKey(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}
