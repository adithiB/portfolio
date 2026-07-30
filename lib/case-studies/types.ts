import type { ProjectSlug } from "@/lib/site";

/** One tier of an architecture diagram — a row of boxes at the same depth. */
export type DiagramNode = {
  readonly id: string;
  readonly label: string;
  readonly sublabel?: string;
};

export type DiagramTier = {
  readonly id: string;
  readonly nodes: readonly DiagramNode[];
};

/** A labelled relationship between two node IDs, listed rather than routed. */
export type DiagramEdge = {
  readonly from: string;
  readonly to: string;
  readonly label: string;
};

export type ArchitectureDiagram = {
  readonly tiers: readonly DiagramTier[];
  readonly edges: readonly DiagramEdge[];
  /** Shown when no real diagram asset exists yet — spec §11.2. */
  readonly isPlaceholder?: boolean;
  readonly caption: string;
};

export type CaseStudyDecision = {
  readonly claim: string;
  readonly adrLabel: string;
  readonly adrHref: string;
};

export type CaseStudyContent = {
  readonly slug: ProjectSlug;
  readonly name: string;
  readonly repoUrl: string;
  readonly problem: readonly string[];
  readonly architecture: {
    readonly paragraphs: readonly string[];
    readonly diagram: ArchitectureDiagram;
  };
  readonly decisions: readonly CaseStudyDecision[];
  readonly tradeoffs: readonly string[];
  readonly results: {
    readonly paragraphs: readonly string[];
    readonly links: readonly { readonly label: string; readonly href: string }[];
    readonly resumeBullets: readonly string[];
  };
};
