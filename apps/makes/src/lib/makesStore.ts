import { createPillarCatalogRepository } from "@nepal-in-motion/shared";
import { INITIAL_ENTITIES, INITIAL_GOODS } from "../data/seedCatalog";
import type { MadeGood, NepaliEntity } from "./types";

const repo = createPillarCatalogRepository<MadeGood, NepaliEntity>({
  pillar: "makes",
  itemKind: "good",
  entityKind: "entity",
  storeKey: "__nepal_makes_store__",
  seedItems: INITIAL_GOODS,
  seedEntities: INITIAL_ENTITIES
});

export async function listMakesCatalog(): Promise<{
  entities: NepaliEntity[];
  goods: MadeGood[];
}> {
  const { items, entities } = await repo.list();
  return { entities, goods: items };
}

export async function addEntity(entity: NepaliEntity): Promise<NepaliEntity> {
  return repo.addEntity(entity);
}

export async function addGood(good: MadeGood): Promise<MadeGood> {
  return repo.addItem(good);
}
