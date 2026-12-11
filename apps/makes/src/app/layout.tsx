import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "@nepal-in-motion/shared/styles/pillar-shell.css";
import "../styles/makes.css";

export const metadata: Metadata = {
  title: "Nepal Makes — Showcase of Goods & Makers Crafted in Nepal",
  description:
    "Discover authentic goods, artisan crafts, heritage foods, sustainable textiles, and independent makers and companies built in Nepal."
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
