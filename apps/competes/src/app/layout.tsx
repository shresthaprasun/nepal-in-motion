import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "@nepal-in-motion/shared/styles/pillar-shell.css";
import "../styles/competes.css";

export const metadata: Metadata = {
  title: "Nepal Competes — Trail Races, Hackathons, Esports & National Challenges",
  description:
    "Unified registration, verified leaderboards, and transparent prize pools for Himalayan ultra-trails, civic hackathons, and youth tournaments."
};

export const viewport: Viewport = {
  themeColor: "#7C3AED"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
