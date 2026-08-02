"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

/**
 * Contrast + palette lab — spec §11.4 / §14: proves, live, the accessibility
 * + deliberate-palette discipline that runs through the whole site. This
 * toggle IS the site's real shared theme store (`next-themes`, spec §12) —
 * not a local preview copy — so what it reads is genuinely what's on screen,
 * and the token values come from `getComputedStyle` on `:root`, not a
 * duplicated hex table, so this can never drift from `tokens.css`.
 */

type TokenPair = {
  readonly label: string;
  readonly fg: string;
  readonly bg: string;
  /** WCAG criterion this pair is actually judged against. "text" = 1.4.3
   * (4.5:1 AA / 7:1 AAA). "graphical" = 1.4.11 non-text contrast (3:1) —
   * used for --highlight, which the site places only as decoration, never
   * as text. */
  readonly criterion: "text" | "graphical";
};

const PAIRS: readonly TokenPair[] = [
  { label: "Body text", fg: "--text", bg: "--bg", criterion: "text" },
  { label: "Muted text", fg: "--text-muted", bg: "--bg", criterion: "text" },
  { label: "Faint text", fg: "--text-faint", bg: "--bg", criterion: "text" },
  { label: "Card text", fg: "--text", bg: "--surface", criterion: "text" },
  { label: "Filled button", fg: "--on-accent", bg: "--accent", criterion: "text" },
  { label: "Brand link", fg: "--brand", bg: "--bg", criterion: "text" },
  { label: "Accent text", fg: "--accent", bg: "--bg", criterion: "text" },
  { label: "Highlight (decorative)", fg: "--highlight", bg: "--bg", criterion: "graphical" },
];

function parseColor(raw: string): [number, number, number] | null {
  const value = raw.trim();
  const hexMatch = /^#([0-9a-f]{6})$/i.exec(value);
  if (hexMatch) {
    const int = parseInt(hexMatch[1], 16);
    return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
  }
  const rgbMatch = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(value);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

/** WCAG relative luminance (2.1 §1.4.3 appendix formula). */
function relativeLuminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

type ComputedPair = TokenPair & {
  ratio: number;
  fgHex: string;
  bgHex: string;
  aaPass: boolean;
  aaaPass: boolean;
};

function readPairs(): ComputedPair[] {
  const rootStyle = getComputedStyle(document.documentElement);

  return PAIRS.map((pair) => {
    const fgRaw = rootStyle.getPropertyValue(pair.fg).trim();
    const bgRaw = rootStyle.getPropertyValue(pair.bg).trim();
    const fgRgb = parseColor(fgRaw) ?? [0, 0, 0];
    const bgRgb = parseColor(bgRaw) ?? [255, 255, 255];
    const ratio = contrastRatio(fgRgb, bgRgb);

    const aaThreshold = pair.criterion === "text" ? 4.5 : 3;
    const aaaThreshold = pair.criterion === "text" ? 7 : 4.5;

    return {
      ...pair,
      ratio,
      fgHex: fgRaw,
      bgHex: bgRaw,
      aaPass: ratio >= aaThreshold,
      aaaPass: ratio >= aaaThreshold,
    };
  });
}

function Badge({ pass, label }: { pass: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-label",
        pass
          ? "border-brand-soft/50 text-brand"
          : "border-accent-ink/40 text-accent-ink",
      )}
    >
      {pass ? "Pass" : "Fail"} {label}
    </span>
  );
}

export function ContrastLab() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [pairs, setPairs] = useState<ComputedPair[]>([]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    setPairs(readPairs());

    // Not keyed on `resolvedTheme`: that context value can update in a
    // different commit than the DOM `data-theme` write next-themes performs
    // internally, and React doesn't guarantee this effect runs after that
    // one — a real race, caught by toggling and seeing the table hold last
    // theme's numbers under the new theme's own caption. A MutationObserver
    // reacts to the DOM attribute itself, so it's correct regardless of
    // effect ordering and regardless of which control (this lab's own
    // buttons, or the nav's ThemeToggle) changed it.
    const observer = new MutationObserver(() => setPairs(readPairs()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, [mounted]);

  if (!mounted) {
    return <p className="text-body text-text-muted">Reading live palette…</p>;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <div>
      <div role="group" aria-label="Theme" className="inline-flex rounded-full border border-border p-1">
        {(["light", "dark"] as const).map((mode) => {
          const active = resolvedTheme === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => setTheme(mode)}
              className={cn(
                "rounded-full px-3 py-1.5 text-label capitalize transition-colors",
                active ? "bg-brand text-on-accent" : "text-text-muted hover:text-text",
              )}
            >
              {mode}
            </button>
          );
        })}
      </div>
      {/* text-muted, not text-faint: --text-faint/--bg measures 3.73:1 in
          dark mode, below WCAG AA's 4.5:1 for text — a live finding from
          this exact table (see PAIRS above), fixed here the same way
          site-footer.tsx fixed its own light-mode instance of this. */}
      <p className="mt-2 text-label text-text-muted">
        This flips the site&apos;s actual theme — the ratios below are computed
        live from the same {isDark ? "dark" : "light"} tokens rendering the
        rest of the page right now, not a copied swatch set.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left text-body">
          <caption className="sr-only">
            Contrast ratios for this site&apos;s {isDark ? "dark" : "light"} theme token pairs
          </caption>
          <thead>
            <tr className="border-b border-border text-label text-text-muted">
              <th scope="col" className="py-2 pr-3 font-normal">
                Pair
              </th>
              <th scope="col" className="py-2 pr-3 font-normal">
                Sample
              </th>
              <th scope="col" className="py-2 pr-3 font-normal">
                Ratio
              </th>
              <th scope="col" className="py-2 font-normal">
                Result
              </th>
            </tr>
          </thead>
          <tbody>
            {pairs.map((pair) => (
              <tr key={pair.label} className="border-b border-border/60 last:border-0">
                <td className="py-2 pr-3">
                  <div className="text-text">{pair.label}</div>
                  <div className="font-mono text-label text-text-muted">
                    {pair.fg} / {pair.bg}
                  </div>
                </td>
                <td className="py-2 pr-3">
                  {/* A two-tone swatch, not sample text: an "Aa" rendered in
                      the pair's real colours would (correctly) trip
                      Lighthouse's color-contrast audit for the very pairs
                      this table reports as failing — that's the point being
                      demonstrated, not a bug, but it's cleaner to show the
                      failing pair as a colour chip than to ship an actual
                      illegible glyph. Decorative either way; the ratio and
                      Pass/Fail badge are the real information. */}
                  <span
                    aria-hidden="true"
                    className="inline-block size-6 rounded border border-border"
                    style={{
                      background: `linear-gradient(135deg, ${pair.bgHex} 50%, ${pair.fgHex} 50%)`,
                    }}
                  />
                </td>
                <td className="py-2 pr-3 font-mono text-text">{pair.ratio.toFixed(2)}:1</td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge pass={pair.aaPass} label={pair.criterion === "text" ? "AA" : "3:1"} />
                    {pair.criterion === "text" && <Badge pass={pair.aaaPass} label="AAA" />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
