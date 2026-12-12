import { useState, type FormEvent } from "react";
import {
  EVENT_CATEGORIES,
  type EventCategoryId,
  type EventListing,
  type HostProfileType,
  INVITES_HOST_TYPE_META,
  INVITES_HOST_TYPES,
  type KycSubmission
} from "@nepal-in-motion/shared";

interface HostPortalViewProps {
  onSubmitKyc: (submission: Omit<KycSubmission, "id" | "submittedAt" | "status">) => void;
  onPublishEvent: (event: EventListing) => void;
}

export function HostPortalView({
  onSubmitKyc,
  onPublishEvent
}: HostPortalViewProps) {
  // KYC/KYB Form state
  const [hostName, setHostName] = useState("");
  const [profileType, setProfileType] = useState<HostProfileType>("individual");
  const [mobileNumber, setMobileNumber] = useState("+977-98");
  const [email, setEmail] = useState("");
  const [district, setDistrict] = useState("Kathmandu");
  const [documentType, setDocumentType] = useState<
    KycSubmission["documentType"]
  >("citizenship");
  const [panNumber, setPanNumber] = useState("");
  const [wardPermitSubmitted, setWardPermitSubmitted] = useState(true);
  const [kycSubmittedMsg, setKycSubmittedMsg] = useState<string | null>(null);

  // Event Publishing Form state
  const [titleEn, setTitleEn] = useState("");
  const [category, setCategory] = useState<EventCategoryId>("heritage_workshops");
  const [venueName, setVenueName] = useState("");
  const [priceNpr, setPriceNpr] = useState("1500");
  const [capacity, setCapacity] = useState("12");
  const [publishedMsg, setPublishedMsg] = useState<string | null>(null);

  const handleKycSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!hostName.trim() || !panNumber.trim()) return;
    onSubmitKyc({
      hostName: hostName.trim(),
      profileType,
      mobileNumber: mobileNumber.trim(),
      email: email.trim() || "host@nepalinvites.com",
      district,
      documentType,
      panNumber: panNumber.trim(),
      wardPermitSubmitted,
      requestedTier: "identity_verified",
      notes: "Submitted via Host Onboarding Portal"
    });
    setKycSubmittedMsg(
      `KYC/KYB application submitted for "${hostName.trim()}". Review it live in the Admin KYC Panel.`
    );
    setHostName("");
    setPanNumber("");
  };

  const handleEventSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !venueName.trim()) return;
    const npr = Math.max(0, Number.parseInt(priceNpr, 10) || 0);
    const cap = Math.max(1, Number.parseInt(capacity, 10) || 10);

    const newEvent: EventListing = {
      id: `evt-host-${Date.now()}`,
      slug: titleEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: { en: titleEn.trim(), ne: titleEn.trim() },
      subtitle: {
        en: "Community-hosted experience published via Nepal Invites Host Portal.",
        ne: "नेपाल इन्भाइट्स आयोजक पोर्टलबाट प्रकाशित अनुभव।"
      },
      category,
      district,
      venueName: venueName.trim(),
      coords: [27.7172, 85.324],
      dateAd: "2026-12-28",
      dateBs: "२०८३ पुष १३",
      startTime: "10:00",
      durationLabel: "3 hrs",
      priceNpr: npr,
      priceUsd: Math.max(1, Math.round(npr / 134)),
      capacity: cap,
      seatsBooked: 0,
      waitlistCount: 0,
      trustTags: ["identity_verified", "eco_local_certified"],
      host: {
        id: "host-self",
        name: hostName.trim() || "Verified Nepal Invites Host",
        profileType,
        tier: "identity_verified",
        rating: 5.0,
        completedEvents: 1,
        wardOrDistrict: district
      },
      gearNotes: ["Carry digital or offline QR pass"],
      itinerary: ["Meet at venue", "Guided community session"],
      wardPermitStatus: wardPermitSubmitted ? "approved" : "pending"
    };

    onPublishEvent(newEvent);
    setPublishedMsg(
      `Published "${newEvent.title.en}"! Switch to Discover to see it live.`
    );
    setTitleEn("");
    setVenueName("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="ni-hero">
        <span className="ni-pill ni-pill-gold" style={{ alignSelf: "flex-start" }}>
          Host Onboarding & Operations SOP
        </span>
        <h1>Host Onboarding, Verification (KYC / KYB) & Payouts</h1>
        <p style={{ margin: 0, color: "var(--color-ink-muted)" }}>
          Complete Individual KYC, Group / Collective verification, or
          Organization KYB to publish paid experiences with automated T+2
          settlements via eSewa, Khalti, or ConnectIPS.
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "18px"
        }}
      >
        {/* KYC/KYB Verification Form */}
        <form className="ni-card" onSubmit={handleKycSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2>1. Host KYC / KYB Verification</h2>
          <div
            data-testid="host-type-requirements"
            style={{
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-bg-parchment)",
              border: "1px solid var(--color-border)",
              fontSize: "0.8rem"
            }}
          >
            <strong style={{ display: "block", marginBottom: "4px" }}>
              {INVITES_HOST_TYPE_META[profileType].label.en} Requirements
            </strong>
            <p style={{ margin: "0 0 6px", color: "var(--color-ink-muted)" }}>
              {INVITES_HOST_TYPE_META[profileType].description}
            </p>
            <ul style={{ margin: 0, paddingLeft: "18px", color: "var(--color-ink-muted)" }}>
              {INVITES_HOST_TYPE_META[profileType].requirements.map((req) => (
                <li key={req}>{req}</li>
              ))}
            </ul>
          </div>
          <label className="ni-field">
            <span>Host, Group, or Organization Name</span>
            <input
              className="ni-input"
              required
              placeholder="e.g. Patan Metalcraft Guild"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
            />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <label className="ni-field">
              <span>Host Type</span>
              <select
                className="ni-select"
                data-testid="host-profile-type-select"
                value={profileType}
                onChange={(e) =>
                  setProfileType(e.target.value as HostProfileType)
                }
              >
                {INVITES_HOST_TYPES.map((typeId) => (
                  <option key={typeId} value={typeId}>
                    {INVITES_HOST_TYPE_META[typeId].label.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="ni-field">
              <span>Primary Document</span>
              <select
                className="ni-select"
                value={documentType}
                onChange={(e) =>
                  setDocumentType(
                    e.target.value as KycSubmission["documentType"]
                  )
                }
              >
                <option value="citizenship">Citizenship (Nagarikta)</option>
                <option value="passport">Passport</option>
                <option value="driving_license">Driving License</option>
                <option value="ocr_pan_vat">OCR + PAN / VAT</option>
              </select>
            </label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <label className="ni-field">
              <span>PAN / VAT Number</span>
              <input
                className="ni-input"
                required
                placeholder="9-digit PAN"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value)}
              />
            </label>
            <label className="ni-field">
              <span>NTC / Ncell Mobile (OTP)</span>
              <input
                className="ni-input"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
              />
            </label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <label className="ni-field">
              <span>Business Email</span>
              <input
                className="ni-input"
                type="email"
                placeholder="host@example.np"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="ni-field">
              <span>District</span>
              <input
                className="ni-input"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </label>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem" }}>
            <input
              type="checkbox"
              checked={wardPermitSubmitted}
              onChange={(e) => setWardPermitSubmitted(e.target.checked)}
            />
            Ward Office Sipharis / municipal compliance confirmed (10 PM curfew)
          </label>
          <button type="submit" className="ni-btn ni-btn-primary">
            Submit for Admin KYC Review
          </button>
          {kycSubmittedMsg ? (
            <div className="ni-pill ni-pill-forest">{kycSubmittedMsg}</div>
          ) : null}
        </form>

        {/* Publish Experience Form */}
        <form className="ni-card" onSubmit={handleEventSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <h2>2. Publish New Experience Listing</h2>
          <label className="ni-field">
            <span>Experience Title</span>
            <input
              className="ni-input"
              required
              placeholder="e.g. Bungamati Woodcarving Afternoon"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
            />
          </label>
          <label className="ni-field">
            <span>Event Category (11 Platform Categories)</span>
            <select
              className="ni-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategoryId)}
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label.en} ({c.riskLevel} risk)
                </option>
              ))}
            </select>
          </label>
          <label className="ni-field">
            <span>Venue & Meeting Point</span>
            <input
              className="ni-input"
              required
              placeholder="e.g. Rato Machhindranath Courtyard, Bungamati"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
            />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <label className="ni-field">
              <span>Ticket Price (NPR)</span>
              <input
                className="ni-input"
                type="number"
                min={0}
                value={priceNpr}
                onChange={(e) => setPriceNpr(e.target.value)}
              />
            </label>
            <label className="ni-field">
              <span>Max Seat Capacity (FCFS)</span>
              <input
                className="ni-input"
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </label>
          </div>
          <div
            style={{
              padding: "10px",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-bg-cream)",
              fontSize: "0.8rem",
              color: "var(--color-ink-muted)"
            }}
          >
            <strong>Settlement Terms:</strong> T+2 clearance to eSewa, Khalti,
            or ConnectIPS after event completion; applicable TDS withheld per
            Nepal Income Tax Act.
          </div>
          <button type="submit" className="ni-btn ni-btn-teal">
            Publish to Discovery Portal
          </button>
          {publishedMsg ? (
            <div className="ni-pill ni-pill-teal">{publishedMsg}</div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
