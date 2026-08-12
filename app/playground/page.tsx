import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";
import { ContrastLab } from "@/components/playground/contrast-lab";
import { EasingLab } from "@/components/playground/easing-lab";
import { LSystemGrower } from "@/components/playground/lsystem-grower";
import { RateLimitLab } from "@/components/playground/rate-limit-lab";
import { ToyCard } from "@/components/playground/toy-card";

export const metadata: Metadata = {
  title: "Playground",
};

export default function PlaygroundPage() {
  return (
    <PageShell>
      <PageTitle>Playground</PageTitle>

      <p className="mt-4 max-w-prose text-text-muted">
        Small experiments exploring the design, motion, accessibility, and
        engineering choices behind this portfolio.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <ToyCard
          title="L-system plant grower"
          description="A simple set of rules can grow surprisingly intricate patterns. This is the same idea behind the garden metaphor running through the site."
        >
          <LSystemGrower />
        </ToyCard>

        <ToyCard
          title="Contrast + palette lab"
          description="See how the site's colours hold up against WCAG contrast requirements, using the actual light and dark theme values."
        >
          <ContrastLab />
        </ToyCard>

        <ToyCard
          title="Easing + duration lab"
          description="Motion is part of the interface too. Compare the easing curves and durations used across the site, including one that was deliberately rejected."
        >
          <EasingLab />
        </ToyCard>

        <ToyCard
          title="Rate limiter, three ways"
          description="Rate limiting looks simple until requests arrive around the edge of a time window. Send a few requests, straddle the boundary, and see how three approaches behave."
        >
          <RateLimitLab />
        </ToyCard>
      </div>
    </PageShell>
  );
}
