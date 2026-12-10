import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "../styles/global.css";
import { PwaBootstrap } from "../components/PwaBootstrap";

export const metadata: Metadata = {
  title: "nepal-invites/walks — Living Heritage Audio Walks",
  description:
    "Self-guided 2.5D illustrated maps, etiquette guidance, and offline audio walks for Nepal's living heritage sites.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/favicon.svg",
    apple: "/icons/icon-192.png"
  }
};

export const viewport: Viewport = {
  themeColor: "#9E2A2B"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <PwaBootstrap />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
