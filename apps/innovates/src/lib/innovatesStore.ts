import { createPillarCatalogRepository } from "@nepal-in-motion/shared";
import { INITIAL_LABS, INITIAL_PROJECTS } from "../data/seedCatalog";
import type { InnovationProject, ResearchLab } from "./types";

const repo = createPillarCatalogRepository<InnovationProject, ResearchLab>({
  pillar: "innovates",
  itemKind: "project",
  entityKind: "lab",
  storeKey: "__nepal_innovates_store__",
  seedItems: INITIAL_PROJECTS,
  seedEntities: INITIAL_LABS
});

export async function listInnovatesCatalog(): Promise<{
  labs: ResearchLab[];
  projects: InnovationProject[];
}> {
  const { items, entities } = await repo.list();
  return { labs: entities, projects: items };
}

export async function addLab(lab: ResearchLab): Promise<ResearchLab> {
  return repo.addEntity(lab);
}

export async function addProject(
  project: InnovationProject
): Promise<InnovationProject> {
  return repo.addItem(project);
}
