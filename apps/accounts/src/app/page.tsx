import { Suspense } from "react";
import { AccountsPortal } from "../components/AccountsPortal";

export default function AccountsHomePage() {
  return (
    <Suspense
      fallback={
        <main className="accounts-shell">
          <div className="accounts-card">
            <p className="accounts-muted">Loading Nepal Invites Account...</p>
          </div>
        </main>
      }
    >
      <AccountsPortal />
    </Suspense>
  );
}
