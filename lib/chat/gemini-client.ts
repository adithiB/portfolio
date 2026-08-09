import { GEMINI_API_BASE, GEMINI_MODEL, MAX_OUTPUT_TOKENS, UPSTREAM_TIMEOUT_MS } from "@/lib/chat/constants";

/** Minimal typed slice of the generateContent request/response shapes actually used. */

export type GeminiPart =
  | { readonly text: string }
  | {
      readonly functionCall: {
        readonly name: string;
        readonly args: Record<string, string>;
        readonly id?: string;
      };
      readonly thoughtSignature?: string;
    }
  | {
      readonly functionResponse: {
        readonly name: string;
        readonly id?: string;
        readonly response: Record<string, unknown>;
      };
    };

export type GeminiContent = {
  readonly role: "user" | "model";
  readonly parts: readonly GeminiPart[];
};

type GenerateContentRequest = {
  readonly contents: readonly GeminiContent[];
  readonly systemInstruction: { readonly parts: readonly [{ readonly text: string }] };
  readonly tools?: readonly [
    { readonly functionDeclarations: readonly Record<string, unknown>[] },
  ];
  readonly toolConfig?: {
    readonly functionCallingConfig: { readonly mode: "AUTO" | "NONE" };
  };
  readonly generationConfig: { readonly maxOutputTokens: number };
};

export class GeminiUpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "GeminiUpstreamError";
  }
}

/**
 * One call to generateContent (spec §10, decision 2). Stateless REST, no
 * SDK - the whole request envelope is explicit here, which is what keeps
 * the provider swappable behind this one function.
 */
export async function callGemini(
  request: GenerateContentRequest,
  apiKey: string,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
): Promise<{ readonly parts: readonly GeminiPart[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(
      `${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      },
    );
  } catch (err) {
    throw new GeminiUpstreamError(
      err instanceof Error ? err.message : "Upstream request failed",
      0,
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new GeminiUpstreamError(`Gemini ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const json = (await res.json()) as {
    candidates?: readonly { content?: { parts?: readonly GeminiPart[] } }[];
  };

  const parts = json.candidates?.[0]?.content?.parts;
  if (!parts) {
    throw new GeminiUpstreamError("Gemini response had no candidate content", res.status);
  }

  return { parts };
}

export function buildRequest(
  contents: readonly GeminiContent[],
  systemInstructionText: string,
  toolDeclaration: Record<string, unknown>,
  toolsEnabled: boolean,
): GenerateContentRequest {
  return {
    contents,
    systemInstruction: { parts: [{ text: systemInstructionText }] },
    tools: [{ functionDeclarations: [toolDeclaration] }],
    toolConfig: {
      functionCallingConfig: { mode: toolsEnabled ? "AUTO" : "NONE" },
    },
    generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
  };
}
