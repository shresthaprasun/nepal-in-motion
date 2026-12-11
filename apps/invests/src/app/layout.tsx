import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "@nepal-in-motion/shared/styles/pillar-shell.css";
import "../styles/invests.css";

export const metadata: Metadata = {
  title: "Nepal Invests — Diaspora & Local Capital for Nepali Founders & SMEs",
  description:
    "Transparent deal discovery connecting Nepali diaspora angels, local syndicates, and impact funds with vetted high-growth ventures in Nepal."
};

export const viewport: Viewport = {
  themeColor: "#2E6F40"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
