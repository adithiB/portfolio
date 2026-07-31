"use client";

import { ArrowRight, CircleAlert, Compass } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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
 * First fix attempt — `router.push()` then a manual `dispatchEvent` — was
 * itself wrong: `router.push` doesn't update `window.location.hash`
 * synchronously, so the dispatched event fired before the hash actually
 * changed and the listener read the stale value (confirmed: the event
 * fired, the tab still didn't switch). Directly assigning
 * `window.location.hash` is a single synchronous native operation that
 * updates the hash and reliably fires a real `hashchange` on its own — no
 * router involvement needed for what's fundamentally not a route change.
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
