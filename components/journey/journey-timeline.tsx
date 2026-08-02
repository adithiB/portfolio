import Link from "next/link";

import { JourneyMotion } from "@/components/journey/journey-motion";
import { JourneyRail } from "@/components/journey/journey-rail";
import { JourneyStemScene } from "@/components/journey/journey-stem-scene";
import { SilentErrorBoundary } from "@/components/journey/silent-error-boundary";
import { cn } from "@/lib/cn";
import { JOURNEY_MILESTONES, type JourneyNodeKind } from "@/lib/journey";

/**
 * Typographic weight per milestone kind — the pacing layer (design review,
 * 2026-08-02).
 *
 * The page communicated chronology rather than growth: every milestone
 * rendered at identical weight, so a first line of C in a school lab carried
 * exactly the same visual claim as converting to full-time, and the Present
 * node — the thing the whole page grows toward — arrived at the same size as
 * the eight entries above it. A reader could tell the ORDER of the story but
 * not its SHAPE.
 *
 * `kind` already existed in `lib/journey.ts` and already drove the marker
 * colour; it just never reached the type. So this adds no new content and no
 * new data model — it spends information the story was already carrying.
 *
 * root  — a seed, not an achievement. Deliberately the quietest thing here.
 * leaf  — the working milestones; the page's baseline.
 * bloom — the arrival. The one node allowed to be the largest.
 * bud   — open, unwritten. Same size as a milestone, never larger than bloom:
 *         the future should not outweigh the present it grew from.
 */
const KIND_TITLE_CLASS: Record<JourneyNodeKind, string> = {
  root: "text-lg sm:text-xl",
  leaf: "text-xl sm:text-2xl",
  bloom: "text-2xl sm:text-3xl",
  bud: "text-xl sm:text-2xl",
};

/**
 * The Present's date label takes --accent, tying the text column to its own
 * bloom out on the stem. Measured on the rendered element rather than assumed:
 * --accent on --bg is 5.65:1 light / 5.99:1 dark, both clear of AA's 4.5:1.
 *
 * The bud does NOT get the matching --highlight treatment, even though it
 * would be symmetrical: brass measures 2.76:1 on the light ground (already
 * recorded in known-issues.md for the bud marker, where it is acceptable
 * because that marker is aria-hidden decoration). This is real text, so the
 * same colour is not available to it.
 */
const KIND_WHEN_CLASS: Partial<Record<JourneyNodeKind, string>> = {
  bloom: "text-accent",
};

/**
 * Journey — List mode (spec §11.3), which is also the accessible path
 * (§14, resolving §17.3).
 *
 * Structure, and why it is this shape:
 *
 * 1. It is a real `<ol>` of `<li>`s. The journey is an ordered sequence, so
 *    it is marked up as one — assistive tech announces "list, 10 items,
 *    item 3 of 10" and a screen-reader user knows where they are in a life
 *    story without being able to see the stem. Milestone titles are `<h2>`s
 *    under the page `<h1>`, so heading navigation alone walks the whole
 *    timeline.
 * 2. Connector notes nest INSIDE the milestone they follow rather than
 *    becoming list items of their own. They are commentary on the gap
 *    between two milestones, not milestones — putting them in the `<ol>`
 *    would inflate the item count and claim they are steps in the sequence.
 * 3. Nothing here is interactive except one real `<Link>`. There are no
 *    hover-reveal details, which is the §11.4 trap avoided by construction
 *    rather than by remembering to add a keyboard equivalent.
 * 4. All decoration (stem, leaf, icon) lives in `JourneyRail`, `aria-hidden`,
 *    in its own absolutely-positioned column. The content column never
 *    depends on it — delete the rail and the story is unchanged.
 *
 * How Day 5 attaches to this without a rewrite (§9, additive layer):
 *  - `#journey-timeline` sits inside `[data-journey-stage]`, a positioned
 *    wrapper that exists purely as the mount point for an absolutely
 *    positioned overlay (the tulip field / scroll-driven stem). Adding that
 *    overlay is one sibling element — no milestone markup moves.
 *  - Every node is addressable without knowing this component:
 *    `[data-journey-node]` (kind), `data-journey-index`, `data-journey-id`,
 *    plus `[data-journey-marker]` and `[data-journey-segment]` inside each.
 *    Connector blocks additionally carry `[data-journey-connector]`, so the
 *    scene can place its own between-milestone accents without a wrapper
 *    element existing for that sole purpose. Day 5 reads all of this from
 *    the live DOM; it does not need to re-derive layout or be handed refs.
 *  - Reveal state is a DOM attribute (`data-revealed`) set by a component
 *    that renders nothing, not React state inside the markup. A
 *    scroll-coupled renderer can read it, ignore it, or replace its source
 *    entirely by branching CSS off a flag on the root — none of which
 *    requires touching the content DOM.
 */
export function JourneyTimeline() {
  return (
    <div data-journey-stage className="relative">
      <JourneyMotion rootId="journey-timeline" />
      <SilentErrorBoundary>
        <JourneyStemScene rootId="journey-timeline" />
      </SilentErrorBoundary>

      <ol id="journey-timeline" data-journey-root className="journey-list">
        {JOURNEY_MILESTONES.map((milestone, index) => {
          const { id, kind, when, title, icon, body, link, connector } = milestone;

          /**
           * A beat before the two nodes that end the story.
           *
           * The pause is applied to the node BEFORE, as extra padding-bottom,
           * rather than as padding-top on the node itself — and that is
           * load-bearing, not stylistic. `.journey-segment` runs from a
           * milestone's marker to `bottom: 0` of its padding box, which is
           * exactly where the next marker starts; that identity is what joins
           * the segments into one continuous stem with nothing measured in JS.
           * Padding-top would push the next marker below its own padding box
           * and open a visible gap in the fallback rail. Extra padding-bottom
           * simply makes the existing segment longer, which it already
           * stretches to do.
           */
          const nextKind = JOURNEY_MILESTONES[index + 1]?.kind;
          const pausesAfter = nextKind === "bloom" || nextKind === "bud";

          return (
            <li
              key={id}
              id={id}
              data-journey-node={kind}
              data-journey-index={index}
              data-journey-id={id}
              {...(pausesAfter ? { "data-journey-pause": "" } : null)}
              className="journey-node scroll-mt-24"
            >
              <JourneyRail
                kind={kind}
                icon={icon}
                hasSegment={index < JOURNEY_MILESTONES.length - 1}
              />

              <div className="journey-body">
                <p
                  className={cn(
                    "journey-when font-mono text-label tracking-widest uppercase",
                    KIND_WHEN_CLASS[kind] ?? "text-text-muted",
                  )}
                >
                  {when}
                </p>

                <h2
                  className={cn(
                    "mt-1 font-display font-semibold text-text",
                    KIND_TITLE_CLASS[kind],
                  )}
                >
                  {title}
                </h2>

                {body.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="mt-3 max-w-prose text-text-muted">
                    {paragraph}
                  </p>
                ))}

                {link ? (
                  <Link
                    href={link.href}
                    className="transition-tint mt-4 inline-flex items-center gap-1.5 text-body font-medium text-brand hover:text-brand-ink"
                  >
                    {link.label}
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                ) : null}

                {connector ? (
                  /**
                   * The bordered card this used to sit in is gone (design
                   * review, 2026-08-02). Boxed between two milestones, it read
                   * as a widget parked beside the stem rather than as part of
                   * the story the stem is telling — and it was the one place
                   * on the page where the content column stopped being a
                   * column and became a container.
                   *
                   * Each note point now carries `data-journey-note`, and the
                   * stem scene draws one leaf off the stem at each point's own
                   * vertical position. So the run between two milestones is a
                   * sequence of leafed stops rather than one block with a
                   * single mark beside it — the stem stays visibly alive
                   * between milestones, which is what this section is for.
                   */
                  <div data-journey-connector className="mt-6 max-w-prose">
                    {/* The spaces around the separator are deliberate: without
                        them the accessible name concatenates to
                        "2020 — 2024·University" and a screen reader runs the
                        year into the word. Found in the a11y tree, not by eye. */}
                    <h3 className="font-mono text-label tracking-widest text-text-muted uppercase">
                      {connector.span} <span aria-hidden="true">&middot;</span>{" "}
                      {connector.title}
                    </h3>
                    {/**
                     * Still a real `<ul>` of `<li>`s — these are a list of
                     * points and are announced as one. What changed is only
                     * the marker: `list-none`, because the leaf the scene
                     * draws at each item's own position IS the bullet now.
                     * The leaf is `aria-hidden` decoration in a separate
                     * layer, so nothing about that is load-bearing for
                     * assistive tech; a screen reader still hears "list, 2
                     * items".
                     *
                     * `border-l` on the list rather than on a card: it keeps
                     * the visual grouping the box was providing, at a
                     * fraction of the weight, and it echoes the stem instead
                     * of competing with it.
                     */}
                    <ul className="mt-3 list-none space-y-3 border-l border-border pl-5 text-text-muted">
                      {connector.notes.map((note, noteIndex) => (
                        <li key={noteIndex} data-journey-note>
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
