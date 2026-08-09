import type { ProjectSlug } from "@/lib/site";

/** One tier of an architecture diagram - a row of boxes at the same depth. */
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
  /**
   * The mechanism only - an endpoint, a fetch call, a payload kind. Keep
   * caveats out of this string; they belong in `note`.
   */
  readonly label: string;
  /**
   * The qualifier on that mechanism: what it enforces, what it costs, or how
   * it degrades. Split out of `label` on 2026-08-02 without changing a single
   * word - previously both halves shared one string separated by an em-dash
   * (or, twice, an arrow), which meant they rendered in identical muted mono.
   *
   * That flattening actively hid the most interesting thing in Atlas's
   * diagram: "no SRI hook" on the two Angular remotes against "SRI-enforced"
   * on the React one is a deliberate architectural asymmetry, and it read as
   * more endpoint noise. As its own field it can be styled as the thing worth
   * noticing.
   *
   * Optional because plenty of edges are just a mechanism with nothing to
   * qualify.
   */
  readonly note?: string;
};

export type ArchitectureDiagram = {
  readonly tiers: readonly DiagramTier[];
  readonly edges: readonly DiagramEdge[];
  /** Shown when no real diagram asset exists yet - spec §11.2. */
  readonly isPlaceholder?: boolean;
  readonly caption: string;
};

export type CaseStudyDecision = {
  readonly claim: string;
  readonly adrLabel: string;
  readonly adrHref: string;
};

export type DemoImage = {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly caption: string;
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
    /**
     * Proof the AI differentiator actually works, shown prominently because
     * the live deploy's honest 503 (no paid APIs, no daemon in prod) means a
     * 30-second skim of the deployed URL alone would never see it running.
     * Omitted (not faked) for a project with no such asset yet.
     */
    readonly demoImages?: readonly DemoImage[];
  };
};
