import Link from "next/link";
import { TempleIcon } from "../icons";

export function SiteLoadingView() {
  return (
    <main
      className="page-container"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        textAlign: "center"
      }}
    >
      <TempleIcon size={36} style={{ color: "var(--color-crimson)" }} />
      <h1 style={{ fontSize: "1.35rem" }}>Loading Heritage Walk...</h1>
      <p style={{ color: "var(--color-ink-muted)" }}>
        Preparing map tiles, stops, and cultural notes.
      </p>
    </main>
  );
}

export function SiteNotFoundView({
  siteId,
  loadError
}: {
  siteId: string;
  loadError: string | null;
}) {
  return (
    <main className="page-container">
      <div className="card" style={{ maxWidth: "560px", margin: "40px auto" }}>
        <h1 style={{ fontSize: "1.5rem", marginBottom: "8px" }}>
          Heritage Walk Not Found
        </h1>
        <p
          style={{
            color: "var(--color-ink-muted)",
            marginBottom: "18px"
          }}
        >
          {loadError ?? `We could not find an audio walk pack for "${siteId}".`}
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link href="/pashupati" className="btn btn-primary">
            Explore Pashupatinath Walk
          </Link>
          <Link href="/" className="btn btn-secondary">
            Back to Heritage Hub
          </Link>
        </div>
      </div>
    </main>
  );
}
