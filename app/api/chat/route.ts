import { NextResponse } from "next/server";

import {
  MAX_HISTORY_TURNS,
  MAX_MESSAGE_CHARS,
} from "@/lib/chat/constants";
import { GeminiUpstreamError } from "@/lib/chat/gemini-client";
import { sanitizeHistory } from "@/lib/chat/history";
import { signHistoryText } from "@/lib/chat/history-sign";
import { runChatLoop } from "@/lib/chat/loop";
import { getClientKey, isRateLimited } from "@/lib/chat/rate-limit";
import type { ChatRequest, ChatResponse, ChatTurn } from "@/lib/chat/types";

// process.env.GEMINI_API_KEY is read inside the handler body (never at
// module scope, never referenced from client code) so it stays a runtime
// server read — spec §10, decision 6. Node runtime, explicit: this route
// needs `fetch`/`AbortController` and process.env, not the Edge runtime.
export const runtime = "nodejs";

function unavailable(message = "Couldn't reach the assistant — please retry."): NextResponse {
  const body: ChatResponse = { kind: "error", text: message };
  return NextResponse.json(body, { status: 200 });
}

function isValidHistory(value: unknown): value is ChatTurn[] {
  return (
    Array.isArray(value) &&
    value.every(
      (t) =>
        typeof t === "object" &&
        t !== null &&
        (t.role === "user" || t.role === "assistant") &&
        typeof t.text === "string" &&
        (t.sig === undefined || typeof t.sig === "string"),
    )
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("[api/chat] GEMINI_API_KEY is not configured");
    return unavailable();
  }

  const clientKey = getClientKey(request.headers);
  if (isRateLimited(clientKey)) {
    const body: ChatResponse = {
      kind: "rate-limited",
      text: "I've hit my limit for now — the case studies below have the full detail.",
    };
    return NextResponse.json(body, { status: 200 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ kind: "error", text: "Malformed request." } satisfies ChatResponse, {
      status: 400,
    });
  }

  const candidate = payload as Partial<ChatRequest>;
  if (typeof candidate.message !== "string" || candidate.message.trim().length === 0) {
    return NextResponse.json({ kind: "error", text: "Message is required." } satisfies ChatResponse, {
      status: 400,
    });
  }
  if (!isValidHistory(candidate.history ?? [])) {
    return NextResponse.json({ kind: "error", text: "Malformed history." } satisfies ChatResponse, {
      status: 400,
    });
  }

  // Hard input bounds — the token cap only guarantees output size (decision 1).
  const message = candidate.message.slice(0, MAX_MESSAGE_CHARS);
  const rawHistory = (candidate.history ?? []).slice(-MAX_HISTORY_TURNS);

  // Client-submitted history is never trusted as authoritative assistant
  // output — only a turn carrying a valid server-issued HMAC survives (see
  // lib/chat/history.ts). Everything else is dropped along with its paired
  // user turn, closing the history-forging hole a devtools-edited payload
  // would otherwise open.
  const history = sanitizeHistory(rawHistory, apiKey);

  try {
    const result = await runChatLoop(history, message, apiKey);
    const body: ChatResponse =
      result.kind === "answered"
        ? {
            kind: "answered",
            text: result.text,
            chips: result.chips,
            sig: signHistoryText(result.text, apiKey),
          }
        : { kind: "out-of-scope", text: result.text, sig: signHistoryText(result.text, apiKey) };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    if (err instanceof GeminiUpstreamError) {
      // Upstream 429 (daily free quota exhausted) is the authoritative,
      // distributed rate-limit signal — surfaced through the same UI state
      // as the best-effort local limiter (decision 1).
      if (err.status === 429) {
        const body: ChatResponse = {
          kind: "rate-limited",
          text: "I've hit my limit for now — the case studies below have the full detail.",
        };
        return NextResponse.json(body, { status: 200 });
      }
      console.error("[api/chat] upstream error", err.status, err.message);
      return unavailable();
    }

    console.error("[api/chat] unexpected error", err);
    return unavailable();
  }
}
