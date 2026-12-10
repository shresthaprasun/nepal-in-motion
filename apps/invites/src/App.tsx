"use client";

import { useCallback, useEffect, useState } from "react";
import { AccountBadge } from "@nepal-in-motion/auth";
import {
  NEPAL_EMERGENCY_NUMBERS,
  type EmergencyContact,
  type EventListing,
  type GeofenceHazardAlert,
  type KycStatus,
  type KycSubmission,
  type PaymentGateway,
  type PlatformLocale
} from "@nepal-in-motion/shared";
import { AdminPanelView } from "./components/AdminPanelView";
import { DiscoveryView } from "./components/DiscoveryView";
import { HostPortalView } from "./components/HostPortalView";
import {
  INITIAL_EVENTS,
  INITIAL_GEOFENCE_ALERTS,
  INITIAL_KYC_SUBMISSIONS
} from "./data/seedData";

type ActiveTab = "discover" | "host" | "admin";

const PORTAL_APP_URL =
  process.env.NEXT_PUBLIC_PORTAL_URL ?? "http://localhost:5170";
const WALKS_APP_URL =
  process.env.NEXT_PUBLIC_WALKS_APP_URL ??
  process.env.NEXT_PUBLIC_WALK_APP_URL ??
  "http://localhost:5173";
const MAKES_APP_URL =
  process.env.NEXT_PUBLIC_MAKES_APP_URL ?? "http://localhost:5176";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [locale, setLocale] = useState<PlatformLocale>("en");
  const [events, setEvents] = useState<EventListing[]>(INITIAL_EVENTS);
  const [kycSubmissions, setKycSubmissions] = useState<KycSubmission[]>(
    INITIAL_KYC_SUBMISSIONS
  );
  const [alerts, setAlerts] = useState<GeofenceHazardAlert[]>(
    INITIAL_GEOFENCE_ALERTS
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshFromServer = useCallback(async () => {
    try {
      const res = await fetch("/api/platform");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.events)) setEvents(data.events);
      if (Array.isArray(data.kycSubmissions)) {
        setKycSubmissions(data.kycSubmissions);
      }
      if (Array.isArray(data.alerts)) setAlerts(data.alerts);
    } catch {
      // Keep current local state if offline
    }
  }, []);

  useEffect(() => {
    void refreshFromServer();
  }, [refreshFromServer]);

  const syncMutation = useCallback(
    async (url: string, method: "POST" | "PATCH", body: unknown, label: string) => {
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        setSyncError(null);
      } catch {
        setSyncError(`Could not sync ${label} with server — restored latest state.`);
        await refreshFromServer();
      }
    },
    [refreshFromServer]
  );

  const handleBookSeat = (
    eventId: string,
    _gateway: PaymentGateway,
    _emergencyContact?: EmergencyContact
  ) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId && evt.seatsBooked < evt.capacity
          ? { ...evt, seatsBooked: evt.seatsBooked + 1 }
          : evt
      )
    );
    void syncMutation("/api/events", "PATCH", { action: "book", eventId }, "seat booking");
  };

  const handleJoinWaitlist = (eventId: string) => {
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? { ...evt, waitlistCount: evt.waitlistCount + 1 }
          : evt
      )
    );
    void syncMutation("/api/events", "PATCH", { action: "waitlist", eventId }, "waitlist");
  };

  const handleSubmitKyc = (
    submission: Omit<KycSubmission, "id" | "submittedAt" | "status">
  ) => {
    const record: KycSubmission = {
      ...submission,
      id: `kyc-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: "pending"
    };
    setKycSubmissions((prev) => [record, ...prev]);
    void syncMutation("/api/kyc", "POST", record, "KYC submission");
  };

  const handleUpdateKycStatus = (id: string, status: KycStatus) => {
    setKycSubmissions((prev) =>
      prev.map((sub) => (sub.id === id ? { ...sub, status } : sub))
    );
    void syncMutation("/api/kyc", "PATCH", { id, status }, "KYC review");
  };

  const handlePublishEvent = (newEvent: EventListing) => {
    setEvents((prev) => [newEvent, ...prev]);
    void syncMutation("/api/events", "POST", newEvent, "event listing");
  };

  const handleAddGeofenceAlert = (alert: GeofenceHazardAlert) => {
    setAlerts((prev) => [alert, ...prev]);
    void syncMutation("/api/alerts", "POST", alert, "safety alert");
  };

  const handleToggleGeofenceAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((al) => (al.id === id ? { ...al, active: !al.active } : al))
    );
    void syncMutation("/api/alerts", "PATCH", { id }, "safety alert toggle");
  };

  return (
    <div className="ni-shell">
      <header className="ni-topbar">
        <div className="ni-topbar-inner">
          <button
            type="button"
            className="ni-brand"
            onClick={() => setActiveTab("discover")}
            style={{ border: "none", background: "transparent", padding: 0, textAlign: "left" }}
          >
            <span className="ni-brand-mark" aria-hidden="true">
              NI
            </span>
            <span>
              <strong style={{ display: "block", fontSize: "1rem" }}>
                Nepal Invites
              </strong>
              <span
                style={{
                  fontSize: "0.72rem",
                  color: "var(--color-ink-subtle)"
                }}
              >
                {locale === "ne"
                  ? "अनुभव, टिकटिङ र सुरक्षा प्लेटफर्म"
                  : "Experiences · Ticketing · Safety"}
              </span>
            </span>
          </button>

          <nav className="ni-nav" aria-label="Primary platform navigation">
            <button
              type="button"
              className={`ni-nav-btn ${activeTab === "discover" ? "active" : ""}`}
              onClick={() => setActiveTab("discover")}
            >
              {locale === "ne" ? "खोज्नुहोस्" : "Discover"}
            </button>
            <button
              type="button"
              className={`ni-nav-btn ${activeTab === "host" ? "active" : ""}`}
              onClick={() => setActiveTab("host")}
            >
              {locale === "ne" ? "आयोजक पोर्टल" : "Host Portal"}
            </button>
            <button
              type="button"
              className={`ni-nav-btn ${activeTab === "admin" ? "active" : ""}`}
              onClick={() => setActiveTab("admin")}
            >
              {locale === "ne" ? "एडमिन KYC" : "Admin KYC & Safety"}
            </button>
            <a
              className="ni-nav-btn"
              href={PORTAL_APP_URL}
            >
              Nepal in Motion
            </a>
            <a
              className="ni-nav-btn ni-nav-link-walk"
              href={`${WALKS_APP_URL}/pashupati`}
              target="_blank"
              rel="noreferrer"
            >
              Nepal Walks →
            </a>
            <a
              className="ni-nav-btn"
              href={MAKES_APP_URL}
              target="_blank"
              rel="noreferrer"
            >
              Nepal Makes →
            </a>
            <button
              type="button"
              className="ni-nav-btn"
              aria-label="Toggle language"
              onClick={() => setLocale((prev) => (prev === "en" ? "ne" : "en"))}
            >
              {locale === "en" ? "नेपाली" : "English"}
            </button>
            <AccountBadge />
          </nav>
        </div>
      </header>

      <main className="ni-main">
        {syncError ? (
          <div
            role="alert"
            style={{
              padding: "10px 14px",
              borderRadius: "var(--radius-sm)",
              background: "var(--color-crimson-soft)",
              border: "1px solid var(--color-crimson)",
              color: "var(--color-crimson-dark)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.85rem",
              fontWeight: 600
            }}
          >
            <span>{syncError}</span>
            <button
              type="button"
              className="ni-btn"
              onClick={() => setSyncError(null)}
            >
              Dismiss
            </button>
          </div>
        ) : null}
        {activeTab === "discover" ? (
          <DiscoveryView
            locale={locale}
            events={events}
            alerts={alerts}
            walkAppUrl={WALKS_APP_URL}
            onBookSeat={handleBookSeat}
            onJoinWaitlist={handleJoinWaitlist}
          />
        ) : activeTab === "host" ? (
          <HostPortalView
            onSubmitKyc={handleSubmitKyc}
            onPublishEvent={handlePublishEvent}
          />
        ) : (
          <AdminPanelView
            kycSubmissions={kycSubmissions}
            alerts={alerts}
            onUpdateKycStatus={handleUpdateKycStatus}
            onAddGeofenceAlert={handleAddGeofenceAlert}
            onToggleGeofenceAlert={handleToggleGeofenceAlert}
          />
        )}
      </main>

      <footer className="ni-footer">
        <div className="ni-footer-inner">
          <span>
            <strong>Nepal Invites</strong> · Progressive Trust, Offline Passes &
            Local Safety
          </span>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {NEPAL_EMERGENCY_NUMBERS.map((n) => (
              <span key={n.id}>
                {n.label[locale]}: <strong>{n.number}</strong>
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
