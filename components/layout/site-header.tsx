"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/cn";
import { isActiveRoute, NAV_LINKS, SITE_NAME } from "@/lib/site";

/**
 * Persistent site nav — spec §11.1, §15.
 *
 * One `<nav aria-label="Primary">` containing one `<ul>`, restyled across
 * breakpoints rather than duplicated. A second copy of the links for mobile
 * would mean two "Primary" navigation landmarks and two copies of every link in
 * the accessibility tree, so the list stays single and CSS moves it: a row in
 * the bar at md+, a disclosure panel below the bar under it.
 *
 * The theme toggle sits outside the collapsible list on purpose — §11.1 calls
 * it core, so it must stay visible on mobile rather than hide behind the
 * hamburger.
 *
 * Solid `bg-bg`, not a translucent blur: glassmorphism is on the §16
 * anti-pattern list.
 *
 * The bottom border is no longer always on. At the very top of a page it
 * separated the header from nothing, drawing a line across the design for no
 * reason; it now fades in once content is actually travelling underneath
 * (`.site-header` in globals.css, driven by `ScrollSentinel`). That is the
 * §11.1 "disappear into the experience" behaviour, and it is not
 * glassmorphism — the background stays fully opaque in both states.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Navigating with the panel open would leave it covering the new page.
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Esc closes the panel and returns focus to the control that opened it,
  // otherwise keyboard focus is stranded on a now-hidden link.
  useEffect(() => {
    if (!isMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      toggleRef.current?.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="site-header sticky top-0 z-40 border-b bg-bg">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="transition-tint font-display text-xl font-semibold text-text hover:text-brand"
        >
          {SITE_NAME}
        </Link>

        <div className="flex items-center gap-2">
          <nav aria-label="Primary">
            <ul
              id={menuId}
              className={cn(
                "absolute inset-x-0 top-full flex-col gap-1 border-b border-border bg-bg p-4",
                "md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0",
                isMenuOpen ? "flex" : "hidden",
              )}
            >
              {NAV_LINKS.map(({ href, label }) => {
                const isActive = isActiveRoute(pathname, href);

                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "transition-tint relative block rounded-control px-3 py-2 text-label tracking-wide",
                        isActive
                          ? "text-brand"
                          : "text-text-muted hover:text-text",
                      )}
                    >
                      {/* The active-route "stem" is scoped to this inner
                          span, NOT to the link box. The link is `block` so the
                          whole row is a tap target, which on the mobile
                          disclosure panel means it spans the full panel width
                          — so a rule positioned against the link read as a
                          bottom border on the menu item rather than as an
                          underline on the word. Anchoring it to an
                          inline-block wrapper around the label makes it
                          exactly as wide as the text at every breakpoint. */}
                      <span className="relative inline-block">
                        {label}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "transition-tint absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-brand",
                            isActive ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <ThemeToggle />

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={isMenuOpen}
            aria-controls={menuId}
            aria-label="Navigation menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="transition-tint inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-text-muted hover:border-border-strong hover:text-brand md:hidden"
          >
            {isMenuOpen ? (
              <X aria-hidden="true" className="size-4" />
            ) : (
              <Menu aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
