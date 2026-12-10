import { describe, expect, it } from "vitest";
import { INITIAL_ENTITIES, INITIAL_GOODS } from "../src/data/seedCatalog";
import { filterEntities, filterGoods, NEPAL_PROVINCES } from "../src/lib/types";

describe("Nepal Makes catalog & filters", () => {
  const entitiesById = new Map(INITIAL_ENTITIES.map((e) => [e.id, e]));

  it("represents all 7 provinces of Nepal in the seed showcase", () => {
    const provinces = new Set(INITIAL_GOODS.map((g) => g.province));
    for (const province of NEPAL_PROVINCES) {
      expect(provinces.has(province)).toBe(true);
    }
    for (const good of INITIAL_GOODS) {
      expect(entitiesById.has(good.entityId)).toBe(true);
    }
  });

  it("filters goods by query, category, province, and export readiness", () => {
    const ilam = filterGoods(INITIAL_GOODS, entitiesById, { query: "ilam" });
    expect(ilam.length).toBe(1);
    expect(ilam[0].district).toBe("Ilam");

    const tech = filterGoods(INITIAL_GOODS, entitiesById, {
      category: "tech-design"
    });
    expect(tech.length).toBe(1);
    expect(tech[0].exportReady).toBe(false);

    const exportTech = filterGoods(INITIAL_GOODS, entitiesById, {
      category: "tech-design",
      exportOnly: true
    });
    expect(exportTech.length).toBe(0);
  });

  it("filters maker entities by province and keyword", () => {
    const bagmati = filterEntities(INITIAL_ENTITIES, "", "Bagmati");
    expect(bagmati.length).toBeGreaterThanOrEqual(2);

    const dhaka = filterEntities(INITIAL_ENTITIES, "dhaka", "all");
    expect(dhaka.length).toBe(1);
    expect(dhaka[0].district).toBe("Palpa");
  });
});
