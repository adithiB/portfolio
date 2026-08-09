# Future Roadmap

This is a portfolio site with a fixed, small scope by design (see
[CLAUDE.md](../CLAUDE.md) - "days, not weeks"). "Roadmap" here means two
things: features that were explicitly designed but deliberately not built
(a legitimate interview answer, not an unfinished task), and open items
actually worth picking up if time allows. For a day-by-day account of what's
already shipped, see [`docs/session-notes.md`](session-notes.md); for the
full list of tracked issues (including closed ones), see
[`docs/known-issues.md`](known-issues.md).

## Designed, not built (by decision - see spec §18)

These were scoped and specified but cut deliberately, not abandoned
mid-build:

- **Journey Explore mode** - a horizontal-walk alternative view (chunk
  recycling, per-milestone cards) alongside the shipped List mode. List mode
  is the accessible substrate and already serves all the content
  ([ADR-0005](adr/0005-journey-list-mode-as-substrate.md)); Explore would be
  a second presentation of the same data, not new information.
- **A richer assistive-tech surface for the tulip field** (e.g. a "view as
  table" toggle) beyond what List mode already provides.

Both Playground toys the spec originally deferred (the easing/duration lab
and the rate-limiter lab) have since shipped - see the README's Status
section - so this list is shorter than the spec's own §18 now records.

## Open items worth revisiting

Pulled from [`docs/known-issues.md`](known-issues.md#open) - full context
and dates are there; this is the short version of what's still actually
open:

- **The footer tulip field's redesign** - currently a fixed ground gradient
  plus night-only fireflies; the intended end state is a soft, blurred
  tulip-silhouette band behind the crisp stem. Deferred deliberately after
  two prior passes were spent iterating on the wrong layer - a design
  problem, not a bug fix.
- **A PSI (PageSpeed Insights) baseline for `/journey`** pre-any-decorative-scene,
  to cleanly attribute the route's Lighthouse score to a specific layer
  rather than to "the two scenes together." Worth doing before Journey
  performance comes up in an interview.
- **`lib/chat/profile.ts`'s positioning line** quotes a pre-redesign Landing
  headline that no longer exists - needs a decision (update the quote, or
  drop the quote-framing for prose) rather than a mechanical fix.
- **A human check of `public/resume.pdf`'s actual text** against the chat
  widget's grounding facts - the PDF's text layer isn't programmatically
  extractable (glyph-encoded font subset), so this needs an eyeball, not a
  diff tool.

## Explicitly out of scope for this site

Per [CLAUDE.md](../CLAUDE.md)'s standard for the portfolio piece
specifically: this is not a place to add unrelated feature surface. Anything
that would turn the site into a larger application (accounts, a CMS, a real
database-backed content pipeline, multi-locale support) is out of scope by
design, not a gap - the site's job is to hold up a 20-minute technical
conversation about Atlas and Cogent-AI, not to be a third flagship project
in its own right. See [`docs/architecture.md`](architecture.md#data-model-no-database)
for why there's no database, which is the same reasoning.

## Where this fits in the larger build

This portfolio site is the third of three pieces in a 40-day build (see
[`docs/portfolio-plan.md`](portfolio-plan.md)): Atlas and Cogent-AI are the
two flagship case studies this site links out to. Once this site's MVP tier
is stable, remaining time goes to polish/README/ADR passes across all three
repos and job-search activity - not to expanding this site's own scope.
