import { useMemo, useState } from "react";
import {
  EVENT_CATEGORIES,
  isPointInsideGeofence,
  TRUST_TAG_META,
  type EmergencyContact,
  type EventCategoryId,
  type EventListing,
  type GeofenceHazardAlert,
  type PaymentGateway,
  type PlatformLocale,
  type TrustTagId
} from "@nepal-in-motion/shared";
import { BookingCheckoutModal } from "./BookingCheckoutModal";
import { EventCard } from "./EventCard";
import { OfflinePassModal } from "./OfflinePassModal";

interface DiscoveryViewProps {
  locale: PlatformLocale;
  events: EventListing[];
  alerts: GeofenceHazardAlert[];
  walkAppUrl: string;
  onBookSeat: (
    eventId: string,
    gateway: PaymentGateway,
    emergencyContact?: EmergencyContact
  ) => void;
  onJoinWaitlist: (eventId: string) => void;
}

export function DiscoveryView({
  locale,
  events,
  alerts,
  walkAppUrl,
  onBookSeat,
  onJoinWaitlist
}: DiscoveryViewProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    EventCategoryId | "all"
  >("all");
  const [selectedTrustTag, setSelectedTrustTag] = useState<TrustTagId | "all">(
    "all"
  );
  const [bookingEvent, setBookingEvent] = useState<EventListing | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<{
    event: EventListing;
    passCode: string;
    gateway: PaymentGateway;
    emergencyContact?: EmergencyContact;
  } | null>(null);

  const activeAlerts = useMemo(() => alerts.filter((a) => a.active), [alerts]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((evt) => {
      if (selectedCategory !== "all" && evt.category !== selectedCategory) {
        return false;
      }
      if (
        selectedTrustTag !== "all" &&
        !evt.trustTags.includes(selectedTrustTag)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        evt.title.en.toLowerCase().includes(q) ||
        evt.title.ne.toLowerCase().includes(q) ||
        evt.district.toLowerCase().includes(q) ||
        evt.venueName.toLowerCase().includes(q) ||
        evt.host.name.toLowerCase().includes(q)
      );
    });
  }, [events, query, selectedCategory, selectedTrustTag]);

  const handleConfirmBooking = (
    gateway: PaymentGateway,
    emergencyContact?: EmergencyContact
  ) => {
    if (!bookingEvent) return;
    onBookSeat(bookingEvent.id, gateway, emergencyContact);
    const passCode = `NI-${bookingEvent.slug
      .slice(0, 6)
      .toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setConfirmedPass({
      event: bookingEvent,
      passCode,
      gateway,
      emergencyContact
    });
    setBookingEvent(null);
  };

  return (
    <>
      <section className="ni-hero">
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <span className="ni-pill ni-pill-teal">
            {locale === "ne" ? "अफलाइन डिजिटल पास" : "Offline-First QR Passes"}
          </span>
          <span className="ni-pill ni-pill-forest">
            {locale === "ne" ? "प्रमाणित आयोजक" : "Progressive KYC Trust"}
          </span>
          <span className="ni-pill ni-pill-crimson">
            {locale === "ne" ? "SOS र जियोफेन्स सुरक्षा" : "SOS & Geofenced Safety"}
          </span>
        </div>
        <h1 style={{ fontSize: "clamp(1.6rem, 3vw, 2.3rem)" }}>
          {locale === "ne"
            ? "नेपालका प्रामाणिक स्थानीय अनुभवहरू पत्ता लगाउनुहोस्"
            : "Authentic Local Experiences Across Nepal — Backed by Trust & Safety"}
        </h1>
        <p style={{ margin: 0, color: "var(--color-ink-muted)", maxWidth: "70ch" }}>
          {locale === "ne"
            ? "प्रमाणित आयोजकहरूद्वारा सञ्चालित सांस्कृतिक जात्रा, कार्यशाला, होमस्टे, र पदयात्राहरू सुरक्षित ई-सेवा/खल्ती/स्ट्राइप भुक्तानी र अफलाइन पाससहित बुक गर्नुहोस्।"
            : "Discover community-vouched cultural festivals, artisan workshops, food walks, homestays, and licensed Himalayan treks with FCFS ticketing, local wallets (eSewa, Khalti, ConnectIPS) + Stripe, and offline emergency metadata."}
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "10px",
            marginTop: "6px"
          }}
        >
          <input
            type="search"
            className="ni-input"
            placeholder={
              locale === "ne"
                ? "अनुभव, जिल्ला वा आयोजक खोज्नुहोस्..."
                : "Search experiences, districts, or hosts..."
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="ni-select"
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) =>
              setSelectedCategory(e.target.value as EventCategoryId | "all")
            }
          >
            <option value="all">
              {locale === "ne"
                ? "सबै ११ अनुभव श्रेणीहरू"
                : "All 11 Experience Categories"}
            </option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label[locale]}
              </option>
            ))}
          </select>
          <select
            className="ni-select"
            aria-label="Filter by trust tag"
            value={selectedTrustTag}
            onChange={(e) =>
              setSelectedTrustTag(e.target.value as TrustTagId | "all")
            }
          >
            <option value="all">
              {locale === "ne" ? "सबै विश्वास ट्यागहरू" : "All Trust Badges"}
            </option>
            {(Object.keys(TRUST_TAG_META) as TrustTagId[]).map((tagId) => (
              <option key={tagId} value={tagId}>
                {TRUST_TAG_META[tagId].label[locale]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {activeAlerts.length > 0 ? (
        <section
          aria-label="Geofenced safety alerts"
          style={{ display: "flex", flexDirection: "column", gap: "8px" }}
        >
          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              data-testid={`geofence-alert-${alert.id}`}
              style={{
                background:
                  alert.severity === "critical"
                    ? "var(--color-crimson-soft)"
                    : "var(--color-gold-soft)",
                border: `1px solid ${
                  alert.severity === "critical"
                    ? "var(--color-crimson)"
                    : "var(--color-gold)"
                }`,
                borderRadius: "var(--radius-md)",
                padding: "12px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap"
              }}
            >
              <div>
                <strong style={{ color: "var(--color-ink)" }}>
                  [{alert.severity.toUpperCase()} · {alert.affectedDistrict}]{" "}
                  {alert.title[locale]}
                </strong>
                <div
                  style={{ fontSize: "0.84rem", color: "var(--color-ink-muted)" }}
                >
                  {alert.description}
                </div>
              </div>
              <span className="ni-pill ni-pill-crimson">
                Radius {(alert.radiusMeters / 1000).toFixed(0)} km
              </span>
            </div>
          ))}
        </section>
      ) : null}

      <section className="ni-grid" aria-label="Experience listings">
        {filteredEvents.map((evt) => (
          <EventCard
            key={evt.id}
            event={evt}
            locale={locale}
            walkAppUrl={walkAppUrl}
            matchingAlert={activeAlerts.find((a) =>
              isPointInsideGeofence(evt.coords, a)
            )}
            onReserve={setBookingEvent}
            onJoinWaitlist={onJoinWaitlist}
          />
        ))}
      </section>

      {bookingEvent ? (
        <BookingCheckoutModal
          event={bookingEvent}
          locale={locale}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      ) : null}

      {confirmedPass ? (
        <OfflinePassModal
          event={confirmedPass.event}
          passCode={confirmedPass.passCode}
          gateway={confirmedPass.gateway}
          locale={locale}
          emergencyContact={confirmedPass.emergencyContact}
          onClose={() => setConfirmedPass(null)}
        />
      ) : null}
    </>
  );
}
