import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Journey",
};

/**
 * Stub. List mode lands Day 4 (§11.3); the tulip field is layered on top of it
 * Day 5 (§9) via next/dynamic, so R3F never reaches the Landing bundle (§13).
 */
export default function JourneyPage() {
  return (
    <PageShell>
      <PageTitle>Journey</PageTitle>
      <p className="mt-4 max-w-prose text-text-muted">
        Career timeline, and the tulip field.
      </p>
    </PageShell>
  );
}
