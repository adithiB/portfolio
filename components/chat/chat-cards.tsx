"use client";

import { ArrowRight, CircleAlert, Compass } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { HEADER_OFFSET } from "@/components/projects/tab-switcher";
import { cn } from "@/lib/cn";
import type { LinkChip } from "@/lib/chat/types";

/**
 * Deep-link chips — spec §10's `link_to_section` made visible.
 *
 * Measured directly (not assumed): `next/link`'s client-side navigation for
 * a same-page hash-only href does NOT dispatch a native `hashchange` event
 * on Next.js 15.5.22 — confirmed by installing a real listener and clicking
 * a chip while already on /projects with a different tab active. The tab
 * switcher's hashchange listener (df81d92) is real and correct, but nothing
 * upstream of it was actually firing that event for this widget's exact
 * scenario; the click *looked* like it worked in one earlier test only
 * because the target happened to already be the active tab.
 *
 * Second layer, also measured: directly assigning `window.location.hash`
 * correctly fires `hashchange` and switches the tab (confirmed on the
 * deployed site) — but the *scroll* half of the tab switcher's own
 * hashchange handler did not reliably fire when the hash was set from
 * inside a real click event, even though the identical assignment run from
 * a bare script worked every time. So this chip owns its own scroll.
 *
 * Third layer, also measured: replacing `lenis.scrollTo` with plain
 * `target.scrollIntoView()` — reasoning Lenis's cached scroll bounds were
 * stale right after the panel's height changed — still didn't fix it when
 * triggered by a real click, even though the identical scrollIntoView call
 * worked when run manually. The tell: a manual reproduction always
 * consisted of *two separate script executions* (set the hash, then
 * separately run the scroll code), with real round-trip latency between
 * them. A real click fires both in the same synchronous tick. `hashchange`
 * is dispatched as a browser task, not synchronously — so two
 * requestAnimationFrame callbacks scheduled in the *same tick* as the hash
 * assignment can fire before that task (and the React re-render it
 * triggers) has actually run, meaning `document.getElementById(hash)`
 * still points at an element inside the still-hidden previous tab's panel.
 * scrollIntoView on a `display: none` ancestor does nothing — not an
 * error, just silently a no-op, which is exactly the symptom observed.
 *
 * Fix: don't guess a frame count, and don't wait on requestAnimationFrame
 * at all — a `setTimeout`-based poll (bounded, 16ms apart, ~500ms worst
 * case) checks whether the target actually has layout (`offsetParent !==
 * null`, the standard "not display:none" check) before scrolling. This is
 * correct regardless of how long React actually takes to process the hash
 * change, rather than hoping a fixed frame count is always enough — and
 * `setTimeout` rather than `requestAnimationFrame` is deliberate: rAF is
 * tied to the page's actual paint/compositing cycle, which is not
 * guaranteed to run on every schedule (backgrounded or non-visible tabs
 * throttle or suspend it) the way a timer isn't.
 *
 * Cross-page navigation (a chip clicked from any other route) is
 * untouched — that always remounts the case-study page fresh, and its own
 * mount-time syncToHash() call already handles it.
 */
const SCROLL_POLL_INTERVAL_MS = 16;
const MAX_SCROLL_WAIT_MS = 500;

export function ChipRow({ chips }: { chips: readonly LinkChip[] }) {
  const pathname = usePathname();

  if (chips.length === 0) return null;

  function handleClick(event: React.MouseEvent, href: string) {
    const [targetPath, hash] = href.split("#");
    if (targetPath !== pathname) return; // cross-page: let Link navigate normally

    event.preventDefault();
    window.location.hash = hash;

    let elapsedMs = 0;
    function waitForLayoutThenScroll() {
      const target = document.getElementById(hash);
      const isLaidOut = target instanceof HTMLElement && target.offsetParent !== null;

      if (!isLaidOut && elapsedMs < MAX_SCROLL_WAIT_MS) {
        elapsedMs += SCROLL_POLL_INTERVAL_MS;
        setTimeout(waitForLayoutThenScroll, SCROLL_POLL_INTERVAL_MS);
        return;
      }
      if (!target) return;

      target.scrollIntoView({ block: "start" });
      window.scrollBy(0, -HEADER_OFFSET);
    }
    setTimeout(waitForLayoutThenScroll, SCROLL_POLL_INTERVAL_MS);
  }

  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.href}>
          <Link
            href={chip.href}
            onClick={(event) => handleClick(event, chip.href)}
            className="transition-tint inline-flex items-center gap-1.5 rounded-full border border-brand-soft/50 bg-surface px-3 py-1.5 text-label font-medium text-brand hover:border-brand hover:text-brand-ink"
          >
            {chip.label}
            <ArrowRight aria-hidden="true" className="size-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Card({
  icon,
  children,
  borderClassName,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  borderClassName: string;
}) {
  return (
    <div
      className={cn(
        // Left border carries the semantic accent color (borderClassName);
        // the other three sides stay a neutral, higher-contrast
        // border-strong so the card reads as a card against bg, not just a
        // colored bar — kept as separate directional utilities (not a
        // shorthand `border-{color}`) so the two colors can't collide.
        "flex items-start gap-2.5 rounded-card border-y border-r border-l-4 border-border-strong bg-surface px-4 py-3",
        borderClassName,
      )}
    >
      <span aria-hidden="true" className="mt-0.5 shrink-0 text-text-muted">
        {icon}
      </span>
      <p className="text-body text-text-muted">{children}</p>
    </div>
  );
}

/** Distinct from an error — a graceful redirect, not a failure (spec §10). */
export function OutOfScopeCard({ text }: { text: string }) {
  return (
    <Card icon={<Compass className="size-4" />} borderClassName="border-l-brand-soft">
      {text}
    </Card>
  );
}

/** spec §10's RateLimitCard. */
export function RateLimitCard({ text }: { text: string }) {
  return (
    <Card icon={<CircleAlert className="size-4" />} borderClassName="border-l-highlight">
      {text}
    </Card>
  );
}

export function ErrorCard({ text }: { text: string }) {
  return (
    <Card icon={<CircleAlert className="size-4" />} borderClassName="border-l-border-strong">
      {text}
    </Card>
  );
}

/**
 * Thinking indicator. The dots are decorative (aria-hidden) and killed
 * outright by the site's global `prefers-reduced-motion` rule
 * (globals.css), not just slowed — but the *state* still needs to reach a
 * screen reader, so a real "Thinking…" string sits in the same aria-live
 * log the answer will land in, not just a visual pulse.
 */
export function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <span aria-hidden="true" className="flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-pulse rounded-full bg-text-muted"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      <span className="text-label text-text-muted">Thinking…</span>
    </div>
  );
}
