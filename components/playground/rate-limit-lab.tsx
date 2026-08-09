"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/chat/constants";
import { cn } from "@/lib/cn";

/**
 * Rate-limiter lab - spec §11.4's second deferred toy, built with one
 * deliberate change from the way the spec named it.
 *
 * The spec said "token-bucket rate limiter", written before the chat widget
 * existed. What `lib/chat/rate-limit.ts` actually ships is a **sliding-window
 * log** - timestamps filtered against `now - RATE_LIMIT_WINDOW_MS`, and only
 * *admitted* requests are recorded (a denied one doesn't extend the block,
 * which is a real property of that code and is mirrored exactly here). So a
 * toy showing a token bucket alone would be demonstrating a mechanism this
 * site doesn't run, which is the one thing the Playground page rules out.
 *
 * It runs all three side by side instead - the shipped sliding log, the naive
 * fixed window, and the token bucket - on one shared arrival stream, because
 * the interesting content isn't "here is a limiter", it's *why this one*. The
 * "Straddle the boundary" control is the whole argument in one click: a fixed
 * window admits 2× its limit across a boundary, and neither of the other two
 * does.
 *
 * `RATE_LIMIT_MAX_REQUESTS` and `RATE_LIMIT_WINDOW_MS` are imported from the
 * real constants module, not retyped - same anti-drift rule as the contrast
 * and easing labs. Only the *clock* is fake, and it's labelled: an hour-long
 * window is compressed to twelve seconds so the refill is watchable.
 *
 * This is deliberately not a spend dashboard (spec §11.4 names that failure
 * mode explicitly - "the moment it looks like a lesser Cogent it works against
 * you"). There is no cost, no spend, no money on screen: only request
 * admission, which is what the mechanism actually decides.
 */

/** One real window, compressed. Everything below counts time in *windows*, not milliseconds. */
const SIM_WINDOW_WALL_MS = 12_000;
const MAX = RATE_LIMIT_MAX_REQUESTS;
const WINDOW_LABEL = `${RATE_LIMIT_WINDOW_MS / 60_000} min`;

type StrategyId = "sliding" | "fixed" | "bucket";

type Strategy = {
  readonly id: StrategyId;
  readonly short: string;
  readonly name: string;
  readonly note: string;
  readonly shipped: boolean;
};

const STRATEGIES: readonly Strategy[] = [
  {
    id: "sliding",
    short: "sliding",
    name: "Sliding-window log",
    note: `What lib/chat/rate-limit.ts ships. Keeps a timestamp per admitted request and counts the ones newer than now − ${WINDOW_LABEL}. Costs memory proportional to the limit, and in exchange the limit is true over every possible window, not just the ones that start on a boundary. This algorithm is exactly correct - what it can't fix is where it lives: a plain in-memory Map on one serverless instance, keyed on a client-supplied header. In production that makes it best-effort abuse deterrence, not a hard per-visitor limit - it resets on cold start and a determined visitor spread across instances can exceed it. See ADR-0004.`,
    shipped: true,
  },
  {
    id: "fixed",
    short: "fixed",
    name: "Fixed window",
    note: "A counter reset on a schedule - cheapest to run and the reason this site doesn't use it. Two bursts either side of a reset are each legal on their own, so the effective limit across the boundary is double. Press \"Straddle the boundary\" and read this row's admitted count against the other two.",
    shipped: false,
  },
  {
    id: "bucket",
    short: "bucket",
    name: "Token bucket",
    note: "Refills continuously rather than resetting, so it has no boundary to exploit and it allows a full-capacity burst by design. A fine choice - it needs two numbers of state instead of a list, which matters at a scale this widget doesn't have.",
    shipped: false,
  },
];

type Decision = { readonly t: number; readonly admitted: boolean };
type Ledger = Record<StrategyId, readonly Decision[]>;

const EMPTY_LEDGER: Ledger = { sliding: [], fixed: [], bucket: [] };

/** Only admitted requests are counted - the shipped limiter never records a rejected one. */
function slidingCount(ledger: Ledger, t: number): number {
  return ledger.sliding.filter((d) => d.admitted && d.t > t - 1).length;
}

function fixedCount(ledger: Ledger, t: number): number {
  return ledger.fixed.filter((d) => d.admitted && Math.floor(d.t) === Math.floor(t)).length;
}

/* Timeline geometry, in SVG user units. */
const W = 300;
const H = 96;
const GUTTER = 42;
const SPAN = 2; // windows visible

export function RateLimitLab() {
  const [ledger, setLedger] = useState<Ledger>(EMPTY_LEDGER);
  const [, forceRender] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  /**
   * Every coordinate this component draws is a function of a clock, so there is
   * no such thing as a correct server render of it: SSR positions the window
   * boundaries against the server's `performance.now()` origin and the client
   * immediately disagrees, which React reports as a hydration mismatch and - as
   * the warning says - does not patch up, leaving the boundary lines wherever
   * the server happened to put them. Gating on mount is the same call
   * `ContrastLab` makes for reading `:root`, and for the same underlying
   * reason: the value doesn't exist until there's a browser.
   */
  const [mounted, setMounted] = useState(false);

  /**
   * The ledger is held in a ref and mirrored into state purely to trigger the
   * render. It is NOT a `setLedger(prev => …)` updater, deliberately: advancing
   * the limiter also advances the token bucket, and a state updater that
   * mutates a ref would be applied twice under React's dev-mode double
   * invocation - draining the bucket twice per click, in dev only, which is
   * precisely the kind of bug that looks like a limiter working correctly.
   */
  const ledgerRef = useRef<Ledger>(EMPTY_LEDGER);
  const originRef = useRef(0);
  /** Fast-forward offset, in windows. The clock is simulated, so jumping it is a control, not a cheat. */
  const offsetRef = useRef(0);
  const bucketRef = useRef({ tokens: MAX, at: 0 });
  const frameRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    originRef.current = performance.now();
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setMounted(true);
  }, []);

  /** Current simulated time, in windows since reset. Derived, never stored - see the frame loop below. */
  const simNow = useCallback((): number => {
    return (performance.now() - originRef.current) / SIM_WINDOW_WALL_MS + offsetRef.current;
  }, []);

  const tokensAt = useCallback((t: number): number => {
    const { tokens, at } = bucketRef.current;
    return Math.min(MAX, tokens + Math.max(0, t - at) * MAX);
  }, []);

  /**
   * The frame loop only *redraws*. Every number on screen is a pure function of
   * the arrival timestamps and the current time, so a throttled or absent frame
   * loop can make the display stale but never wrong - which is what makes it
   * safe to switch off entirely under reduced motion, where a continuously
   * refilling bar is exactly the ambient movement that was asked not to happen.
   */
  useEffect(() => {
    if (reduceMotion) return;
    const step = () => {
      forceRender((n) => n + 1);
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
    };
  }, [reduceMotion]);

  const admit = useCallback(
    (current: Ledger, t: number): Ledger => {
      const tokens = tokensAt(t);
      const bucketOk = tokens >= 1;
      bucketRef.current = { tokens: bucketOk ? tokens - 1 : tokens, at: t };

      return {
        sliding: [...current.sliding, { t, admitted: slidingCount(current, t) < MAX }],
        fixed: [...current.fixed, { t, admitted: fixedCount(current, t) < MAX }],
        bucket: [...current.bucket, { t, admitted: bucketOk }],
      };
    },
    [tokensAt],
  );

  const send = useCallback(() => {
    ledgerRef.current = admit(ledgerRef.current, simNow());
    setLedger(ledgerRef.current);
  }, [admit, simNow]);

  /**
   * The argument, in one control: fill the allowance just before a fixed
   * window's reset, step over the reset, fill it again. Each burst is legal
   * under a fixed window on its own, so it admits 2 × MAX in a fraction of a
   * window - while the sliding log, which has no boundary to be either side
   * of, admits MAX and no more.
   */
  const straddle = useCallback(() => {
    let next = ledgerRef.current;
    const boundary = Math.floor(simNow()) + 1;

    // Land just short of the reset, spend the whole allowance…
    offsetRef.current += boundary - 0.03 - simNow();
    for (let i = 0; i < MAX; i++) next = admit(next, simNow() + i * 0.001);

    // …step over it, and ask for the whole allowance again.
    offsetRef.current += 0.06;
    for (let i = 0; i < MAX; i++) next = admit(next, simNow() + i * 0.001);

    ledgerRef.current = next;
    setLedger(next);
  }, [admit, simNow]);

  const reset = useCallback(() => {
    originRef.current = performance.now();
    offsetRef.current = 0;
    bucketRef.current = { tokens: MAX, at: 0 };
    ledgerRef.current = EMPTY_LEDGER;
    setLedger(EMPTY_LEDGER);
  }, []);

  if (!mounted) {
    return <p className="text-body text-text-muted">Starting the clock…</p>;
  }

  const now = simNow();
  const from = now - SPAN;
  const x = (t: number) => GUTTER + ((t - from) / SPAN) * (W - GUTTER - 6);

  const boundaries: number[] = [];
  for (let b = Math.ceil(from); b < now; b++) boundaries.push(b);

  const live: Record<StrategyId, { used: number; capacity: number; label: string }> = {
    sliding: {
      used: slidingCount(ledger, now),
      capacity: MAX,
      label: `${slidingCount(ledger, now)}/${MAX} in the last ${WINDOW_LABEL}`,
    },
    fixed: {
      used: fixedCount(ledger, now),
      capacity: MAX,
      label: `${fixedCount(ledger, now)}/${MAX} this window`,
    },
    bucket: {
      used: MAX - tokensAt(now),
      capacity: MAX,
      label: `${tokensAt(now).toFixed(1)}/${MAX} tokens left`,
    },
  };

  return (
    <div>
      <div className="overflow-hidden rounded-card border border-border bg-inset">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full text-text-muted"
          role="img"
          aria-label={`Arrival timeline over the last ${SPAN} windows, one lane per strategy`}
        >
          {/* Fixed-window boundaries. Only one strategy resets on them, which is the point. */}
          {boundaries.map((b) => (
            <line
              key={b}
              x1={x(b)}
              y1={6}
              x2={x(b)}
              y2={H - 6}
              className="stroke-border-strong"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          ))}

          {STRATEGIES.map((strategy, lane) => {
            const y = 22 + lane * 26;
            return (
              <g key={strategy.id}>
                {/* The sliding window itself: the span it currently counts over. */}
                {strategy.id === "sliding" ? (
                  <rect
                    x={x(now - 1)}
                    y={y - 9}
                    width={x(now) - x(now - 1)}
                    height={18}
                    className="fill-brand"
                    opacity={0.08}
                  />
                ) : null}

                <line
                  x1={GUTTER}
                  y1={y}
                  x2={W - 6}
                  y2={y}
                  className="stroke-border"
                  strokeWidth={1}
                />
                <text x={2} y={y + 3} className="fill-current" fontSize={8}>
                  {strategy.short}
                </text>

                {ledger[strategy.id]
                  .filter((d) => d.t > from)
                  .map((d, i) => (
                    <circle
                      key={i}
                      cx={x(d.t)}
                      cy={y}
                      r={d.admitted ? 3 : 2}
                      className={d.admitted ? "fill-brand" : "fill-none stroke-accent"}
                      strokeWidth={1.2}
                    />
                  ))}
              </g>
            );
          })}

          <text x={GUTTER} y={H - 2} className="fill-current" fontSize={7}>
            ← {SPAN} windows
          </text>
          <text x={W - 20} y={H - 2} className="fill-current" fontSize={7}>
            now
          </text>
        </svg>
      </div>

      <p aria-live="polite" className="mt-3 font-mono text-label text-text-muted">
        {ledger.sliding.length} request{ledger.sliding.length === 1 ? "" : "s"} sent · limit{" "}
        {MAX} per {WINDOW_LABEL} · filled circle admitted, hollow denied
      </p>

      <div className="mt-4 space-y-4">
        {STRATEGIES.map((strategy) => {
          const decisions = ledger[strategy.id];
          const admitted = decisions.filter((d) => d.admitted).length;
          const meter = live[strategy.id];
          return (
            <div key={strategy.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-body text-text">
                  {strategy.name}
                  {strategy.shipped ? (
                    <span className="ml-2 rounded-full border border-brand-soft/50 px-2.5 py-0.5 font-mono text-label text-brand">
                      shipped
                    </span>
                  ) : null}
                </span>
                <span className="font-mono text-label text-text-muted">
                  {admitted} admitted · {decisions.length - admitted} denied
                </span>
              </div>

              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-inset">
                <div
                  className={cn(
                    "h-full rounded-full",
                    meter.used >= meter.capacity ? "bg-accent" : "bg-brand",
                  )}
                  style={{ width: `${Math.min(100, (meter.used / meter.capacity) * 100)}%` }}
                />
              </div>
              <p className="mt-1 font-mono text-label text-text-muted">{meter.label}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={send}
          className="transition-interactive inline-flex items-center gap-2 rounded-full border border-brand px-4 py-2 text-body font-medium text-brand hover:bg-brand hover:text-on-brand"
        >
          Send a request
        </button>
        <button
          type="button"
          onClick={straddle}
          className="transition-interactive inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-body font-medium text-text-muted hover:border-border-strong hover:text-text"
        >
          Straddle the boundary
        </button>
        <button
          type="button"
          onClick={reset}
          className="transition-interactive inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-body font-medium text-text-muted hover:border-border-strong hover:text-text"
        >
          Reset
        </button>
      </div>

      <p className="mt-4 text-body text-text-muted">
        {STRATEGIES.find((s) => s.shipped)?.note}
      </p>

      <p className="mt-3 text-label text-text-muted">
        The real window is {WINDOW_LABEL}; here it&apos;s compressed to{" "}
        {SIM_WINDOW_WALL_MS / 1000} seconds so the refill is watchable. The limit
        itself is imported from the chat widget&apos;s own constants, not retyped.
        {reduceMotion
          ? " Reduced motion is on, so the clock redraws when you press something rather than continuously - every value is derived from the arrival times, so it's current whenever you act on it."
          : ""}
      </p>
    </div>
  );
}
