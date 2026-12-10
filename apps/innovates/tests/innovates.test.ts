import { describe, expect, it } from "vitest";
import { INITIAL_LABS, INITIAL_PROJECTS } from "../src/data/seedCatalog";
import { filterLabs, filterProjects, NEPAL_PROVINCES } from "../src/lib/types";

describe("Nepal Innovates open R&D catalog & filters", () => {
  const labsById = new Map(INITIAL_LABS.map((l) => [l.id, l]));

  it("represents all 7 provinces of Nepal in the seed projects", () => {
    const provinces = new Set(INITIAL_PROJECTS.map((p) => p.province));
    for (const province of NEPAL_PROVINCES) {
      expect(provinces.has(province)).toBe(true);
    }
    for (const project of INITIAL_PROJECTS) {
      expect(labsById.has(project.labId)).toBe(true);
    }
  });

  it("filters projects by query, domain, province, and contributor openness", () => {
    const nlp = filterProjects(INITIAL_PROJECTS, labsById, {
      domain: "nepali-nlp"
    });
    expect(nlp.length).toBe(1);
    expect(nlp[0].district).toBe("Lalitpur");

    const lumbini = filterProjects(INITIAL_PROJECTS, labsById, {
      province: "Lumbini"
    });
    expect(lumbini.length).toBe(1);
    expect(lumbini[0].openForContributors).toBe(false);

    const openLumbini = filterProjects(INITIAL_PROJECTS, labsById, {
      province: "Lumbini",
      openContributorsOnly: true
    });
    expect(openLumbini.length).toBe(0);
  });

  it("filters research labs by province and keyword", () => {
    const koshi = filterLabs(INITIAL_LABS, "", "Koshi");
    expect(koshi.length).toBe(1);
    expect(koshi[0].district).toBe("Solukhumbu");

    const flood = filterLabs(INITIAL_LABS, "flood", "all");
    expect(flood.length).toBe(1);
    expect(flood[0].province).toBe("Madhesh");
  });
});
