# API Documentation

The site has one API route: the chat widget's backend. Everything else is
static content rendered by the App Router - there's no separate REST/GraphQL
surface to document. Design rationale (why a bounded tool loop, why
prompt-stuffed grounding, why layered rate limiting) lives in
[ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md); this
document is the request/response contract.

## `POST /api/chat`

Source: [`app/api/chat/route.ts`](../app/api/chat/route.ts). Node.js runtime
(not Edge - needs `fetch`/`AbortController` and a request-time
`process.env` read).

### Request

```ts
{
  message: string;        // required, non-empty, trimmed
  history: {               // optional, defaults to []
    role: "user" | "assistant";
    text: string;
    sig?: string;          // assistant turns only - see below
  }[];
}
```

- `message` is truncated server-side to `MAX_MESSAGE_CHARS` (800).
- `history` is truncated server-side to the last `MAX_HISTORY_TURNS` (8)
  entries - the client sends its full local history, but the server never
  trusts an unbounded array as input to an upstream LLM call.
- Malformed JSON → `400` with `{ kind: "error", text: "Malformed request." }`.
- Missing/empty `message`, or a `history` entry with the wrong shape → `400`
  with a matching `{ kind: "error", ... }` body.
- **History provenance.** An assistant turn's `text` is not trusted on its
  own - the server re-verifies its `sig` (an HMAC issued alongside the
  original reply, keyed on `GEMINI_API_KEY`) before treating it as real prior
  model output (`lib/chat/history.ts`). A turn with a missing or invalid
  `sig` - e.g. a value hand-edited in devtools - is dropped along with its
  paired user turn, never forwarded to the model. See
  [ADR-0004](adr/0004-chat-widget-guardrails-and-history-pairing.md)'s
  Decision 7 for the threat model.

### Response

Always `200` for a well-formed request - errors from here down are
represented in the body's `kind`, not the HTTP status, so the client never
has to branch on both a status code and a payload shape:

```ts
type ChatResponse =
  | { kind: "answered"; text: string; chips: LinkChip[]; sig: string }
  | { kind: "out-of-scope"; text: string; sig: string }
  | { kind: "rate-limited"; text: string }
  | { kind: "error"; text: string };

type LinkChip = {
  project: "atlas" | "cogent";
  section: "problem" | "architecture" | "decisions" | "tradeoffs" | "results";
  label: string;
  href: string;   // e.g. "/projects#atlas-architecture"
};
```

| `kind` | When | UI treatment |
|---|---|---|
| `answered` | Model produced a grounded answer, optionally with 0+ deep-link chips (`components/chat/chat-cards.tsx`'s `ChipRow`) | Message bubble + chip row |
| `out-of-scope` | Question fell outside the allow-listed scope (résumé/Atlas/Cogent-AI); the model's own sentinel-prefixed reply is stripped and reframed | Redirect card, not styled as an error |
| `rate-limited` | Either the local per-instance limiter or Gemini's own upstream 429 fired | Rate-limit card, points at the case studies as a fallback |
| `error` | `GEMINI_API_KEY` missing, malformed request, or an unexpected upstream failure | Error card |

### Behavior notes

- **Rate limiting** is layered, not singular: a best-effort in-memory
  sliding-window log (`lib/chat/rate-limit.ts`, 8 requests/hour per client
  IP, resets on cold start) sits in front of Gemini's own authoritative daily
  free-tier quota. Both surface as `kind: "rate-limited"` to the client -
  the UI doesn't distinguish which layer caught it, since the guarantee that
  matters to a visitor ("the assistant is temporarily unavailable") is the
  same either way.
- **Tool calling.** The model has exactly one function available,
  `link_to_section(project, section)` (`lib/chat/tools.ts`), which resolves
  to a deep link into a case-study section - never arbitrary text, since
  both `project` and `section` are closed enums, so a hallucinated slug is
  structurally impossible to *emit*, not just something caught after the
  fact. The loop is bounded to `MAX_TOOL_ROUNDS` (2) rounds; the final round
  disables tools outright (`toolConfig.mode = "NONE"`), which forces the
  model to return text rather than relying on it to stop calling functions
  on its own.
- **Output bound.** Every response is capped at `MAX_OUTPUT_TOKENS` (320) -
  the one deterministic, stateless guarantee in the whole guardrail stack,
  independent of rate limiting.
- **Wall-clock budget.** The whole request (all upstream calls combined) is
  capped at `REQUEST_BUDGET_MS` (55s), kept under Vercel Hobby's 60s function
  ceiling with margin for serialization/cold start. Each individual upstream
  call is capped at `min(UPSTREAM_TIMEOUT_MS, remaining budget)`, so three
  sequential model calls can't collectively exceed the budget.
- **No auth.** The endpoint is public, matching the rest of the site - the
  rate limiter (not an API key or session) is what protects Gemini's free
  quota from abuse.

### Example

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is Atlas?", "history": []}'
```

```json
{
  "kind": "answered",
  "text": "Atlas is a polyglot micro-frontend platform...",
  "chips": [
    {
      "project": "atlas",
      "section": "architecture",
      "label": "Atlas - Architecture",
      "href": "/projects#atlas-architecture"
    }
  ],
  "sig": "3f9c1e...ab02"
}
```
