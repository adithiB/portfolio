import { MAIN_CONTENT_ID } from "@/lib/site";

/**
 * Skip-to-content link - spec §14.
 *
 * First focusable element on the page. Visually hidden until focused
 * (`sr-only focus:not-sr-only`) rather than `display: none`, because a hidden
 * element cannot receive focus at all. It matters most on Journey, where the
 * tulip field sits between the nav and the rest of the content.
 */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only rounded-control border border-brand bg-surface px-4 py-2 font-sans text-label text-brand focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
    >
      Skip to content
    </a>
  );
}
