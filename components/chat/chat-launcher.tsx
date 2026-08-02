"use client";

import { Sprout, X } from "lucide-react";

/**
 * The botanical launcher — spec §10. Fixed bottom-right, site-wide. A real
 * labeled <button> (not a styled div) so it's keyboard-operable and
 * announced correctly; `aria-expanded`/`aria-controls` tie it to the panel
 * the same way SiteHeader's mobile-menu toggle does.
 */
export function ChatLauncher({
  isOpen,
  onToggle,
  panelId,
}: {
  isOpen: boolean;
  onToggle: () => void;
  panelId: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={panelId}
      aria-label={isOpen ? "Close chat" : "Ask about my work"}
      onClick={onToggle}
      /**
       * `hover:scale-105` was removed rather than retuned. It was the only
       * scale-on-hover left on the site, and a control that inflates under
       * the cursor reads as a toy next to the rest of the interaction
       * language — everything else here responds with colour and elevation.
       * The shadow lift now carries the affordance instead.
       */
      className="transition-interactive fixed right-5 bottom-5 z-50 inline-flex size-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-raised hover:bg-accent-ink hover:shadow-panel sm:right-8 sm:bottom-8"
    >
      {isOpen ? (
        <X aria-hidden="true" className="size-6" />
      ) : (
        <Sprout aria-hidden="true" className="size-6" />
      )}
    </button>
  );
}
