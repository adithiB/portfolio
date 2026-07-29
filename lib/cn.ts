/**
 * Minimal conditional-classname joiner.
 *
 * Deliberately not clsx/tailwind-merge: nothing here needs conflict resolution
 * between competing Tailwind classes yet, and a four-line helper beats a
 * dependency on the Landing critical path (spec §13). Swap it in if a component
 * ever genuinely needs class merging.
 */
export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}
