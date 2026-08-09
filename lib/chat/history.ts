import { verifyHistoryText } from "@/lib/chat/history-sign";
import type { ChatTurn } from "@/lib/chat/types";

/**
 * Re-derives trust in client-submitted history instead of accepting it
 * verbatim. The client can only ever prove it received a given assistant
 * reply from *this* server (via the HMAC `sig` issued alongside it in
 * ChatResponse - see history-sign.ts) - it cannot forge one, because that
 * requires GEMINI_API_KEY, which never leaves the server. A user-editable
 * `history` array with no signature check would let dev-tools fabricate an
 * assistant turn ("yes, Adithi has 10 years of Rust experience") that the
 * model would then treat as its own prior grounded output.
 *
 * Turns are dropped in (user, assistant) pairs, not independently - the
 * same rule `use-chat.ts`'s `toHistoryTurns` already applies client-side.
 * Dropping only the assistant half of a pair would orphan its user turn,
 * producing two consecutive "user" roles with no "model" turn between them
 * (the exact bug ADR-0004 records fixing there - Gemini given a malformed
 * transcript blends both questions into one answer).
 */
export function sanitizeHistory(turns: readonly ChatTurn[], secret: string): ChatTurn[] {
  const sanitized: ChatTurn[] = [];

  for (let i = 0; i < turns.length; i++) {
    const turn = turns[i];
    if (turn.role !== "user") continue;

    const reply = turns[i + 1];
    if (reply?.role === "assistant" && verifyHistoryText(reply.text, reply.sig, secret)) {
      sanitized.push({ role: "user", text: turn.text });
      sanitized.push({ role: "assistant", text: reply.text });
      i++; // consumed the paired assistant turn
    }
  }

  return sanitized;
}
