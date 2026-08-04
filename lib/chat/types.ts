import type { CaseStudySection, ProjectSlug } from "@/lib/site";

/**
 * One turn of visible conversation history, kept client-side and replayed
 * each request. `sig` (assistant turns only) is the HMAC the server issued
 * alongside its own reply (see lib/chat/history-sign.ts) — the server
 * re-verifies it on the next request rather than trusting a client-submitted
 * assistant turn verbatim (lib/chat/history.ts).
 */
export type ChatTurn = {
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly sig?: string;
};

export type ChatRequest = {
  readonly message: string;
  readonly history: readonly ChatTurn[];
};

/** A deep-link chip pointing at one case-study section — spec §10. */
export type LinkChip = {
  readonly project: ProjectSlug;
  readonly section: CaseStudySection["slug"];
  readonly label: string;
  readonly href: string;
};

/**
 * The one envelope shape every UI state (§10) renders from. `kind` is what the
 * widget switches on — never inferred from string-matching response text.
 *
 * `sig` on "answered"/"out-of-scope" is the HMAC proving this text came from
 * the server's own model call — the two kinds `use-chat.ts`'s `toHistoryTurns`
 * ever replays into history. "rate-limited"/"error" don't need one; they're
 * local short-circuits, never replayed (see lib/chat/history.ts).
 */
export type ChatResponse =
  | {
      readonly kind: "answered";
      readonly text: string;
      readonly chips: readonly LinkChip[];
      readonly sig: string;
    }
  | { readonly kind: "out-of-scope"; readonly text: string; readonly sig: string }
  | { readonly kind: "rate-limited"; readonly text: string }
  | { readonly kind: "error"; readonly text: string };
