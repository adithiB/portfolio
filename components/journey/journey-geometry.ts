/**
 * Journey stem geometry - the maths behind `JourneyStemScene`.
 *
 * Split out of the component for one concrete reason: it is pure, so it can
 * be checked with numbers instead of with eyes. The scene it feeds cannot be
 * screenshotted in this project's verification harness (see
 * docs/known-issues.md - `document.visibilityState` stays "hidden", so
 * requestAnimationFrame never fires and screenshots time out), which makes
 * "looks right" unavailable as a test. Endpoint continuity and branch
 * direction ARE checkable here, and were: every segment's t=1 point lands
 * exactly on its anchor, and leaves resolve to 17-35 degrees above horizontal
 * pointing outward on both sides.
 */

export type Point = { x: number; y: number };

/**
 * Sideways bow of each stem segment, in px. Alternates sign per segment so
 * consecutive curves read as one wandering stem rather than a zigzag.
 */
const BOW_PX = 14;

/**
 * How far back from the perpendicular a leaf tilts, in degrees. Real leaves
 * angle toward the light rather than sticking out square, and a leaf at a
 * true 90 degrees reads as a plus sign.
 */
const LEAF_TILT_DEG = 26;

/** One cubic Bézier segment of the stem, with its control points exposed -
 *  the scene needs to evaluate points and tangents along it, not just draw it. */
export type StemSegment = {
  readonly p0: Point;
  readonly c1: Point;
  readonly c2: Point;
  readonly p1: Point;
};

/**
 * Builds the stem as explicit segments rather than straight to a path string.
 *
 * The previous version returned only the `d` string, which is why leaves had
 * to be positioned by guesswork: a connector leaf was placed at the milestone
 * column's x coordinate, but the drawn curve bows up to BOW_PX away from that
 * column between anchors, so the leaf attached to a point the stem does not
 * actually pass through. Keeping the control points lets `pointAt` put the
 * leaf exactly on the line.
 */
export function buildStemSegments(points: readonly Point[]): StemSegment[] {
  const segments: StemSegment[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const dy = p1.y - p0.y;
    const bow = i % 2 === 0 ? BOW_PX : -BOW_PX;

    segments.push({
      p0,
      c1: { x: p0.x + bow, y: p0.y + dy * 0.33 },
      c2: { x: p1.x - bow, y: p0.y + dy * 0.66 },
      p1,
    });
  }

  return segments;
}

/** SVG path data for a built segment list. */
export function stemPathData(segments: readonly StemSegment[], fallback?: Point): string {
  if (segments.length === 0) {
    return fallback ? `M ${fallback.x} ${fallback.y}` : "";
  }

  const first = segments[0]!;
  let d = `M ${first.p0.x} ${first.p0.y}`;
  for (const s of segments) {
    d += ` C ${s.c1.x} ${s.c1.y}, ${s.c2.x} ${s.c2.y}, ${s.p1.x} ${s.p1.y}`;
  }
  return d;
}

/** Point on a cubic at parameter t. */
export function pointAt(s: StemSegment, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * u * s.p0.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.p1.x,
    y: u * u * u * s.p0.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.p1.y,
  };
}

/** Tangent direction at parameter t, in degrees, in SVG screen space (+y down). */
export function tangentDegAt(s: StemSegment, t: number): number {
  const u = 1 - t;
  const dx =
    3 * u * u * (s.c1.x - s.p0.x) + 6 * u * t * (s.c2.x - s.c1.x) + 3 * t * t * (s.p1.x - s.c2.x);
  const dy =
    3 * u * u * (s.c1.y - s.p0.y) + 6 * u * t * (s.c2.y - s.c1.y) + 3 * t * t * (s.p1.y - s.c2.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Rotation for a leaf branching off the stem at `tangentDeg`.
 *
 * `side` is +1 for the right of the stem, -1 for the left. Subtracting
 * `side * 90` turns the leaf off the line; subtracting a further
 * `side * LEAF_TILT_DEG` tilts it back up the stem, against the direction of
 * growth. Verified numerically across real segment tangents (81-99 degrees):
 * both sides resolve to leaves pointing outward and upward, never downward.
 */
export function leafAngleDeg(tangentDeg: number, side: 1 | -1): number {
  return tangentDeg - side * (90 + LEAF_TILT_DEG);
}

/**
 * A leaf, in its own local space: base at the origin, tip at (length, 0), so
 * the caller only has to `translate` to the attachment point and `rotate` by
 * `leafAngleDeg`. Nothing here needs to know where on the page it will land.
 *
 * Drawn as pure line-art to match the Lucide flowers it shares the stem with -
 * no fill, one even stroke weight, rounded joins. The leaf and the flower
 * should look like the same hand made both; a filled leaf beside an outlined
 * flower reads as two different illustration systems on one drawing.
 *
 * The outline is drawn base -> tip -> base, which matters: the scene animates
 * this with a stroke-dash offset, so the leaf draws itself outward from the
 * point where it meets the stem rather than fading in on top of it. That is
 * the whole difference between a leaf that grows and an icon that appears.
 *
 * The midrib is a second subpath in the same `d`. SVG restarts a dash pattern
 * at each subpath, so it draws concurrently with the outline rather than
 * after it - which is what an unfurling leaf actually does, and is the same
 * behaviour globals.css documents (and works around) for the hero portrait.
 */
export function leafPathData(length: number, halfWidth: number): string {
  const t = length;
  const w = halfWidth;
  return (
    `M 0 0 C ${t * 0.24} ${-w}, ${t * 0.72} ${-w * 0.7}, ${t} 0 ` +
    `C ${t * 0.72} ${w * 0.7}, ${t * 0.24} ${w}, 0 0 ` +
    `M ${t * 0.06} 0 L ${t * 0.84} 0`
  );
}
