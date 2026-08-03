import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";
import { ContrastLab } from "@/components/playground/contrast-lab";
import { EasingLab } from "@/components/playground/easing-lab";
import { LSystemGrower } from "@/components/playground/lsystem-grower";
import { ToyCard } from "@/components/playground/toy-card";

export const metadata: Metadata = {
  title: "Playground",
};

/**
 * Playground (`/playground`) — spec §11.4. "The workshop behind the garden":
 * each toy IS a concept/tool behind this site, not a generic game, and none
 * of them touches Three.js — plain Canvas 2D / SVG here, so this route stays
 * off the 3D risk surface Journey already carries. A fully self-contained
 * route on purpose (§2): it can not-ship without touching anything else.
 *
 * Every toy is only ever imported here, so ordinary per-route App Router code
 * splitting keeps them out of the Landing/Projects bundles with no
 * `next/dynamic` needed — same call Journey made for `TulipField`.
 *
 * Each one reads its subject live rather than restating it: the contrast lab
 * reads the palette off `:root`, and the easing lab reads the motion tokens off
 * `:root`. That's the rule for anything added here — a toy that hardcodes a
 * copy of what it claims to demonstrate is free to drift from it, which makes
 * it worse than not shipping it.
 */
export default function PlaygroundPage() {
  return (
    <PageShell>
      <PageTitle>Playground</PageTitle>
      <p className="mt-4 max-w-prose text-text-muted">
        The workshop behind the garden — small tools that are the concepts
        this site is built on, not generic games.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <ToyCard
          title="L-system plant grower"
          description="An axiom and a couple of rewrite rules, expanded and turtle-drawn — the same recursion that builds this site's garden metaphor, made literal."
        >
          <LSystemGrower />
        </ToyCard>

        <ToyCard
          title="Contrast + palette lab"
          description="This site's real light/dark tokens, live WCAG contrast ratios, and AA/AAA pass-fail — the same formula (and the same values) behind every colour choice on this site."
        >
          <ContrastLab />
        </ToyCard>

        <ToyCard
          title="Easing + duration lab"
          description="The site's real cubic-bezier and duration tokens, plotted and then actually run — including the overshoot curve that was rejected, so 'growth, never a bounce' is something you can watch rather than take on faith."
        >
          <EasingLab />
        </ToyCard>
      </div>
    </PageShell>
  );
}
