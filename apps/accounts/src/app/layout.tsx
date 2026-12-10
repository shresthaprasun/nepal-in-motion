import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-in-motion/shared/styles/tokens.css";
import "../styles/accounts.css";

export const metadata: Metadata = {
  title: "Nepal in Motion Accounts — Passwordless Sign In",
  description:
    "Sign in once across Nepal in Motion (Invites, Walks, Makes, Competes, Invests, Innovates) with Google, Facebook, Passkeys, or Email OTP. Zero passwords stored."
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
