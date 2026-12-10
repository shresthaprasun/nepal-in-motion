import { useState } from "react";
import {
  calculateRefundQuote,
  EVENT_CATEGORIES,
  type EmergencyContact,
  type EventListing,
  type PaymentGateway,
  type PlatformLocale
} from "@nepal-in-motion/shared";

const GATEWAYS: Array<{ id: PaymentGateway; label: string; currency: string }> = [
  { id: "esewa", label: "eSewa Wallet", currency: "NPR" },
  { id: "khalti", label: "Khalti Wallet", currency: "NPR" },
  { id: "connectips", label: "ConnectIPS Bank", currency: "NPR" },
  { id: "stripe", label: "Stripe Card", currency: "USD" }
];

interface BookingCheckoutModalProps {
  event: EventListing;
  locale: PlatformLocale;
  onClose: () => void;
  onConfirm: (gateway: PaymentGateway, emergencyContact?: EmergencyContact) => void;
}

export function BookingCheckoutModal({
  event,
  locale,
  onClose,
  onConfirm
}: BookingCheckoutModalProps) {
  const [gateway, setGateway] = useState<PaymentGateway>("esewa");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  const categoryMeta = EVENT_CATEGORIES.find((c) => c.id === event.category);
  const requiresEmergency = Boolean(categoryMeta?.requiresEmergencyContact);
  const canConfirm =
    !requiresEmergency || (Boolean(emergencyName.trim()) && Boolean(emergencyPhone.trim()));

  const handleConfirm = () => {
    if (!canConfirm) return;
    const contact =
      emergencyName.trim() && emergencyPhone.trim()
        ? {
            name: emergencyName.trim(),
            relationship: emergencyRelation.trim() || "Family / Friend",
            phone: emergencyPhone.trim()
          }
        : undefined;
    onConfirm(gateway, contact);
  };

  return (
    <div
      className="ni-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="FCFS Booking Checkout"
    >
      <div className="ni-modal">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px"
          }}
        >
          <div>
            <span className="ni-pill ni-pill-gold">
              FCFS Seat Lock · 10:00 min timer
            </span>
            <h3 style={{ marginTop: "6px" }}>{event.title[locale]}</h3>
          </div>
          <button type="button" className="ni-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ fontSize: "0.84rem", color: "var(--color-ink-muted)" }}>
          <strong>Escrow Protection:</strong> Funds held in escrow until 24
          hours after event completion.{" "}
          {calculateRefundQuote(72, "participant").reason}
        </div>

        <div className="ni-field">
          <span>Select Payment Gateway</span>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px"
            }}
          >
            {GATEWAYS.map((gw) => (
              <button
                key={gw.id}
                type="button"
                className={`ni-btn ${gateway === gw.id ? "ni-btn-primary" : ""}`}
                onClick={() => setGateway(gw.id)}
              >
                {gw.label} ({gw.currency})
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: "12px",
            borderRadius: "var(--radius-sm)",
            background: requiresEmergency
              ? "var(--color-crimson-soft)"
              : "var(--color-bg-cream)",
            border: "1px solid var(--color-border-strong)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <strong style={{ fontSize: "0.84rem" }}>
            Emergency Contact{" "}
            {requiresEmergency
              ? "(Mandatory for outdoor/high-risk)"
              : "(Recommended)"}
          </strong>
          <input
            className="ni-input"
            placeholder="Contact full name"
            value={emergencyName}
            onChange={(e) => setEmergencyName(e.target.value)}
          />
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}
          >
            <input
              className="ni-input"
              placeholder="Relationship (e.g. Sister)"
              value={emergencyRelation}
              onChange={(e) => setEmergencyRelation(e.target.value)}
            />
            <input
              className="ni-input"
              placeholder="+977-98XXXXXXXX"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="ni-btn ni-btn-primary"
          disabled={!canConfirm}
          onClick={handleConfirm}
        >
          Confirm &amp; Generate Offline QR Pass (NPR{" "}
          {event.priceNpr.toLocaleString()})
        </button>
      </div>
    </div>
  );
}
