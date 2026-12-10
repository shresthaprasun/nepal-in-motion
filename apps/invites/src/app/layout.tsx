import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "../styles/platform.css";

export const metadata: Metadata = {
  title: "Nepal Invites — Verified Local Experiences, Ticketing & Safety",
  description:
    "Localized experience discovery, progressive host KYC trust, offline QR passes, and geofenced safety across Nepal."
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
