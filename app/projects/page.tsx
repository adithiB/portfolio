import type { Metadata } from "next";

import { PageShell } from "@/components/layout/page-shell";
import { RouteLerp } from "@/components/motion/route-lerp";
import { TabSwitcher } from "@/components/projects/tab-switcher";
import { atlasCaseStudy } from "@/lib/case-studies/atlas";
import { cogentCaseStudy } from "@/lib/case-studies/cogent";

export const metadata: Metadata = {
  title: "Projects",
};

const CASE_STUDIES = [
  { slug: "atlas", content: atlasCaseStudy },
  { slug: "cogent", content: cogentCaseStudy },
] as const;

/**
 * Projects (`/projects`) - spec §11.2.
 *
 * Deliberately restrained relative to Landing: no botanical motion, no
 * scroll-reveals - this is the reading page, so `RouteLerp` pushes the
 * shared Lenis instance toward near-native (higher lerp) for as long as
 * this route is mounted.
 */
export default function ProjectsPage() {
  return (
    <>
      <RouteLerp lerp={0.35} />
      <PageShell>
        <p className="font-mono text-label tracking-widest text-text-muted uppercase">
          Case studies
        </p>
        <h1 className="mt-3 font-display text-section font-semibold text-text">
          Atlas &amp; Cogent-AI
        </h1>
        <p className="mt-4 max-w-prose text-text-muted">
          Two engineering projects exploring frontend architecture, distributed
          systems, and AI infrastructure. Each follows the same spine: the
          problem, the architecture, the decisions worth defending, the
          trade-offs taken on purpose, and where the project stands today.
        </p>

        <div className="mt-12">
          <TabSwitcher caseStudies={CASE_STUDIES} />
        </div>
      </PageShell>
    </>
  );
}
