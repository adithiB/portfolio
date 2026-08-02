import Image from "next/image";

/**
 * Hero portrait — spec §11.1's stem illustration, folded around a real
 * portrait instead of standing alone. Replaces `HeroStem` in the hero's
 * right column: one vine winds around the portrait's frame margin (never
 * over the face) with two leaf offshoots and a tulip bud, drawn with the
 * same `pathLength`-normalized stroke-draw technique as `HeroStem` and the
 * same `--brand` / `--brand-soft` / `--accent` tokens, so it reads as one
 * composition rather than a portrait plus an unrelated flower.
 *
 * `public/portrait.png` as supplied was NOT actually transparent — every
 * pixel had alpha 255, and what looked like a transparency checkerboard in
 * an editor preview was baked into the RGB data as real pixel content
 * (confirmed: two dominant lightness clusters at ~44% and ~46% of pixels,
 * i.e. the two checkerboard tile colors, versus a ~2% dark-green stroke
 * cluster). Rebuilt here as a real alpha-matted cutout (luminance -> alpha,
 * background ramped to fully transparent, strokes flattened to one color)
 * and cropped tight to content — both fix "floating small in a transparent
 * canvas" and the checkerboard-editor-artifact for free, and drop the file
 * from 1.47MB to ~72KB since real transparency plus one flat stroke color
 * compresses far better than the flattened original.
 *
 * Two colored variants, not a CSS filter: the flat stroke color is baked
 * into the PNG (a raster can't read `--brand`), so getting the same
 * light/dark "lift" the rest of the site's brand green already does needs a
 * second asset, not a filter hack. `portrait.png` is stroked `--brand`
 * light (#3f5137); `portrait-dark.png` is stroked `--brand` dark
 * (#8fb07e). Measured: the *unswapped* light stroke against the dark bg
 * (#20261a) is 1.81:1 — the disappearing-in-dark-mode failure this pass was
 * warned about, confirmed for real. The lifted dark variant measures
 * 6.41:1 against the same background (light variant: 7.63:1 against
 * `--bg` light) — both comfortably clear WCAG 1.4.11's 3:1 floor for
 * graphical objects. Swapped via `dark:hidden` / `hidden dark:block`, the
 * same pattern `ThemeToggle` already uses for its sun/moon icons — the
 * `dark:` variant is re-pointed at `[data-theme="dark"]` (globals.css), so
 * this follows the actual active theme, not just OS preference, and the
 * CSS-hidden image is `display:none`, which drops out of the accessibility
 * tree entirely, so the two images never double-announce to a screen
 * reader.
 */
const PORTRAIT_ALT = "Line-art portrait illustration of Adithi Balaji";

export function HeroPortrait({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="relative aspect-[20/23] w-full">
        <svg
          viewBox="0 0 300 345"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          role="img"
          aria-label="Illustrated stem with two leaves and a tulip bud, framing the portrait"
        >
          {/* Main vine, winding up the left margin and across the top */}
          <path
            pathLength={1}
            d="M22 330 C 10 280, 18 220, 12 160 C 8 110, 16 60, 20 30 C 30 14, 55 6, 90 8 C 150 10, 210 6, 250 16"
            stroke="var(--brand)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="animate-stem"
            style={{ animationDelay: "80ms" }}
          />
          {/* Lower-left leaf */}
          <path
            pathLength={1}
            d="M15 180 C 6 176, 2 158, 4 135 C 12 145, 16 163, 15 180 Z"
            stroke="var(--brand-soft)"
            strokeWidth="2"
            strokeLinejoin="round"
            className="animate-stem"
            style={{ animationDelay: "360ms" }}
          />
          {/* Upper leaf, near the top-left curve */}
          <path
            pathLength={1}
            d="M88 9 C 76 3, 60 2, 47 7 C 60 10, 76 12, 88 9 Z"
            stroke="var(--brand-soft)"
            strokeWidth="2"
            strokeLinejoin="round"
            className="animate-stem"
            style={{ animationDelay: "560ms" }}
          />
          {/* Tulip bud, top-right terminus */}
          <path
            pathLength={1}
            d="M250 6 C 236 6, 230 18, 234 30 C 238 24, 244 20, 250 20 C 256 20, 262 24, 266 30 C 270 18, 264 6, 250 6 Z"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinejoin="round"
            className="animate-stem"
            style={{ animationDelay: "760ms" }}
          />
        </svg>

        <div className="absolute inset-[12%]">
          <Image
            src="/portrait.png"
            alt={PORTRAIT_ALT}
            fill
            priority
            sizes="(min-width: 768px) 288px, (min-width: 640px) 256px, 224px"
            className="object-contain dark:hidden"
          />
          <Image
            src="/portrait-dark.png"
            alt={PORTRAIT_ALT}
            fill
            priority
            sizes="(min-width: 768px) 288px, (min-width: 640px) 256px, 224px"
            className="hidden object-contain dark:block"
          />
        </div>
      </div>
    </div>
  );
}
