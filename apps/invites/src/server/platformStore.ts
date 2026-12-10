import type {
  EventListing,
  GeofenceHazardAlert,
  KycStatus,
  KycSubmission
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

const globalForStore = globalThis as unknown as {
  __nepalInvitesPlatformStore?: StoreState;
};

function getStore(): StoreState {
  if (!globalForStore.__nepalInvitesPlatformStore) {
    globalForStore.__nepalInvitesPlatformStore = {
      events: structuredClone(INITIAL_EVENTS),
      kycSubmissions: structuredClone(INITIAL_KYC_SUBMISSIONS),
      alerts: structuredClone(INITIAL_GEOFENCE_ALERTS)
    };
  }
  return globalForStore.__nepalInvitesPlatformStore;
}

export function getPlatformSnapshot(): PlatformSnapshot {
  const s = getStore();
  return {
    events: s.events,
    kycSubmissions: s.kycSubmissions,
    alerts: s.alerts
  };
}

export function publishEventInStore(event: EventListing): EventListing {
  const s = getStore();
  s.events = [event, ...s.events];
  return event;
}

export function bookSeatInStore(eventId: string): EventListing | null {
  const s = getStore();
  const target = s.events.find((e) => e.id === eventId);
  if (!target || target.seatsBooked >= target.capacity) return null;
  target.seatsBooked += 1;
  return target;
}

export function joinWaitlistInStore(eventId: string): EventListing | null {
  const s = getStore();
  const target = s.events.find((e) => e.id === eventId);
  if (!target) return null;
  target.waitlistCount += 1;
  return target;
}

export function submitKycInStore(submission: KycSubmission): KycSubmission {
  const s = getStore();
  s.kycSubmissions = [submission, ...s.kycSubmissions];
  return submission;
}

export function updateKycStatusInStore(
  id: string,
  status: KycStatus
): KycSubmission | null {
  const s = getStore();
  const target = s.kycSubmissions.find((k) => k.id === id);
  if (!target) return null;
  target.status = status;
  return target;
}

export function addAlertInStore(
  alert: GeofenceHazardAlert
): GeofenceHazardAlert {
  const s = getStore();
  s.alerts = [alert, ...s.alerts];
  return alert;
}

export function toggleAlertInStore(id: string): GeofenceHazardAlert | null {
  const s = getStore();
  const target = s.alerts.find((a) => a.id === id);
  if (!target) return null;
  target.active = !target.active;
  return target;
}
