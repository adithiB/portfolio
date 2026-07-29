import type { Metadata } from "next";

import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { fontVariables } from "@/lib/fonts";
import { MAIN_CONTENT_ID } from "@/lib/site";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Adithi Balaji — Frontend / Platform Engineer",
    template: "%s · Adithi Balaji",
  },
  description:
    "Frontend / Platform Engineer working in Module Federation, AI-integrated systems, and AWS.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /**
     * suppressHydrationWarning is required and is not a bug workaround:
     * next-themes injects a blocking inline script that sets `data-theme` on
     * <html> before first paint (this is what prevents a light-theme flash for
     * a returning dark-theme visitor). That intentionally makes the client
     * markup differ from the server markup on this one element.
     */
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <SmoothScroll>
            {/* Exactly one landmark set for the whole site (spec §14): the skip
                link, one <header> containing the only <nav>, one <main>. Pages
                render section content only — they must not add their own. */}
            <SkipLink />
            <SiteHeader />
            {/* tabIndex={-1} so the skip link can actually move focus here.
                Without it some browsers scroll to the anchor but leave focus in
                the header, and the next Tab lands back on the nav. */}
            <main id={MAIN_CONTENT_ID} tabIndex={-1}>
              {children}
            </main>
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
