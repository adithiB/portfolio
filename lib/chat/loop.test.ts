import { beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_TOOL_CALLS_PER_ROUND, MAX_TOOL_ROUNDS, REQUEST_BUDGET_MS } from "@/lib/chat/constants";
import { OUT_OF_SCOPE_SENTINEL } from "@/lib/chat/system-prompt";
import type { ChatTurn } from "@/lib/chat/types";

vi.mock("@/lib/chat/gemini-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/chat/gemini-client")>();
  return { ...actual, callGemini: vi.fn() };
});

import { callGemini } from "@/lib/chat/gemini-client";
import { runChatLoop } from "@/lib/chat/loop";

const mockedCallGemini = vi.mocked(callGemini);

const textPart = (text: string) => ({ text });
const functionCallPart = (id: string, project = "atlas", section = "architecture") => ({
  functionCall: { name: "link_to_section", args: { project, section }, id },
});

const history: readonly ChatTurn[] = [];

describe("runChatLoop", () => {
  beforeEach(() => {
    mockedCallGemini.mockReset();
    vi.restoreAllMocks();
  });

  it("returns answered text on an immediate text reply, no tool calls", async () => {
    mockedCallGemini.mockResolvedValueOnce({ parts: [textPart("Hi there.")] });

    const result = await runChatLoop(history, "hello", "key");

    expect(result).toEqual({ kind: "answered", text: "Hi there.", chips: [] });
    expect(mockedCallGemini).toHaveBeenCalledTimes(1);
  });

  it("strips the out-of-scope sentinel and reports kind out-of-scope", async () => {
    mockedCallGemini.mockResolvedValueOnce({
      parts: [textPart(`${OUT_OF_SCOPE_SENTINEL} Ask about Atlas or Cogent-AI instead.`)],
    });

    const result = await runChatLoop(history, "what's the weather", "key");

    expect(result).toEqual({
      kind: "out-of-scope",
      text: "Ask about Atlas or Cogent-AI instead.",
    });
  });

  it("executes a tool call, records a chip, and continues to a final text round", async () => {
    mockedCallGemini
      .mockResolvedValueOnce({ parts: [functionCallPart("call-1")] })
      .mockResolvedValueOnce({ parts: [textPart("Here's the architecture.")] });

    const result = await runChatLoop(history, "tell me about atlas architecture", "key");

    expect(result.kind).toBe("answered");
    if (result.kind === "answered") {
      expect(result.text).toBe("Here's the architecture.");
      expect(result.chips).toEqual([
        {
          project: "atlas",
          section: "architecture",
          label: "Atlas - Architecture",
          href: "/projects#atlas-architecture",
        },
      ]);
    }
    expect(mockedCallGemini).toHaveBeenCalledTimes(2);
  });

  it("drops function calls beyond MAX_TOOL_CALLS_PER_ROUND within a single round", async () => {
    const extraCalls = Array.from({ length: MAX_TOOL_CALLS_PER_ROUND + 2 }, (_, i) =>
      functionCallPart(`call-${i}`, "atlas", "architecture"),
    );
    mockedCallGemini
      .mockResolvedValueOnce({ parts: extraCalls })
      .mockResolvedValueOnce({ parts: [textPart("done")] });

    const result = await runChatLoop(history, "spam tool calls", "key");

    expect(result.kind).toBe("answered");
    if (result.kind === "answered") {
      expect(result.chips).toHaveLength(MAX_TOOL_CALLS_PER_ROUND);
    }
  });

  it("loop guard: a model that keeps calling tools every round never hangs and terminates in bounded rounds", async () => {
    // Simulate a misbehaving/uncooperative model that returns a functionCall
    // on every round, including the final round where tools are structurally
    // disabled server-side (toolConfig mode NONE). The loop itself must still
    // terminate after MAX_TOOL_ROUNDS + 1 calls rather than spin forever.
    mockedCallGemini.mockImplementation(async () => ({ parts: [functionCallPart("call-x")] }));

    const result = await runChatLoop(history, "keep calling tools", "key");

    expect(mockedCallGemini).toHaveBeenCalledTimes(MAX_TOOL_ROUNDS + 1);
    expect(result.kind).toBe("answered");
    if (result.kind === "answered") {
      expect(result.text).toBe("Sorry, I couldn't put together an answer just now.");
    }
  });

  it("bails out with a timeout message once the wall-clock request budget is exhausted", async () => {
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    mockedCallGemini.mockImplementationOnce(async () => {
      now = REQUEST_BUDGET_MS + 1;
      return { parts: [functionCallPart("call-1")] };
    });

    const result = await runChatLoop(history, "slow round", "key");

    expect(result.kind).toBe("answered");
    if (result.kind === "answered") {
      expect(result.text).toBe("That's taking longer than expected - please try a shorter question.");
    }
    // Only the first round's upstream call happened; the deadline check
    // short-circuits before a second call is made.
    expect(mockedCallGemini).toHaveBeenCalledTimes(1);
  });

  it("passes an unknown project/section through to a validation error response, not a thrown exception", async () => {
    mockedCallGemini
      .mockResolvedValueOnce({
        parts: [functionCallPart("call-1", "not-a-real-project", "architecture")],
      })
      .mockResolvedValueOnce({ parts: [textPart("Sorry, I don't have that.")] });

    const result = await runChatLoop(history, "bogus project", "key");

    expect(result.kind).toBe("answered");
    if (result.kind === "answered") {
      // Invalid tool args never produce a chip.
      expect(result.chips).toEqual([]);
    }
  });
});
