import type {
  ArchitectureDiagram as ArchitectureDiagramSpec,
  DiagramEdge,
} from "@/lib/case-studies/types";

/**
 * Architecture diagram — spec §11.2.
 *
 * Deliberately not a rendered Mermaid graph: pulling the `mermaid` runtime
 * onto /projects would work against the same page's §13 Lighthouse ≥90
 * budget, and hand-routing precise curved connector lines between
 * arbitrarily-placed boxes risks asserting a spatial layout that isn't
 * actually true. Instead: tiers of boxes (an honest, real grouping — each
 * tier here is transcribed from the project's own README diagram) with the
 * real edges listed as labelled text underneath, rather than drawn. Nothing
 * here is fabricated structure — it's the same nodes and edges as the
 * source diagram, laid out plainly.
 *
 * The edge list is GROUPED BY SOURCE (design review follow-up, 2026-08-02).
 * It previously rendered as a flat run of `from → to — label` lines in one
 * uniform muted mono — eight of them for Atlas — which read as a data dump and
 * was the least designed element on the site's most important page. Every line
 * restated its own source, so the eye had no anchor and no way to answer "what
 * does the browser actually talk to" without reading all eight.
 *
 * Grouping is not an arbitrary regrouping of rows: "everything this one node
 * reaches" is the question an architecture diagram exists to answer, and both
 * projects' edge sets fall into three or four natural groups. Source order is
 * first-appearance in the data, so the reading order still matches the
 * transcribed README rather than being re-sorted into something the original
 * diagram never said.
 *
 * Nothing about the DATA changed — same nodes, same edges, same label strings.
 * The labels are deliberately NOT parsed into mechanism-plus-qualifier parts:
 * only half of them use an em-dash separator and one uses an arrow instead, so
 * splitting on punctuation would produce inconsistent rows and would amount to
 * the component editorialising its own source content.
 *
 * A visually-hidden text summary duplicates the whole diagram for screen
 * readers, matching the `sr-only`-beside-canvas precedent spec §14 calls out
 * from Atlas's own dashboard. It is intentionally left flat rather than
 * grouped — a linear sentence is what reads well aloud, and the grouping above
 * is a visual scanning aid with no equivalent benefit in speech.
 */

type EdgeGroup = {
  readonly from: string;
  readonly edges: readonly DiagramEdge[];
};

/** Groups edges by source, preserving first-appearance order of both. */
function groupEdgesBySource(edges: readonly DiagramEdge[]): EdgeGroup[] {
  const order: string[] = [];
  const bySource = new Map<string, DiagramEdge[]>();

  for (const edge of edges) {
    const existing = bySource.get(edge.from);
    if (existing) {
      existing.push(edge);
    } else {
      order.push(edge.from);
      bySource.set(edge.from, [edge]);
    }
  }

  return order.map((from) => ({ from, edges: bySource.get(from)! }));
}

export function ArchitectureDiagram({ diagram }: { diagram: ArchitectureDiagramSpec }) {
  const groups = groupEdgesBySource(diagram.edges);

  return (
    <figure>
      <div aria-hidden="true">
        <div className="space-y-3">
          {diagram.tiers.map((tier) => (
            <div key={tier.id} className="flex flex-wrap justify-center gap-3">
              {tier.nodes.map((node) => (
                <div
                  key={node.id}
                  className="min-w-40 flex-1 rounded-card border border-border-strong bg-inset px-4 py-3 text-center sm:flex-none"
                >
                  <p className="font-mono text-label font-medium text-text">{node.label}</p>
                  {node.sublabel ? (
                    <p className="mt-1 text-label text-text-muted">{node.sublabel}</p>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </div>

        <p className="mt-6 border-t border-border pt-6 font-mono text-label tracking-widest text-text-muted uppercase">
          Connections
        </p>

        <div className="mt-4 space-y-5">
          {groups.map((group) => (
            <div key={group.from}>
              {/* The source in --text at the same mono size as its own box
                  label above, so the grouping visibly refers back to the
                  diagram rather than reading as a second, unrelated list. */}
              <p className="font-mono text-label font-medium text-text">{group.from}</p>

              {/**
                * The `<ul>` is the grid and each `<li>` is `display: contents`
                * at sm+, rather than each row being its own grid. Per-row
                * grids can only align by hardcoding a column width, which
                * forces a guess at the longest endpoint; one shared grid lets
                * `auto` size the columns to the real content, so target,
                * mechanism and note line up down the whole group with no magic
                * numbers.
                *
                * `display: contents` removes the `<li>` box, which in other
                * circumstances would be an accessibility problem — several
                * browsers drop list semantics for a contents-display list
                * item. It is safe here specifically because this entire
                * subtree is `aria-hidden`: the accessible version of this
                * diagram is the `sr-only` sentence below, which is unaffected.
                * If this block ever stops being aria-hidden, this has to go.
                *
                * border-l matches Journey's connector notes and the case
                * study's own tradeoff list — the site already uses a hairline
                * rule to mean "these belong to the thing above".
                */}
              <ul className="mt-2 space-y-1.5 border-l border-border pl-4 sm:grid sm:grid-cols-[auto_auto_1fr] sm:gap-x-5 sm:gap-y-1.5 sm:space-y-0">
                {group.edges.map((edge) => (
                  <li
                    key={`${edge.from}-${edge.to}-${edge.label}`}
                    /**
                      * `flex flex-col` below sm, `contents` at sm+.
                      *
                      * Not cosmetic: without it the three cells are inline
                      * siblings on mobile, and JSX strips the whitespace
                      * between adjacent elements — so the mechanism and its
                      * note rendered butted together as
                      * "GET /api/module-registryHttpOnly cookie, role-filtered".
                      * Stacking them is also simply the right mobile layout for
                      * a three-part row at 375px.
                      */
                    className="flex flex-col font-mono text-label text-text-muted sm:contents"
                  >
                    <span className="flex items-baseline gap-1.5 text-text">
                      <span aria-hidden="true" className="text-text-muted">
                        &rarr;
                      </span>
                      {edge.to}
                    </span>
                    {/**
                      * Both cells always render, even when empty — Cogent's
                      * `api -> db` edge genuinely has no label at all. With
                      * `display: contents` the grid places children directly,
                      * so a conditionally-omitted cell would shift every
                      * following row's columns out of alignment rather than
                      * simply leaving a gap.
                      */}
                    <span className="min-w-0">{edge.label}</span>
                    {/* --text against the label's --text-muted. Atlas's
                        "no SRI hook" on the two Angular remotes versus
                        "SRI-enforced" on the React one is a deliberate
                        architectural asymmetry, and it was invisible while
                        both halves shared one muted string. */}
                    <span className="min-w-0 text-text">{edge.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">
        Architecture diagram. Components:{" "}
        {diagram.tiers.flatMap((t) => t.nodes.map((n) => n.label)).join(", ")}. Connections:{" "}
        {diagram.edges
          .map((e) => {
            // label and note are one spoken phrase again here — the split is a
            // visual affordance, and a screen reader gains nothing from having
            // the qualifier announced as a separate fragment.
            const detail = [e.label, e.note].filter(Boolean).join(", ");
            return `${e.from} to ${e.to}${detail ? ` (${detail})` : ""}`;
          })
          .join("; ")}
        .
      </span>

      <figcaption className="mt-6 text-center font-mono text-label text-text-muted">
        {diagram.caption}
      </figcaption>
    </figure>
  );
}
