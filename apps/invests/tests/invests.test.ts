import { describe, expect, it } from "vitest";
import { INITIAL_SYNDICATES, INITIAL_VENTURES } from "../src/data/seedCatalog";
import {
  filterSyndicates,
  filterVentures,
  NEPAL_PROVINCES
} from "../src/lib/types";

describe("Nepal Invests deal room & filters", () => {
  const syndicatesById = new Map(INITIAL_SYNDICATES.map((s) => [s.id, s]));

  it("represents all 7 provinces of Nepal in the seed ventures", () => {
    const provinces = new Set(INITIAL_VENTURES.map((v) => v.province));
    for (const province of NEPAL_PROVINCES) {
      expect(provinces.has(province)).toBe(true);
    }
    for (const deal of INITIAL_VENTURES) {
      expect(syndicatesById.has(deal.syndicateId)).toBe(true);
    }
  });

  it("filters ventures by query, sector, province, and diaspora eligibility", () => {
    const fintech = filterVentures(INITIAL_VENTURES, syndicatesById, {
      sector: "fintech"
    });
    expect(fintech.length).toBe(1);
    expect(fintech[0].district).toBe("Kathmandu");

    const lumbini = filterVentures(INITIAL_VENTURES, syndicatesById, {
      province: "Lumbini"
    });
    expect(lumbini.length).toBe(1);
    expect(lumbini[0].diasporaEligible).toBe(false);

    const diasporaLumbini = filterVentures(INITIAL_VENTURES, syndicatesById, {
      province: "Lumbini",
      diasporaOnly: true
    });
    expect(diasporaLumbini.length).toBe(0);
  });

  it("filters syndicates by province and keyword", () => {
    const karnali = filterSyndicates(INITIAL_SYNDICATES, "", "Karnali");
    expect(karnali.length).toBe(1);
    expect(karnali[0].district).toBe("Jumla");

    const solar = filterSyndicates(INITIAL_SYNDICATES, "solar", "all");
    expect(solar.length).toBe(1);
    expect(solar[0].province).toBe("Madhesh");
  });
});
