import { INITIAL_LABS, INITIAL_PROJECTS } from "../data/seedCatalog";
import type { InnovationProject, ResearchLab } from "./types";

interface InnovatesState {
  labs: ResearchLab[];
  projects: InnovationProject[];
}

const globalKey = "__nepal_innovates_store__";
const globalObj = globalThis as unknown as Record<
  string,
  InnovatesState | undefined
>;

function getState(): InnovatesState {
  if (!globalObj[globalKey]) {
    globalObj[globalKey] = {
      labs: [...INITIAL_LABS],
      projects: [...INITIAL_PROJECTS]
    };
  }
  return globalObj[globalKey];
}

export function listInnovatesCatalog(): InnovatesState {
  const state = getState();
  return {
    labs: [...state.labs],
    projects: [...state.projects]
  };
}

export function addLab(lab: ResearchLab): ResearchLab {
  const state = getState();
  state.labs = [lab, ...state.labs];
  return lab;
}

export function addProject(project: InnovationProject): InnovationProject {
  const state = getState();
  state.projects = [project, ...state.projects];
  return project;
}
