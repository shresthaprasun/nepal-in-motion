import { describe, expect, it } from "vitest";
import {
  EVENT_CATEGORIES,
  getSeatsRemaining,
  INVITES_HOST_TYPES,
  isPointInsideGeofence
} from "@nepal-in-motion/shared";
import {
  INITIAL_EVENTS,
  INITIAL_GEOFENCE_ALERTS,
  INITIAL_KYC_SUBMISSIONS
} from "../src/data/seedData";

describe("apps/web Nepal Invites platform seed integrity", () => {
  it("uses valid shared EventCategoryId values and links Pashupatinath to apps/walk", () => {
    const validIds = new Set(EVENT_CATEGORIES.map((c) => c.id));
    for (const evt of INITIAL_EVENTS) {
      expect(validIds.has(evt.category)).toBe(true);
      expect(getSeatsRemaining(evt)).toBeGreaterThanOrEqual(0);
    }
    const pashupati = INITIAL_EVENTS.find((e) => e.linkedWalkSiteId === "pashupati");
    expect(pashupati).toBeDefined();
  });

  it("matches geofenced safety alerts against affected event coordinates", () => {
    const rasuwaAlert = INITIAL_GEOFENCE_ALERTS[0];
    const langtang = INITIAL_EVENTS.find((e) => e.district === "Rasuwa");
    expect(langtang).toBeDefined();
    expect(isPointInsideGeofence(langtang!.coords, rasuwaAlert)).toBe(true);
    expect(INITIAL_KYC_SUBMISSIONS.every((k) => k.status === "pending")).toBe(true);
  });

  it("represents all three host types (individual, group, organization) in seed events", () => {
    const presentTypes = new Set(INITIAL_EVENTS.map((e) => e.host.profileType));
    for (const hostType of INVITES_HOST_TYPES) {
      expect(presentTypes.has(hostType)).toBe(true);
    }
  });
});
