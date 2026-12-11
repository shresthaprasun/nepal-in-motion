import {
  createGlobalStore,
  type EventListing,
  type GeofenceHazardAlert,
  type KycStatus,
  type KycSubmission,
  listEcosystemRecordsByPillar,
  upsertEcosystemRecord
} from "@nepal-in-motion/shared";
import {
  INITIAL_EVENTS,
  INITIAL_GEOFENCE_ALERTS,
  INITIAL_KYC_SUBMISSIONS
} from "../data/seedData";

export interface PlatformSnapshot {
  events: EventListing[];
  kycSubmissions: KycSubmission[];
  alerts: GeofenceHazardAlert[];
}

interface StoreState {
  events: EventListing[];
  kycSubmissions: KycSubmission[];
  alerts: GeofenceHazardAlert[];
}

const getStore = createGlobalStore<StoreState>(
  "__nepalInvitesPlatformStore",
  () => ({
    events: structuredClone(INITIAL_EVENTS),
    kycSubmissions: structuredClone(INITIAL_KYC_SUBMISSIONS),
    alerts: structuredClone(INITIAL_GEOFENCE_ALERTS)
  })
);

function mergeById<T extends { id: string }>(primary: T[], fallback: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of [...primary, ...fallback]) {
    if (!seen.has(row.id)) {
      seen.add(row.id);
      out.push(row);
    }
  }
  return out;
}

export async function getPlatformSnapshot(): Promise<PlatformSnapshot> {
  const s = getStore();
  const rows = await listEcosystemRecordsByPillar("invites");
  if (!rows) {
    return {
      events: s.events,
      kycSubmissions: s.kycSubmissions,
      alerts: s.alerts
    };
  }

  const dbEvents = rows
    .filter((r) => r.kind === "event" && r.payload)
    .map((r) => r.payload as EventListing);
  const dbKyc = rows
    .filter((r) => r.kind === "kyc" && r.payload)
    .map((r) => r.payload as KycSubmission);
  const dbAlerts = rows
    .filter((r) => r.kind === "alert" && r.payload)
    .map((r) => r.payload as GeofenceHazardAlert);

  return {
    events: mergeById(dbEvents, s.events),
    kycSubmissions: mergeById(dbKyc, s.kycSubmissions),
    alerts: mergeById(dbAlerts, s.alerts)
  };
}

export async function publishEventInStore(
  event: EventListing
): Promise<EventListing> {
  const s = getStore();
  s.events = [event, ...s.events];
  await upsertEcosystemRecord("invites", "event", event);
  return event;
}

export async function bookSeatInStore(
  eventId: string
): Promise<EventListing | null> {
  const s = getStore();
  const target = s.events.find((e) => e.id === eventId);
  if (!target || target.seatsBooked >= target.capacity) return null;
  target.seatsBooked += 1;
  await upsertEcosystemRecord("invites", "event", target);
  return target;
}

export async function joinWaitlistInStore(
  eventId: string
): Promise<EventListing | null> {
  const s = getStore();
  const target = s.events.find((e) => e.id === eventId);
  if (!target) return null;
  target.waitlistCount += 1;
  await upsertEcosystemRecord("invites", "event", target);
  return target;
}

export async function submitKycInStore(
  submission: KycSubmission
): Promise<KycSubmission> {
  const s = getStore();
  s.kycSubmissions = [submission, ...s.kycSubmissions];
  await upsertEcosystemRecord("invites", "kyc", submission);
  return submission;
}

export async function updateKycStatusInStore(
  id: string,
  status: KycStatus
): Promise<KycSubmission | null> {
  const s = getStore();
  const target = s.kycSubmissions.find((k) => k.id === id);
  if (!target) return null;
  target.status = status;
  await upsertEcosystemRecord("invites", "kyc", target);
  return target;
}

export async function addAlertInStore(
  alert: GeofenceHazardAlert
): Promise<GeofenceHazardAlert> {
  const s = getStore();
  s.alerts = [alert, ...s.alerts];
  await upsertEcosystemRecord("invites", "alert", alert);
  return alert;
}

export async function toggleAlertInStore(
  id: string
): Promise<GeofenceHazardAlert | null> {
  const s = getStore();
  const target = s.alerts.find((a) => a.id === id);
  if (!target) return null;
  target.active = !target.active;
  await upsertEcosystemRecord("invites", "alert", target);
  return target;
}
