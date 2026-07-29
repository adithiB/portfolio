import type { Metadata } from "next";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { fontVariables } from "@/lib/fonts";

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
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
