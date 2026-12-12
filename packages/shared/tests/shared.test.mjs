import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  geoToMapLatLng,
  isWithinGeoBounds,
  haversineMeters,
  resolveRouteNodes,
  snapPointToPolyline,
  EVENT_CATEGORIES,
  NEPAL_EMERGENCY_NUMBERS,
  calculateRefundQuote,
  isPointInsideGeofence,
  getSeatsRemaining,
  INVITES_HOST_TYPES,
  INVITES_HOST_TYPE_META,
  isValidInvitesHostType,
  WALKS_USER_ROLES,
  canEditWalkSite,
  canAssignWalksRole,
  isWalksAdmin,
} from "../dist/index.js";

const PASHUPATI_BOUNDS = {
  north: 27.713,
  south: 27.7075,
  west: 85.346,
  east: 85.3525,
};

describe("geoToMapLatLng", () => {
  it("maps top-left (north, west) to [0, 0]", () => {
    const [mapLat, mapLng] = geoToMapLatLng(
      [PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.west],
      PASHUPATI_BOUNDS
    );
    assert.equal(mapLat, 0);
    assert.equal(mapLng, 0);
  });

  it("maps bottom-right (south, east) to [-256, 256] with default mapSize", () => {
    const [mapLat, mapLng] = geoToMapLatLng(
      [PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east],
      PASHUPATI_BOUNDS
    );
    assert.equal(mapLat, -256);
    assert.equal(mapLng, 256);
  });

  it("maps top-right and bottom-left corners accurately", () => {
    const topRight = geoToMapLatLng(
      [PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.east],
      PASHUPATI_BOUNDS
    );
    assert.deepEqual(topRight, [0, 256]);

    const bottomLeft = geoToMapLatLng(
      [PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.west],
      PASHUPATI_BOUNDS
    );
    assert.deepEqual(bottomLeft, [-256, 0]);
  });

  it("maps exact center of bounds to [-128, 128]", () => {
    const centerLat = (PASHUPATI_BOUNDS.north + PASHUPATI_BOUNDS.south) / 2;
    const centerLng = (PASHUPATI_BOUNDS.west + PASHUPATI_BOUNDS.east) / 2;
    const [mapLat, mapLng] = geoToMapLatLng(
      [centerLat, centerLng],
      PASHUPATI_BOUNDS
    );
    assert.ok(Math.abs(mapLat - -128) < 1e-9);
    assert.ok(Math.abs(mapLng - 128) < 1e-9);
  });

  it("supports custom mapSize parameter", () => {
    const [mapLat, mapLng] = geoToMapLatLng(
      [PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east],
      PASHUPATI_BOUNDS,
      512
    );
    assert.equal(mapLat, -512);
    assert.equal(mapLng, 512);
  });

  it("throws on degenerate or non-finite bounds", () => {
    assert.throws(
      () =>
        geoToMapLatLng([27.71, 85.35], {
          north: 27.71,
          south: 27.71,
          west: 85.34,
          east: 85.35,
        }),
      RangeError
    );
    assert.throws(
      () =>
        geoToMapLatLng([27.705, 85.345], {
          north: Number.NaN,
          south: 27.7,
          west: 85.34,
          east: 85.35,
        }),
      RangeError
    );
    assert.throws(
      () =>
        geoToMapLatLng([27.705, 85.345], {
          north: Number.POSITIVE_INFINITY,
          south: 27.7,
          west: 85.34,
          east: 85.35,
        }),
      RangeError
    );
    assert.throws(
      () =>
        geoToMapLatLng([27.705, 85.345], {
          north: 27.71,
          south: 27.7,
          west: Number.NEGATIVE_INFINITY,
          east: 85.35,
        }),
      RangeError
    );
  });
});

describe("isWithinGeoBounds", () => {
  it("returns true for center and boundary corners", () => {
    assert.equal(isWithinGeoBounds([27.7104, 85.3487], PASHUPATI_BOUNDS), true);
    assert.equal(
      isWithinGeoBounds([PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.west], PASHUPATI_BOUNDS),
      true
    );
    assert.equal(
      isWithinGeoBounds([PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east], PASHUPATI_BOUNDS),
      true
    );
  });

  it("returns false for out-of-bounds coordinates and non-finite inputs", () => {
    assert.equal(isWithinGeoBounds([27.72, 85.3487], PASHUPATI_BOUNDS), false);
    assert.equal(isWithinGeoBounds([27.70, 85.3487], PASHUPATI_BOUNDS), false);
    assert.equal(isWithinGeoBounds([27.7104, 85.34], PASHUPATI_BOUNDS), false);
    assert.equal(isWithinGeoBounds([27.7104, 85.36], PASHUPATI_BOUNDS), false);
    assert.equal(isWithinGeoBounds([Number.NaN, 85.3487], PASHUPATI_BOUNDS), false);
    assert.equal(isWithinGeoBounds([27.7104, Number.POSITIVE_INFINITY], PASHUPATI_BOUNDS), false);
    assert.equal(
      isWithinGeoBounds([27.7104, 85.3487], {
        north: Number.POSITIVE_INFINITY,
        south: Number.NEGATIVE_INFINITY,
        west: 85.34,
        east: 85.35,
      }),
      false
    );
  });
});

describe("haversineMeters", () => {
  it("returns 0 for identical coordinates", () => {
    assert.equal(haversineMeters([27.7104, 85.3487], [27.7104, 85.3487]), 0);
  });

  it("calculates realistic distance across Pashupatinath West Gate to Kailash Hill", () => {
    const westGate = [27.7104, 85.3474];
    const gorakhnath = [27.7109, 85.3509];
    const dist = haversineMeters(westGate, gorakhnath);
    // Roughly ~340-360 meters east-west
    assert.ok(dist > 320 && dist < 380, `Expected ~350m, got ${dist}`);
  });

  it("calculates ~111.19 km per degree of latitude at the equator", () => {
    const dist = haversineMeters([0, 0], [1, 0]);
    assert.ok(Math.abs(dist - 111195) < 50, `Expected ~111195m, got ${dist}`);
  });
});

describe("resolveRouteNodes & snapPointToPolyline", () => {
  it("classifies spot-attached nodes vs turn waypoints and updates route when a spot moves", () => {
    const stops = [
      { id: "s1", order: 1, coords: [27.7104, 85.3481] },
      { id: "s2", order: 2, coords: [27.7110, 85.3495] },
    ];
    const route = {
      mode: "sightseeing",
      label: "Sightseeing",
      subtitle: "",
      estimatedMinutes: 30,
      distanceKm: 1,
      stopIds: ["s1", "s2"],
      pathCoords: [
        [27.7104, 85.3481],
        [27.7108, 85.3488],
        [27.7110, 85.3495],
      ],
    };

    const nodes = resolveRouteNodes(route, stops);
    assert.equal(nodes.length, 3);
    assert.equal(nodes[0].type, "spot");
    assert.equal(nodes[0].stopId, "s1");
    assert.equal(nodes[1].type, "waypoint");
    assert.equal(nodes[2].type, "spot");
    assert.equal(nodes[2].stopId, "s2");

    // Moving spot s2 automatically updates the attached route node's coords
    const movedStops = [stops[0], { ...stops[1], coords: [27.7115, 85.3502] }];
    const updated = resolveRouteNodes({ ...route, nodes }, movedStops);
    assert.deepEqual(updated[2].coords, [27.7115, 85.3502]);
    assert.deepEqual(updated[1].coords, [27.7108, 85.3488]);
  });

  it("snaps user location onto route polyline when within threshold and leaves far points unsnapped", () => {
    const polyline = [
      [27.7100, 85.3480],
      [27.7100, 85.3500],
    ];
    // ~11 meters north of the east-west midpoint
    const near = snapPointToPolyline([27.7101, 85.3490], polyline, 45);
    assert.equal(near.snapped, true);
    assert.ok(Math.abs(near.coords[0] - 27.7100) < 1e-5);
    assert.ok(Math.abs(near.coords[1] - 85.3490) < 1e-5);

    // ~220 meters north -> outside 45m threshold, should not snap
    const far = snapPointToPolyline([27.7120, 85.3490], polyline, 45);
    assert.equal(far.snapped, false);
    assert.deepEqual(far.coords, [27.7120, 85.3490]);
  });
});

describe("Nepal Invites platform domain helpers", () => {
  it("defines all 11 event categories and Nepal emergency numbers", () => {
    assert.equal(EVENT_CATEGORIES.length, 11);
    assert.ok(NEPAL_EMERGENCY_NUMBERS.some((n) => n.number === "100"));
    assert.ok(NEPAL_EMERGENCY_NUMBERS.some((n) => n.number === "1144"));
  });

  it("computes refund quotes according to cancellation matrix", () => {
    assert.equal(calculateRefundQuote(72, "participant").netRefundPercent, 97);
    assert.equal(calculateRefundQuote(36, "participant").netRefundPercent, 50);
    assert.equal(calculateRefundQuote(12, "participant").netRefundPercent, 0);
    assert.equal(calculateRefundQuote(2, "host").netRefundPercent, 100);
    assert.equal(calculateRefundQuote(1, "weather").netRefundPercent, 100);
  });

  it("checks geofence hazard containment and remaining seats", () => {
    const alert = {
      center: [27.71065, 85.35035],
      radiusMeters: 500,
      active: true,
    };
    assert.equal(isPointInsideGeofence([27.7108, 85.3504], alert), true);
    assert.equal(isPointInsideGeofence([27.75, 85.4], alert), false);
    assert.equal(
      isPointInsideGeofence([27.7108, 85.3504], { ...alert, active: false }),
      false
    );
    assert.equal(getSeatsRemaining({ capacity: 12, seatsBooked: 9 }), 3);
    assert.equal(getSeatsRemaining({ capacity: 10, seatsBooked: 12 }), 0);
  });
});

describe("Unified user host types (Invites) & roles (Walks)", () => {
  it("supports individual, group, and organization host types for Nepal Invites", () => {
    assert.deepEqual([...INVITES_HOST_TYPES], ["individual", "group", "organization"]);
    for (const hostType of INVITES_HOST_TYPES) {
      assert.equal(isValidInvitesHostType(hostType), true);
      assert.ok(INVITES_HOST_TYPE_META[hostType].requirements.length >= 3);
    }
    assert.equal(isValidInvitesHostType("enterprise"), false);
  });

  it("enforces admin, editor, and visitor permissions and admin-only role assignment", () => {
    assert.deepEqual([...WALKS_USER_ROLES], ["admin", "editor", "visitor"]);
    assert.equal(isWalksAdmin("admin"), true);
    assert.equal(isWalksAdmin("editor"), false);
    assert.equal(isWalksAdmin("visitor"), false);

    assert.equal(canEditWalkSite("admin", [], "pashupati"), true);
    assert.equal(canEditWalkSite("editor", ["pashupati"], "pashupati"), true);
    assert.equal(canEditWalkSite("editor", ["boudhanath"], "pashupati"), false);
    assert.equal(canEditWalkSite("visitor", ["*"], "pashupati"), false);

    // Only admin can assign editor or visitor to non-admin users
    assert.equal(canAssignWalksRole("admin", "visitor", "editor").allowed, true);
    assert.equal(canAssignWalksRole("admin", "editor", "visitor").allowed, true);
    assert.equal(canAssignWalksRole("admin", "visitor", "admin").allowed, false);
    assert.equal(canAssignWalksRole("admin", "admin", "editor").allowed, false);
    assert.equal(canAssignWalksRole("editor", "visitor", "editor").allowed, false);
    assert.equal(canAssignWalksRole("visitor", "visitor", "editor").allowed, false);
  });
});
