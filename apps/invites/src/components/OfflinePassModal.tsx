import {
  NEPAL_EMERGENCY_NUMBERS,
  type EmergencyContact,
  type EventListing,
  type PaymentGateway,
  type PlatformLocale
} from "@nepal-in-motion/shared";

interface OfflinePassModalProps {
  event: EventListing;
  passCode: string;
  gateway: PaymentGateway;
  locale: PlatformLocale;
  emergencyContact?: EmergencyContact;
  onClose: () => void;
}

export function OfflinePassModal({
  event,
  passCode,
  gateway,
  locale,
  emergencyContact,
  onClose
}: OfflinePassModalProps) {
  return (
    <div
      className="ni-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Digital Pass"
    >
      <div className="ni-modal">
        <span className="ni-pill ni-pill-forest">
          Booking Confirmed · Offline Pass Ready
        </span>
        <h3>{event.title[locale]}</h3>
        <div
          style={{
            padding: "14px",
            borderRadius: "var(--radius-md)",
            border: "1.5px dashed var(--color-teal)",
            background: "var(--color-teal-soft)",
            display: "flex",
            flexDirection: "column",
            gap: "4px"
          }}
        >
          <strong>Cryptographic Offline Pass ID: {passCode}</strong>
          <span style={{ fontSize: "0.82rem" }}>
            Paid via {gateway.toUpperCase()} · Venue: {event.venueName}
          </span>
          <span style={{ fontSize: "0.82rem" }}>
            Date: {event.dateAd} ({event.dateBs}) · {event.startTime}
          </span>
        </div>

        <div
          style={{
            padding: "12px",
            borderRadius: "var(--radius-md)",
            background: "var(--color-crimson-soft)",
            border: "1px solid var(--color-crimson)",
            display: "flex",
            flexDirection: "column",
            gap: "6px"
          }}
        >
          <strong style={{ color: "var(--color-crimson-dark)" }}>
            Offline Emergency Info Card
          </strong>
          {emergencyContact ? (
            <div style={{ fontSize: "0.82rem" }}>
              Primary Contact: <strong>{emergencyContact.name}</strong> (
              {emergencyContact.relationship}) · {emergencyContact.phone}
            </div>
          ) : null}
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {NEPAL_EMERGENCY_NUMBERS.map((em) => (
              <span key={em.id} className="ni-pill">
                {em.label[locale]}: <strong>{em.number}</strong>
              </span>
            ))}
          </div>
        </div>

        <button type="button" className="ni-btn ni-btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
