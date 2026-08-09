import { PORTRAIT_STROKES, PORTRAIT_VIEWBOX } from "./portrait-strokes";

/**
 * Hero portrait - spec §11.1's hero illustration.
 *
 * The portrait is drawn the same way the stem illustrations are: real SVG
 * paths, `pathLength`-normalized, stroke-drawn on load. There is no separate
 * flower or vine - two earlier attempts put a stem beside the portrait and
 * both read as a decoration bolted on next to a picture rather than one
 * drawing, so the portrait itself became the illustration instead.
 *
 * The paths are a centerline trace of the original `portrait.png`, generated
 * rather than hand-authored - see `portrait-strokes.ts` for how, and for the
 * per-stroke `at`/`len` fractions this component turns into staggered
 * animation delays so ~99 strokes read as one continuous pen.
 *
 * Vectorizing also deleted a whole class of problem rather than working
 * around it. As a PNG the portrait had its stroke color baked in, which
 * meant it could not follow a token: the light forest green measured 1.81:1
 * against the dark theme's background (`#20261a`) - effectively invisible -
 * and the fix was shipping a second, separately-colored PNG and swapping
 * them with `dark:hidden`. As paths the color is just a token, so both
 * themes are correct with one asset, no duplicate markup, and no image
 * requests at all. The two PNGs are deleted.
 *
 * The stroke is `--brand` in light but `--text-muted` in dark, rather than
 * `--brand` in both. In dark mode the lifted brand green (`#8fb07e`) sat
 * next to the subtitle's `--text-muted` and read as a different material -
 * a green *object* beside the copy instead of part of the same drawing.
 * Matching the body copy's own color settles it. Contrast is unchanged by
 * the swap: `--text-muted` on `--bg` measures 6.40:1 dark against the brand
 * green's 6.41:1, so this is a cohesion fix, not a legibility trade.
 */
const PORTRAIT_LABEL = "Line-art portrait illustration of Adithi Balaji";

/** Total wall-clock time for the whole portrait to draw itself in. */
const DRAW_MS = 2600;
/** Delay before the first stroke, so the hero copy leads and the drawing follows. */
const DRAW_DELAY_MS = 200;

export function HeroPortrait({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${PORTRAIT_VIEWBOX.width} ${PORTRAIT_VIEWBOX.height}`}
      fill="none"
      className={className}
      role="img"
      aria-label={PORTRAIT_LABEL}
    >
      {PORTRAIT_STROKES.map((stroke) => (
        <path
          key={stroke.d}
          pathLength={1}
          d={stroke.d}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-portrait-stroke stroke-brand dark:stroke-text-muted"
          style={{
            animationDuration: `${Math.max(stroke.len * DRAW_MS, 60)}ms`,
            animationDelay: `${DRAW_DELAY_MS + stroke.at * DRAW_MS}ms`,
          }}
        />
      ))}
    </svg>
  );
}
