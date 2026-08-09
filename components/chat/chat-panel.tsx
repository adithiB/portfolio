"use client";

import { ArrowUp, Sprout, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { ChipRow, ErrorCard, OutOfScopeCard, RateLimitCard, ThinkingIndicator } from "@/components/chat/chat-cards";
import { useFocusTrap } from "@/components/chat/use-focus-trap";
import { cn } from "@/lib/cn";
import type { ChatEntry } from "@/lib/chat/use-chat";

const SCOPE_LINE = "Ask about Atlas, Cogent-AI, or my background.";

function MessageBubble({ entry }: { entry: ChatEntry }) {
  if (entry.role === "user") {
    // w-fit is what makes max-w an actual ceiling instead of a fixed width:
    // a plain block div stretches to fill its flex/grid track regardless of
    // max-w, so a short message still rendered at 85% wide. w-fit shrinks it
    // to content first, then max-w-[85%] only kicks in - and wraps - once
    // real content exceeds that.
    return (
      <div className="ml-auto w-fit max-w-[85%] rounded-panel rounded-br-sm bg-inset px-4 py-2.5 text-body text-text">
        {entry.text}
      </div>
    );
  }

  const { response } = entry;
  switch (response.kind) {
    case "answered":
      return (
        <div className="mr-auto max-w-[90%]">
          <div className="rounded-panel rounded-bl-sm border border-border-strong bg-surface px-4 py-2.5 text-body text-text">
            {response.text}
          </div>
          <ChipRow chips={response.chips} />
        </div>
      );
    case "out-of-scope":
      return (
        <div className="mr-auto max-w-[90%]">
          <OutOfScopeCard text={response.text} />
        </div>
      );
    case "rate-limited":
      return (
        <div className="mr-auto max-w-[90%]">
          <RateLimitCard text={response.text} />
        </div>
      );
    case "error":
      return (
        <div className="mr-auto max-w-[90%]">
          <ErrorCard text={response.text} />
        </div>
      );
  }
}

export function ChatPanel({
  id,
  isOpen,
  onClose,
  entries,
  status,
  onSend,
}: {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  entries: readonly ChatEntry[];
  status: "idle" | "thinking";
  onSend: (message: string) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState("");
  const headingId = useId();
  const inputId = useId();

  useFocusTrap(panelRef, isOpen, onClose);

  // Keep the log scrolled to the latest turn as entries/status change.
  useEffect(() => {
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [entries, status]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!inputValue.trim() || status === "thinking") return;
    onSend(inputValue);
    setInputValue("");
  }

  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      inert={!isOpen}
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 flex h-[min(32rem,80vh)] flex-col rounded-t-panel border border-border-strong bg-bg shadow-panel",
        // top-20/right-4/bottom-4 (not top-16/right-0/bottom-0): the panel
        // used to dock flush against the header and the right/bottom
        // viewport edges, which read as camouflaged rather than as a card.
        // Floating it with a margin on all three open sides - and rounding
        // all four corners instead of just the left two - is what makes a
        // visible border on every side (not just border-l) actually read as
        // a floating card, not a flush panel with three edges dropped for
        // no reason.
        //
        // top-16 itself is still load-bearing, not merely aesthetic: SiteHeader
        // is h-16 and sticky, and this panel's z-50 beats its z-40 - starting
        // the panel at the very top of the viewport doesn't just look wrong,
        // it visually covers *and* click-blocks the whole header (theme
        // toggle included) for as long as the panel is open. Caught on the
        // deployed site: the theme toggle stopped responding to clicks with
        // the widget open, traced to elementFromPoint at the toggle's own
        // coordinates returning this panel's header instead of SiteHeader's
        // nav. top-20 keeps that same header clearance, plus the margin.
        "lg:inset-x-auto lg:top-20 lg:right-4 lg:bottom-4 lg:h-auto lg:w-[26rem] lg:rounded-panel",
        // Open/close motion: slide + fade, never `hidden` (which can't be
        // transitioned to/from). `inert` above takes over hidden's job of
        // removing the closed panel from focus/tab order and hit-testing,
        // so nothing needs a separate pointer-events toggle. Killed outright
        // by the site's global prefers-reduced-motion rule (globals.css),
        // not just slowed.
        "transition-[transform,opacity] duration-(--duration-slow) ease-standard",
        isOpen
          ? "translate-y-0 opacity-100 lg:translate-x-0"
          : "translate-y-full opacity-0 lg:translate-x-full lg:translate-y-0",
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-border-strong px-5 py-4">
        <div className="flex items-start gap-2.5">
          <Sprout aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
          <div>
            <h2 id={headingId} className="font-display text-lg font-semibold text-text">
              Ask about my work
            </h2>
            <p className="mt-1 text-label text-text-muted">{SCOPE_LINE}</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close chat"
          onClick={onClose}
          className="transition-tint shrink-0 rounded-full p-1.5 text-text-muted hover:bg-inset hover:text-text"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        data-lenis-prevent
        className="themed-scrollbar flex-1 space-y-3 overflow-y-auto px-5 py-4"
      >
        {entries.length === 0 && (
          <p className="text-body text-text-muted">
            Try: &ldquo;How does Atlas handle Module Federation across frameworks?&rdquo;
          </p>
        )}
        {entries.map((entry) => (
          <MessageBubble key={entry.id} entry={entry} />
        ))}
        {status === "thinking" && <ThinkingIndicator />}
      </div>

      <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-border-strong p-4">
        <label htmlFor={inputId} className="sr-only">
          Ask a question about Atlas, Cogent-AI, or Adithi&rsquo;s background
        </label>
        <textarea
          id={inputId}
          rows={1}
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSubmit(event);
            }
          }}
          placeholder="Ask a question…"
          className="transition-tint max-h-32 flex-1 resize-none rounded-control border border-border-strong bg-surface px-3 py-2 text-body text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || status === "thinking"}
          aria-label="Send message"
          className="transition-interactive inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent hover:bg-accent-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </button>
      </form>
    </div>
  );
}
