import type { Metadata } from "next";

import { StemDivider } from "@/components/decor/stem-divider";
import { JourneyTimeline } from "@/components/journey/journey-timeline";
import { SilentErrorBoundary } from "@/components/journey/silent-error-boundary";
import { TulipField } from "@/components/journey/tulip-field";
import { PageShell, PageTitle } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Journey",
  description:
    "How Adithi Balaji got from a first line of C in a high-school lab to platform engineering at Samsung Electro-Mechanics and a move to Australia.",
};

/**
 * Journey (`/journey`) - spec §11.3, §9.
 *
 * List mode is the page's substrate and the accessible path (§14) - nothing
 * else here depends on what renders alongside it. The tulip field is no
 * longer a section to scroll down to; it's a fixed, ambient ground band
 * behind the whole page (`TulipField`, full detail in its own module doc),
 * so it's mounted once, full-bleed, outside every `PageShell`'s max-width
 * and padding - `position: fixed` ignores document position for layout
 * anyway. See ADR-0006 (and its amendments) for why both of Journey's
 * signature layers ship as SVG/CSS rather than the R3F scene the spec
 * document originally named - no `three`/`@react-three` in the dependency
 * tree, so ordinary per-route code splitting is enough; no `next/dynamic`
 * needed.
 */
export default function JourneyPage() {
  return (
    <>
      <SilentErrorBoundary>
        <TulipField />
      </SilentErrorBoundary>

      <PageShell className="pb-10 sm:pb-12">
        <PageTitle>Journey</PageTitle>
        <p className="mt-4 max-w-prose text-text-muted">
          From my first line of C in a high-school lab to building software in
          Australia. A timeline of the places, projects, and moments that shaped
          how I got here.
        </p>
      </PageShell>

      <StemDivider />

      <PageShell className="py-12 sm:py-16">
        <JourneyTimeline />
      </PageShell>

      <StemDivider />
    </>
  );
}
