import {
  MAX_TOOL_CALLS_PER_ROUND,
  MAX_TOOL_ROUNDS,
  REQUEST_BUDGET_MS,
  UPSTREAM_TIMEOUT_MS,
} from "@/lib/chat/constants";
import {
  buildRequest,
  callGemini,
  type GeminiContent,
  type GeminiPart,
} from "@/lib/chat/gemini-client";
import { OUT_OF_SCOPE_SENTINEL, SYSTEM_INSTRUCTION } from "@/lib/chat/system-prompt";
import { executeLinkToSection, LINK_TO_SECTION_DECLARATION } from "@/lib/chat/tools";
import type { ChatTurn, LinkChip } from "@/lib/chat/types";

function toGeminiContents(history: readonly ChatTurn[], message: string): GeminiContent[] {
  const contents: GeminiContent[] = history.map((turn) => ({
    role: turn.role === "user" ? "user" : "model",
    parts: [{ text: turn.text }],
  }));
  contents.push({ role: "user", parts: [{ text: message }] });
  return contents;
}

export type LoopResult =
  | { readonly kind: "answered"; readonly text: string; readonly chips: readonly LinkChip[] }
  | { readonly kind: "out-of-scope"; readonly text: string };

/**
 * Gemini's two-turn function-calling flow (spec §10, decision 2). Bounded
 * by MAX_TOOL_ROUNDS: once exhausted, the final call sets toolConfig mode
 * to NONE — tools become structurally unavailable, so the model *must*
 * return text. That's the loop guard: the terminating call is a
 * constraint, not a request the model could decline.
 */
export async function runChatLoop(
  history: readonly ChatTurn[],
  message: string,
  apiKey: string,
): Promise<LoopResult> {
  const contents = toGeminiContents(history, message);
  const chips: LinkChip[] = [];
  const deadline = Date.now() + REQUEST_BUDGET_MS;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      return {
        kind: "answered",
        text: "That's taking longer than expected — please try a shorter question.",
        chips,
      };
    }

    const toolsEnabled = round < MAX_TOOL_ROUNDS;
    const request = buildRequest(
      contents,
      SYSTEM_INSTRUCTION,
      LINK_TO_SECTION_DECLARATION,
      toolsEnabled,
    );
    const { parts } = await callGemini(
      request,
      apiKey,
      Math.min(UPSTREAM_TIMEOUT_MS, remainingMs),
    );

    const functionCallParts = parts.filter(
      (p): p is Extract<GeminiPart, { functionCall: unknown }> => "functionCall" in p,
    );

    if (functionCallParts.length === 0) {
      const text = parts
        .filter((p): p is Extract<GeminiPart, { text: string }> => "text" in p)
        .map((p) => p.text)
        .join("")
        .trim();

      if (text.startsWith(OUT_OF_SCOPE_SENTINEL)) {
        return {
          kind: "out-of-scope",
          text: text.slice(OUT_OF_SCOPE_SENTINEL.length).trim(),
        };
      }

      return { kind: "answered", text, chips };
    }

    // Model's turn (including any thoughtSignature) must be replayed verbatim
    // so the next call has the full context of what it decided to call.
    contents.push({ role: "model", parts });

    const roundCalls = functionCallParts.slice(0, MAX_TOOL_CALLS_PER_ROUND);
    const responseParts: GeminiPart[] = roundCalls.map((part) => {
      const result = executeLinkToSection({
        project: part.functionCall.args.project,
        section: part.functionCall.args.section,
      });

      if (result.ok) {
        chips.push({
          project: part.functionCall.args.project as LinkChip["project"],
          section: part.functionCall.args.section as LinkChip["section"],
          label: result.label,
          href: result.href,
        });
      }

      return {
        functionResponse: {
          name: part.functionCall.name,
          id: part.functionCall.id,
          response: result.ok ? { href: result.href, label: result.label } : { error: result.error },
        },
      };
    });

    contents.push({ role: "user", parts: responseParts });
  }

  // Unreachable in practice: the final round has toolsEnabled=false, which
  // forces text. Kept as a typed fallback rather than a non-null assertion.
  return { kind: "answered", text: "Sorry, I couldn't put together an answer just now.", chips };
}
