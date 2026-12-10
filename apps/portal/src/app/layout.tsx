import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "../styles/portal.css";

export const metadata: Metadata = {
  title: "Nepal in Motion — Invites, Walks, Makes, Competes, Invests & Innovates",
  description:
    "The unified digital ecosystem connecting Nepal's experiences, heritage walks, local makers, competitions, investments, and innovation labs."
};

export const viewport: Viewport = {
  themeColor: "#9E2A2B"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
