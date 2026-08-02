/**
 * Toy card — spec §11.4: "2-col grid of toy cards, each with a hover lift/
 * tilt (the one page cards visibly move)." Loosest motion register of the
 * site, but the lift is still plain CSS transform/transition, same recipe as
 * Landing's project cards — the global `prefers-reduced-motion` rule in
 * globals.css already zeroes its duration, so no extra JS check is needed
 * here (unlike the toys' own canvas-driven animation, which isn't CSS and
 * has to check the media query directly).
 *
 * `min-w-0` is a bug fix, not tidiness. A grid item defaults to
 * `min-width: auto`, which refuses to shrink below its content's min-content
 * width — and the contrast lab inside carries a `min-w-[420px]` table. At
 * 375px that sized the grid's single column to 533px and pushed both cards off
 * the page, taking the whole document's scroll width with them (measured: 375
 * viewport, 553 scrollWidth). The sticky header is viewport-width, so it stayed
 * put while the content slid out from under it — which is what that looks like
 * from the outside. `min-w-0` lets the card shrink and hands the overflow back
 * to the table's own `overflow-x-auto`, which is where it was always meant to
 * live.
 */
export function ToyCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <article className="transition-interactive min-w-0 rounded-card border border-border bg-surface p-6 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised">
      <h2 className="font-display text-lg font-semibold text-text">{title}</h2>
      <p className="mt-1.5 text-body text-text-muted">{description}</p>
      <div className="mt-5">{children}</div>
    </article>
  );
}
