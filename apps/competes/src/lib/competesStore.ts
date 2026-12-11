import { createPillarCatalogRepository } from "@nepal-in-motion/shared";
import { INITIAL_COMPETITIONS, INITIAL_ORGANIZERS } from "../data/seedCatalog";
import type { Competition, OrganizerEntity } from "./types";

const repo = createPillarCatalogRepository<Competition, OrganizerEntity>({
  pillar: "competes",
  itemKind: "competition",
  entityKind: "organizer",
  storeKey: "__nepal_competes_store__",
  seedItems: INITIAL_COMPETITIONS,
  seedEntities: INITIAL_ORGANIZERS
});

export async function listCompetesCatalog(): Promise<{
  organizers: OrganizerEntity[];
  competitions: Competition[];
}> {
  const { items, entities } = await repo.list();
  return { organizers: entities, competitions: items };
}

export async function addOrganizer(
  organizer: OrganizerEntity
): Promise<OrganizerEntity> {
  return repo.addEntity(organizer);
}

export async function addCompetition(
  competition: Competition
): Promise<Competition> {
  return repo.addItem(competition);
}
