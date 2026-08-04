"use client";

import { useCallback, useRef, useState } from "react";

import { MAX_HISTORY_TURNS } from "@/lib/chat/constants";
import type { ChatResponse, ChatTurn } from "@/lib/chat/types";

export type ChatEntry =
  | { readonly id: string; readonly role: "user"; readonly text: string }
  | { readonly id: string; readonly role: "assistant"; readonly response: ChatResponse };

let nextId = 0;
function makeId(): string {
  nextId += 1;
  return `chat-entry-${nextId}`;
}

/**
 * Only "answered" and "out-of-scope" replies actually came from the model —
 * rate-limited/error cards are local short-circuits, so replaying them as a
 * synthetic model turn would hand Gemini a transcript line it never said.
 *
 * Pairs are dropped together, not filtered independently: if the assistant
 * side of a pair is excluded, its user turn must go with it. Filtering the
 * assistant turn alone leaves an orphaned user turn with no reply between
 * it and the next question — two consecutive "user" turns with no "model"
 * turn between them, which confuses the model into blending both questions
 * into one answer (caught by testing a failed request followed by a real
 * one in the browser, not by reasoning about the shape alone).
 */
function toHistoryTurns(entries: readonly ChatEntry[]): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.role !== "user") continue;

    const reply = entries[i + 1];
    if (
      reply?.role === "assistant" &&
      (reply.response.kind === "answered" || reply.response.kind === "out-of-scope")
    ) {
      turns.push({ role: "user", text: entry.text });
      turns.push({ role: "assistant", text: reply.response.text, sig: reply.response.sig });
    }
  }
  return turns;
}

export function useChat() {
  const [entries, setEntries] = useState<readonly ChatEntry[]>([]);
  const [status, setStatus] = useState<"idle" | "thinking">("idle");
  const historyRef = useRef<readonly ChatEntry[]>([]);
  historyRef.current = entries;

  const send = useCallback(async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || status === "thinking") return;

    const userEntry: ChatEntry = { id: makeId(), role: "user", text: trimmed };
    setEntries((prev) => [...prev, userEntry]);
    setStatus("thinking");

    const history = toHistoryTurns(historyRef.current).slice(-MAX_HISTORY_TURNS);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
      });
      const response = (await res.json()) as ChatResponse;
      setEntries((prev) => [...prev, { id: makeId(), role: "assistant", response }]);
    } catch {
      setEntries((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          response: { kind: "error", text: "Couldn't reach the assistant — please retry." },
        },
      ]);
    } finally {
      setStatus("idle");
    }
  }, [status]);

  return { entries, status, send };
}
