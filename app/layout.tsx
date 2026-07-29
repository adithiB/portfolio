import type { Metadata } from "next";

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
    <html lang="en" className={fontVariables}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
