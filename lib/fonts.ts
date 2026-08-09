import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";

/**
 * The three faces - spec §6.
 *
 * `next/font/google` downloads these at *build* time and serves them from our
 * own origin, so there is no runtime request to fonts.gstatic.com. It also
 * emits a size-adjusted local fallback (`size-adjust`, `ascent-override`, …)
 * matched to each face's metrics, which is what removes the layout shift the
 * spec's Landing perf budget (§13) cares about.
 *
 * Note: do NOT pass a `fallback` array here.
 *
 * Observed on next@15.5.22, in the browser: with `fallback` set, the emitted
 * variable was `"Inter", ui-sans-serif, system-ui, sans-serif` and *no*
 * size-adjust @font-face existed in the document at all. With it removed, the
 * variable is `"Inter", "Inter Fallback"` backed by an @font-face carrying
 * `size-adjust: 107.12%` (Fraunces 115.45%, JetBrains Mono 134.59%).
 *
 * That is the measurement, and it is what this decision rests on. The precise
 * mechanism - how `fallback` interacts with `adjustFontFallback` internally -
 * is a next/font implementation detail that can change between versions, so it
 * is deliberately not asserted here. If a future upgrade makes both coexist,
 * re-measure before adding `fallback` back.
 *
 * Generic last-resort families are appended after `var(--font-sans)` in
 * globals.css instead, where they sit behind the adjusted face rather than in
 * place of it.
 *
 * All three are variable fonts, so one file per family covers every weight we
 * need - including the 420 body weight the dark theme bumps to (§6).
 *
 * Each exposes a CSS variable rather than a class, because globals.css maps
 * them into Tailwind's `--font-*` namespace via `@theme inline`. That keeps
 * font choice a token, same as colour.
 */

/** Display - wordmark and page headlines only. Carries the "garden" personality. */
export const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

/** Body - nav, paragraphs, cards. Neutral and fast to read. */
export const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

/** Labels / meta - tech chips, dates, versions. The engineering nod. */
export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

/** Applied together on <html> so every token resolves site-wide. */
export const fontVariables = [
  fraunces.variable,
  inter.variable,
  jetbrainsMono.variable,
].join(" ");
