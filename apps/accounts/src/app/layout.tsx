import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@nepal-invites/shared/styles/tokens.css";
import "../styles/accounts.css";

export const metadata: Metadata = {
  title: "Nepal Invites Accounts — Passwordless Sign In",
  description:
    "Sign in once across Nepal Invites and WalkLikeLocals with Google, Passkeys, or Email Magic Link / 6-digit OTP. Zero passwords stored."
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
