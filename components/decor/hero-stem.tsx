/**
 * Hero illustration — spec §11.1: "stem illustration beside the text (grows
 * in once on load)". A single-line botanical mark (spec §4: minimal, never a
 * filled flower icon) — one curving stem, two leaf offshoots, a tulip-bud
 * outline at the top.
 *
 * The grow-in is a `pathLength`-normalized stroke draw (see `.animate-stem`
 * in globals.css), which is why every path below carries `pathLength="1"` —
 * it makes the dash math independent of each path's real geometric length.
 * Reduced motion is handled globally (globals.css zeroes animation duration
 * under the media query), not re-checked here.
 */
export function HeroStem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 220"
      fill="none"
      className={className}
      role="img"
      aria-label="Illustrated stem with two leaves and a tulip bud"
    >
      {/* Main stem */}
      <path
        pathLength={1}
        d="M80 210 C 78 160, 90 120, 82 60 C 78 40, 84 25, 80 10"
        stroke="var(--brand)"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="animate-stem"
        style={{ animationDelay: "80ms" }}
      />
      {/* Left leaf */}
      <path
        pathLength={1}
        d="M80 140 C 55 138, 38 118, 34 92 C 60 96, 78 112, 80 140 Z"
        stroke="var(--brand-soft)"
        strokeWidth="2"
        strokeLinejoin="round"
        className="animate-stem"
        style={{ animationDelay: "360ms" }}
      />
      {/* Right leaf */}
      <path
        pathLength={1}
        d="M83 100 C 108 94, 124 72, 126 48 C 100 56, 84 74, 83 100 Z"
        stroke="var(--brand-soft)"
        strokeWidth="2"
        strokeLinejoin="round"
        className="animate-stem"
        style={{ animationDelay: "560ms" }}
      />
      {/* Tulip bud outline */}
      <path
        pathLength={1}
        d="M80 10 C 66 10, 60 26, 64 40 C 68 34, 74 30, 80 30 C 86 30, 92 34, 96 40 C 100 26, 94 10, 80 10 Z"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        className="animate-stem"
        style={{ animationDelay: "760ms" }}
      />
    </svg>
  );
}
