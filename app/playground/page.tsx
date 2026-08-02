import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";
import { ContrastLab } from "@/components/playground/contrast-lab";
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
 * Both `LSystemGrower` and the contrast lab are only ever imported here, so
 * ordinary per-route App Router code splitting keeps them out of the
 * Landing/Projects bundles with no `next/dynamic` needed — same call Journey
 * made for `TulipField`.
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
      </div>
    </PageShell>
  );
}
