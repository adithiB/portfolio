"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/**
 * The quiet nav theme control — spec §11.1, §12, §14.
 *
 * A real <button> with `aria-pressed`, not a styled div: it has to be
 * keyboard-operable, and the pressed state is what communicates the current
 * theme to assistive tech.
 *
 * Icon choice: we show the *current* theme (sun while light, moon while dark)
 * rather than the target. That keeps the visual and the semantics agreeing —
 * sun visible + not pressed = light — and it matches Journey's in-scene
 * sun/moon (§9), where the icon is literally the celestial body currently in
 * the sky. The two controls should read identically.
 *
 * The icon swap is CSS-driven via the `dark:` variant, so it tracks the
 * pre-paint theme script with no hydration gap and no layout shift. Only
 * `aria-pressed` waits for mount — before then we omit the attribute rather
 * than assert a state we cannot yet know, because a toggle that lies about
 * being unpressed is worse than one that is briefly a plain button.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      aria-label="Dark theme"
      aria-pressed={mounted ? isDark : undefined}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-text-muted transition-colors hover:border-border-strong hover:text-brand"
    >
      <Sun aria-hidden="true" className="size-4 dark:hidden" />
      <Moon aria-hidden="true" className="hidden size-4 dark:block" />
    </button>
  );
}
