import type { CaseStudySection, ProjectSlug } from "@/lib/site";

/** One turn of visible conversation history, kept client-side and replayed each request. */
export type ChatTurn = {
  readonly role: "user" | "assistant";
  readonly text: string;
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
 */
export type ChatResponse =
  | { readonly kind: "answered"; readonly text: string; readonly chips: readonly LinkChip[] }
  | { readonly kind: "out-of-scope"; readonly text: string }
  | { readonly kind: "rate-limited"; readonly text: string }
  | { readonly kind: "error"; readonly text: string };
