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
 * Journey (`/journey`) — spec §11.3, §9.
 *
 * List mode is the page's substrate and the accessible path (§14) — nothing
 * below it depends on what renders after it. The tulip field mounts last,
 * below the timeline's own final divider, so it reads as the payoff the
 * whole climb grew toward rather than a separate widget competing with the
 * story. See ADR-0006 (and its amendment) for why this ships as SVG/CSS
 * (`TulipField`) rather than the R3F scene the spec document originally
 * named — no `three`/`@react-three` in the dependency tree, so ordinary
 * per-route code splitting is enough; no `next/dynamic` needed.
 */
export default function JourneyPage() {
  return (
    <>
      <PageShell className="pb-10 sm:pb-12">
        <PageTitle>Journey</PageTitle>
        <p className="mt-4 max-w-prose text-text-muted">
          From one line of C in a high-school lab to a one-way ticket to
          Australia. It reads top to bottom — the stem grows as you go.
        </p>
      </PageShell>

      <StemDivider />

      <PageShell className="py-12 sm:py-16">
        <JourneyTimeline />
      </PageShell>

      <StemDivider />

      <PageShell className="pb-20 sm:pb-28">
        <SilentErrorBoundary>
          <TulipField />
        </SilentErrorBoundary>
      </PageShell>
    </>
  );
}
