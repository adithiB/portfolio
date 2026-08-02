import type { ArchitectureDiagram as ArchitectureDiagramSpec } from "@/lib/case-studies/types";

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
 * A visually-hidden text summary duplicates the whole diagram for screen
 * readers, matching the `sr-only`-beside-canvas precedent spec §14 calls
 * out from Atlas's own dashboard.
 */
export function ArchitectureDiagram({ diagram }: { diagram: ArchitectureDiagramSpec }) {
  return (
    <figure>
      <div aria-hidden="true" className="space-y-3">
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

        <ul className="mt-4 space-y-1 border-t border-border pt-4">
          {diagram.edges.map((edge) => (
            <li
              key={`${edge.from}-${edge.to}-${edge.label}`}
              className="font-mono text-label text-text-muted"
            >
              <span className="text-text">{edge.from}</span>
              {" → "}
              <span className="text-text">{edge.to}</span>
              {edge.label ? <span className="text-text-muted"> — {edge.label}</span> : null}
            </li>
          ))}
        </ul>
      </div>

      <span className="sr-only">
        Architecture diagram. Components:{" "}
        {diagram.tiers.flatMap((t) => t.nodes.map((n) => n.label)).join(", ")}. Connections:{" "}
        {diagram.edges
          .map((e) => `${e.from} to ${e.to}${e.label ? ` (${e.label})` : ""}`)
          .join("; ")}
        .
      </span>

      <figcaption className="mt-3 text-center font-mono text-label text-text-muted">
        {diagram.caption}
      </figcaption>
    </figure>
  );
}
