import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Playground",
};

/**
 * Stub. The locked pair (L-system grower, contrast/palette lab) lands Day 6 —
 * spec §11.4. Kept a fully self-contained route so it can simply not ship.
 */
export default function PlaygroundPage() {
  return (
    <PageShell>
      <PageTitle>Playground</PageTitle>
      <p className="mt-4 max-w-prose text-text-muted">
        The workshop behind the garden.
      </p>
    </PageShell>
  );
}
