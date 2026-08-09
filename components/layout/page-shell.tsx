import { cn } from "@/lib/cn";

/**
 * Shared page container - one place that owns max width and gutters, so
 * routes never re-declare them and drift apart. Gutters tighten on mobile per
 * spec §15.
 */
export function PageShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-6xl px-5 pb-16 pt-0 sm:px-10 sm:py-21", className)}>
      {children}
    </div>
  );
}

/** Page title in the display face - spec §6 reserves Fraunces for headlines. */
export function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="font-display text-section font-semibold text-text">
      {children}
    </h1>
  );
}
