import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "@nepal-in-motion/shared/styles/pillar-shell.css";
import "../styles/innovates.css";

export const metadata: Metadata = {
  title: "Nepal Innovates — Open R&D, Civic Tech & Himalayan Climate Labs",
  description:
    "Collaborative hub for open-source Nepali software, low-power mountain telemetry, agri-tech pilots, and research fellowships."
};

export const viewport: Viewport = {
  themeColor: "#0F766E"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
