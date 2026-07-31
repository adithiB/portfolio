import type { Metadata } from "next";

import { StemDivider } from "@/components/decor/stem-divider";
import { JourneyTimeline } from "@/components/journey/journey-timeline";
import { PageShell, PageTitle } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Journey",
  description:
    "How Adithi Balaji got from a first line of C in a high-school lab to platform engineering at Samsung Electro-Mechanics and a move to Australia.",
};

/**
 * Journey (`/journey`) — spec §11.3.
 *
 * List mode is the whole page today and stays the page's substrate: the
 * Day-5 tulip field (§9) mounts BELOW this timeline as its own
 * `next/dynamic` island, and the scroll-driven stem layer attaches to the
 * markup `JourneyTimeline` already renders. Neither replaces what is here —
 * List mode is the default and the accessible path (§14), so it has to keep
 * working on its own.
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

      {/* Day 5 (§9): the tulip field mounts below this divider, via
          next/dynamic so R3F never reaches the Landing/Projects bundles. */}
      <StemDivider />
    </>
  );
}
