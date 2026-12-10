import { describe, expect, it } from "vitest";
import { INITIAL_COMPETITIONS, INITIAL_ORGANIZERS } from "../src/data/seedCatalog";
import {
  filterCompetitions,
  filterOrganizers,
  NEPAL_PROVINCES
} from "../src/lib/types";

describe("Nepal Competes catalog & filters", () => {
  const organizersById = new Map(INITIAL_ORGANIZERS.map((o) => [o.id, o]));

  it("represents all 7 provinces of Nepal in the seed competitions", () => {
    const provinces = new Set(INITIAL_COMPETITIONS.map((c) => c.province));
    for (const province of NEPAL_PROVINCES) {
      expect(provinces.has(province)).toBe(true);
    }
    for (const comp of INITIAL_COMPETITIONS) {
      expect(organizersById.has(comp.organizerId)).toBe(true);
    }
  });

  it("filters competitions by query, category, province, and open status", () => {
    const hackathon = filterCompetitions(INITIAL_COMPETITIONS, organizersById, {
      category: "hackathon"
    });
    expect(hackathon.length).toBe(1);
    expect(hackathon[0].district).toBe("Lalitpur");

    const gandaki = filterCompetitions(INITIAL_COMPETITIONS, organizersById, {
      province: "Gandaki"
    });
    expect(gandaki.length).toBe(1);
    expect(gandaki[0].status).toBe("live-leaderboard");

    const openGandaki = filterCompetitions(INITIAL_COMPETITIONS, organizersById, {
      province: "Gandaki",
      openOnly: true
    });
    expect(openGandaki.length).toBe(0);
  });

  it("filters organizers by province and keyword", () => {
    const koshi = filterOrganizers(INITIAL_ORGANIZERS, "", "Koshi");
    expect(koshi.length).toBe(1);
    expect(koshi[0].district).toBe("Solukhumbu");

    const esports = filterOrganizers(INITIAL_ORGANIZERS, "esports", "all");
    expect(esports.length).toBe(1);
    expect(esports[0].province).toBe("Sudurpashchim");
  });
});
