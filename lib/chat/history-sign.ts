import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC-signs assistant reply text so a later request can tell the server's
 * own prior output apart from a client-fabricated turn (see history.ts).
 * Keyed on GEMINI_API_KEY rather than a new secret — it's already
 * server-only and never reaches the client bundle (ADR-0004 decision 6),
 * so this doesn't need a secret independent from that one.
 */
export function signHistoryText(text: string, secret: string): string {
  return createHmac("sha256", secret).update(text).digest("hex");
}

export function verifyHistoryText(text: string, sig: string | undefined, secret: string): boolean {
  if (!sig) return false;

  const expected = signHistoryText(text, secret);
  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(sig, "hex");
  if (expectedBuf.length !== actualBuf.length) return false;

  return timingSafeEqual(expectedBuf, actualBuf);
}
