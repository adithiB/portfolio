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
 * Third layer, also measured: the first attempt at owning the scroll used
 * `lenis.scrollTo(target, { offset, immediate: true })`, mirroring the tab
 * switcher's own approach — and it *also* silently no-op'd, confirmed by
 * sampling `window.scrollY` every 50ms across a full second after the
 * click (it never moved off 0). Plain native `target.scrollIntoView()`,
 * called at the exact same moment in the exact same state, worked
 * immediately. Likely cause: Lenis caches its scroll bounds and hasn't
 * recalculated them yet immediately after the newly-unhidden panel changes
 * document height, so an `immediate: true` jump gets clamped against a
 * stale limit. `scrollIntoView` has no such cache — it scrolls against
 * current layout, unconditionally. The corrective `scrollBy` after it
 * reproduces the tab switcher's header-offset behavior without needing
 * Lenis involved in this one programmatic jump at all.
 *
 * Cross-page navigation (a chip clicked from any other route) is
 * untouched — that always remounts the case-study page fresh, and its own
 * mount-time syncToHash() call already handles it.
 */
export function ChipRow({ chips }: { chips: readonly LinkChip[] }) {
  const pathname = usePathname();

  if (chips.length === 0) return null;

  function handleClick(event: React.MouseEvent, href: string) {
    const [targetPath, hash] = href.split("#");
    if (targetPath !== pathname) return; // cross-page: let Link navigate normally

    event.preventDefault();
    window.location.hash = hash;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = document.getElementById(hash);
        if (!target) return;
        target.scrollIntoView({ block: "start" });
        window.scrollBy(0, -HEADER_OFFSET);
      });
    });
  }

  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.href}>
          <Link
            href={chip.href}
            onClick={(event) => handleClick(event, chip.href)}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-soft/50 bg-surface px-3 py-1.5 text-label font-medium text-brand transition-colors hover:border-brand hover:text-brand-ink"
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
        "flex items-start gap-2.5 rounded-lg border-l-4 bg-surface px-4 py-3",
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
    <Card icon={<Compass className="size-4" />} borderClassName="border-brand-soft">
      {text}
    </Card>
  );
}

/** spec §10's RateLimitCard. */
export function RateLimitCard({ text }: { text: string }) {
  return (
    <Card icon={<CircleAlert className="size-4" />} borderClassName="border-highlight">
      {text}
    </Card>
  );
}

export function ErrorCard({ text }: { text: string }) {
  return (
    <Card icon={<CircleAlert className="size-4" />} borderClassName="border-border-strong">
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
            className="size-1.5 animate-pulse rounded-full bg-text-faint"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      <span className="text-label text-text-muted">Thinking…</span>
    </div>
  );
}
