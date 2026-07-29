import type { Metadata } from "next";

import { PageShell, PageTitle } from "@/components/layout/page-shell";

export const metadata: Metadata = {
  title: "Projects",
};

/** Stub. Case studies (Atlas, Cogent-AI) land Day 2 — spec §11.2. */
export default function ProjectsPage() {
  return (
    <PageShell>
      <PageTitle>Projects</PageTitle>
      <p className="mt-4 max-w-prose text-text-muted">
        Case studies for Atlas and Cogent-AI.
      </p>
    </PageShell>
  );
}
