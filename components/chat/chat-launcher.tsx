"use client";

import { useEffect, useState } from "react";
import { Sprout, X } from "lucide-react";

const LABEL_APPEAR_DELAY_MS = 2900;
const LABEL_DISAPPEAR_DELAY_MS = 7500;

/**
 * The botanical launcher - spec §10. Fixed bottom-right, site-wide. A real
 * labeled <button> (not a styled div) so it's keyboard-operable and
 * announced correctly; `aria-expanded`/`aria-controls` tie it to the panel
 * the same way SiteHeader's mobile-menu toggle does.
 *
 * First-contact hint: a small "Ask about my work →" label fades in next
 * to the button LABEL_APPEAR_DELAY_MS after mount (so it doesn't compete
 * with everything else loading in), then fades out on its own at
 * LABEL_DISAPPEAR_DELAY_MS - or immediately if the visitor interacts with
 * the launcher first. Plain component state, not persisted anywhere, so it
 * runs through this same sequence fresh on every page load.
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
  const [showLabel, setShowLabel] = useState(false);
  const [labelDismissed, setLabelDismissed] = useState(false);

  useEffect(() => {
    if (labelDismissed) return;
    const appearTimer = setTimeout(() => setShowLabel(true), LABEL_APPEAR_DELAY_MS);
    const disappearTimer = setTimeout(() => setShowLabel(false), LABEL_DISAPPEAR_DELAY_MS);
    return () => {
      clearTimeout(appearTimer);
      clearTimeout(disappearTimer);
    };
  }, [labelDismissed]);

  const dismissLabel = () => {
    if (labelDismissed) return;
    setLabelDismissed(true);
    setShowLabel(false);
  };

  return (
    <div className="fixed right-5 bottom-5 z-50 flex items-center gap-3 sm:right-8 sm:bottom-8">
      <span
        aria-hidden="true"
        className={`pointer-events-none whitespace-nowrap rounded-full bg-surface px-4 py-2 text-sm text-ink shadow-raised transition-all duration-500 ease-out ${
          showLabel && !isOpen ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0"
        }`}
      >
        Ask about my work →
      </span>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? "Close chat" : "Ask about my work"}
        onClick={() => {
          dismissLabel();
          onToggle();
        }}
        /**
         * `hover:scale-105` was removed rather than retuned. It was the only
         * scale-on-hover left on the site, and a control that inflates under
         * the cursor reads as a toy next to the rest of the interaction
         * language - everything else here responds with colour and elevation.
         * The shadow lift now carries the affordance instead.
         */
        className="transition-interactive inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-raised hover:bg-accent-ink hover:shadow-panel"
      >
        {isOpen ? (
          <X aria-hidden="true" className="size-6" />
        ) : (
          <Sprout aria-hidden="true" className="size-6" />
        )}
      </button>
    </div>
  );
}