import { useState, type FormEvent } from "react";
import {
  type GeofenceHazardAlert,
  type HazardSeverity,
  INVITES_HOST_TYPE_META,
  type KycStatus,
  type KycSubmission
} from "@nepal-in-motion/shared";

interface AdminPanelViewProps {
  kycSubmissions: KycSubmission[];
  alerts: GeofenceHazardAlert[];
  onUpdateKycStatus: (id: string, status: KycStatus) => void;
  onAddGeofenceAlert: (alert: GeofenceHazardAlert) => void;
  onToggleGeofenceAlert: (id: string) => void;
}

export function AdminPanelView({
  kycSubmissions,
  alerts,
  onUpdateKycStatus,
  onAddGeofenceAlert,
  onToggleGeofenceAlert
}: AdminPanelViewProps) {
  const [titleEn, setTitleEn] = useState("");
  const [district, setDistrict] = useState("Kathmandu");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<HazardSeverity>("warning");
  const [radiusKm, setRadiusKm] = useState("5");

  const handleCreateAlert = (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !description.trim()) return;
    onAddGeofenceAlert({
      id: `geo-${Date.now()}`,
      title: { en: titleEn.trim(), ne: titleEn.trim() },
      description: description.trim(),
      severity,
      center: [27.71065, 85.35035],
      radiusMeters: Math.max(500, (Number.parseFloat(radiusKm) || 5) * 1000),
      affectedDistrict: district,
      active: true,
      createdAt: new Date().toISOString()
    });
    setTitleEn("");
    setDescription("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="ni-hero">
        <span className="ni-pill ni-pill-crimson" style={{ alignSelf: "flex-start" }}>
          Platform Operations · KYC & Geofence Safety
        </span>
        <h1>Admin KYC Review & Geofenced Safety Dispatch</h1>
        <p style={{ margin: 0, color: "var(--color-ink-muted)" }}>
          Review host Citizenship/PAN/KYB submissions to issue progressive trust
          tags, and publish regional geofenced hazard advisories for weather,
          road blockages, or crowd safety.
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "18px"
        }}
      >
        {/* KYC Review Queue */}
        <section className="ni-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2>Host KYC / KYB Queue ({kycSubmissions.length})</h2>
          {kycSubmissions.map((sub) => (
            <div
              key={sub.id}
              data-testid={`kyc-row-${sub.id}`}
              style={{
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border)",
                background: "var(--color-bg-parchment)",
                display: "flex",
                flexDirection: "column",
                gap: "6px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", alignItems: "center" }}>
                <strong>{sub.hostName}</strong>
                <span
                  className={`ni-pill ${
                    sub.status === "approved"
                      ? "ni-pill-forest"
                      : sub.status === "rejected"
                        ? "ni-pill-crimson"
                        : "ni-pill-gold"
                  }`}
                >
                  {sub.status.toUpperCase()}
                </span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--color-ink-muted)" }}>
                {INVITES_HOST_TYPE_META[sub.profileType]?.label.en ??
                  sub.profileType.toUpperCase()}{" "}
                · {sub.district} · Doc: {sub.documentType} · PAN:{" "}
                {sub.panNumber}
              </div>
              {sub.notes ? (
                <div style={{ fontSize: "0.78rem", color: "var(--color-ink-subtle)" }}>
                  {sub.notes}
                </div>
              ) : null}
              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button
                  type="button"
                  className="ni-btn ni-btn-teal"
                  onClick={() => onUpdateKycStatus(sub.id, "approved")}
                >
                  Approve & Issue Badge
                </button>
                <button
                  type="button"
                  className="ni-btn"
                  onClick={() => onUpdateKycStatus(sub.id, "rejected")}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Geofenced Safety Alerts */}
        <section className="ni-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2>Geofenced Hazard Alerts ({alerts.length})</h2>
          <form onSubmit={handleCreateAlert} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <input
              className="ni-input"
              required
              placeholder="Alert title (e.g. Bagmati Monsoon Water Rise)"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
              <input
                className="ni-input"
                placeholder="District"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
              <select
                className="ni-select"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
              >
                <option value="advisory">Advisory</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </select>
              <input
                className="ni-input"
                type="number"
                min={1}
                placeholder="Radius km"
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
              />
            </div>
            <textarea
              className="ni-textarea"
              rows={2}
              required
              placeholder="Safety protocol / cancellation advisory for attendees..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button type="submit" className="ni-btn ni-btn-primary">
              Broadcast Geofenced Alert
            </button>
          </form>

          {alerts.map((al) => (
            <div
              key={al.id}
              style={{
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px"
              }}
            >
              <div>
                <strong style={{ fontSize: "0.86rem" }}>
                  [{al.severity.toUpperCase()}] {al.title.en}
                </strong>
                <div style={{ fontSize: "0.78rem", color: "var(--color-ink-muted)" }}>
                  {al.affectedDistrict} · {(al.radiusMeters / 1000).toFixed(1)} km
                  radius
                </div>
              </div>
              <button
                type="button"
                className="ni-btn"
                onClick={() => onToggleGeofenceAlert(al.id)}
              >
                {al.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
