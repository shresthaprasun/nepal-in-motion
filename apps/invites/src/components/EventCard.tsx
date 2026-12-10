import {
  EVENT_CATEGORIES,
  getSeatsRemaining,
  TRUST_TAG_META,
  type EventListing,
  type GeofenceHazardAlert,
  type PlatformLocale
} from "@nepal-in-motion/shared";

interface EventCardProps {
  event: EventListing;
  locale: PlatformLocale;
  walkAppUrl: string;
  matchingAlert?: GeofenceHazardAlert;
  onReserve: (event: EventListing) => void;
  onJoinWaitlist: (eventId: string) => void;
}

export function EventCard({
  event,
  locale,
  walkAppUrl,
  matchingAlert,
  onReserve,
  onJoinWaitlist
}: EventCardProps) {
  const remaining = getSeatsRemaining(event);
  const isFull = remaining === 0;
  const catMeta = EVENT_CATEGORIES.find((c) => c.id === event.category);

  return (
    <article
      className="ni-card"
      data-testid={`event-card-${event.id}`}
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: "12px"
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap"
          }}
        >
          <span className="ni-pill">
            {catMeta?.label[locale] ?? event.category}
          </span>
          <span
            className={`ni-pill ${isFull ? "ni-pill-crimson" : "ni-pill-teal"}`}
          >
            {isFull
              ? `Waitlist (${event.waitlistCount})`
              : `${remaining} / ${event.capacity} seats left`}
          </span>
        </div>

        <h2 style={{ fontSize: "1.15rem" }}>{event.title[locale]}</h2>
        <p
          style={{
            margin: 0,
            fontSize: "0.86rem",
            color: "var(--color-ink-muted)"
          }}
        >
          {event.subtitle[locale]}
        </p>

        <div
          style={{
            fontSize: "0.8rem",
            color: "var(--color-ink-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "2px"
          }}
        >
          <span>
            {event.venueName} · <strong>{event.district}</strong>
          </span>
          <span>
            {locale === "ne"
              ? event.dateBs
              : `${event.dateAd} (${event.dateBs})`}{" "}
            · {event.startTime} · {event.durationLabel}
          </span>
          <span>
            Host: <strong>{event.host.name}</strong> ({event.host.rating}★ ·{" "}
            {event.host.completedEvents} events)
          </span>
        </div>

        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
          {event.trustTags.map((tagId) => (
            <span
              key={tagId}
              className={`ni-pill ${
                tagId === "emergency_ready"
                  ? "ni-pill-crimson"
                  : tagId === "eco_local_certified"
                    ? "ni-pill-forest"
                    : "ni-pill-gold"
              }`}
              title={TRUST_TAG_META[tagId].description}
            >
              {TRUST_TAG_META[tagId].label[locale]}
            </span>
          ))}
        </div>

        {matchingAlert ? (
          <div
            style={{
              fontSize: "0.76rem",
              padding: "6px 8px",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-gold-soft)",
              color: "#7a4902",
              fontWeight: 700
            }}
          >
            Safety Advisory active in area: {matchingAlert.title[locale]}
          </div>
        ) : null}
      </div>

      <div
        style={{
          borderTop: "1px solid var(--color-border)",
          paddingTop: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap"
        }}
      >
        <div>
          <strong style={{ fontSize: "1.05rem" }}>
            NPR {event.priceNpr.toLocaleString()}
          </strong>
          <span
            style={{
              fontSize: "0.78rem",
              color: "var(--color-ink-subtle)",
              marginLeft: "6px"
            }}
          >
            (${event.priceUsd} USD)
          </span>
        </div>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {event.linkedWalkSiteId ? (
            <a
              className="ni-btn ni-btn-teal"
              href={`${walkAppUrl}/${event.linkedWalkSiteId}`}
              target="_blank"
              rel="noreferrer"
            >
              Audio Walk
            </a>
          ) : null}
          {isFull ? (
            <button
              type="button"
              className="ni-btn"
              onClick={() => onJoinWaitlist(event.id)}
            >
              Join Waitlist (15m)
            </button>
          ) : (
            <button
              type="button"
              className="ni-btn ni-btn-primary"
              data-testid={`book-event-${event.id}`}
              onClick={() => onReserve(event)}
            >
              {locale === "ne" ? "सिट बुक गर्नुहोस्" : "Reserve Seat"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
