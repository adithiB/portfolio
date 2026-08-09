import type { Metadata } from "next";

import { ChatWidget } from "@/components/chat/chat-widget";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollSentinel } from "@/components/layout/scroll-sentinel";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { fontVariables } from "@/lib/fonts";
import { MAIN_CONTENT_ID } from "@/lib/site";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Adithi Balaji - Frontend / Platform Engineer",
    template: "%s · Adithi Balaji",
  },
  description:
    "Frontend / Platform Engineer working in Module Federation and AI-integrated systems.",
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
            {/* The site's one landmark set (spec §14): skip link, <header>,
                <main>, <footer>. Pages render section content only - they must
                not add their own. The two <nav> landmarks are distinctly
                labelled ("Primary" / "Contact"), which is what keeps them
                individually addressable to a screen reader. */}
            <SkipLink />
            <ScrollSentinel />
            <SiteHeader />
            {/* tabIndex={-1} so the skip link can actually move focus here.
                Without it some browsers scroll to the anchor but leave focus in
                the header, and the next Tab lands back on the nav. */}
            <main id={MAIN_CONTENT_ID} tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
            <ChatWidget />
          </SmoothScroll>
        </ThemeProvider>
      </body>
    </html>
  );
}
