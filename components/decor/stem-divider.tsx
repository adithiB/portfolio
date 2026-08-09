/**
 * Section divider - spec §4: "one thin curved line (a stem), never flower
 * icons." A gentle S-curve rather than a straight `<hr>`, purely decorative
 * (`aria-hidden`), stroked in `--brand-soft` per the token usage rule (§5).
 */
export function StemDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={className ?? "mx-auto max-w-6xl px-5 sm:px-8"}
    >
      <svg
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        className="h-3 w-full text-brand-soft/50"
      >
        <path
          d="M0,6 C 20,0 30,12 50,6 S 80,0 100,6"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
