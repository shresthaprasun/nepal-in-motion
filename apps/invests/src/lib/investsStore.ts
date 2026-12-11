import { createPillarCatalogRepository } from "@nepal-in-motion/shared";
import { INITIAL_SYNDICATES, INITIAL_VENTURES } from "../data/seedCatalog";
import type { SyndicateEntity, VentureDeal } from "./types";

const repo = createPillarCatalogRepository<VentureDeal, SyndicateEntity>({
  pillar: "invests",
  itemKind: "venture",
  entityKind: "syndicate",
  storeKey: "__nepal_invests_store__",
  seedItems: INITIAL_VENTURES,
  seedEntities: INITIAL_SYNDICATES
});

export async function listInvestsCatalog(): Promise<{
  syndicates: SyndicateEntity[];
  ventures: VentureDeal[];
}> {
  const { items, entities } = await repo.list();
  return { syndicates: entities, ventures: items };
}

export async function addSyndicate(
  syndicate: SyndicateEntity
): Promise<SyndicateEntity> {
  return repo.addEntity(syndicate);
}

export async function addVenture(venture: VentureDeal): Promise<VentureDeal> {
  return repo.addItem(venture);
}
