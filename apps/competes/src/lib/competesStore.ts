import { INITIAL_COMPETITIONS, INITIAL_ORGANIZERS } from "../data/seedCatalog";
import type { Competition, OrganizerEntity } from "./types";

interface CompetesState {
  organizers: OrganizerEntity[];
  competitions: Competition[];
}

const globalKey = "__nepal_competes_store__";
const globalObj = globalThis as unknown as Record<string, CompetesState | undefined>;

function getState(): CompetesState {
  if (!globalObj[globalKey]) {
    globalObj[globalKey] = {
      organizers: [...INITIAL_ORGANIZERS],
      competitions: [...INITIAL_COMPETITIONS]
    };
  }
  return globalObj[globalKey];
}

export function listCompetesCatalog(): CompetesState {
  const state = getState();
  return {
    organizers: [...state.organizers],
    competitions: [...state.competitions]
  };
}

export function addOrganizer(organizer: OrganizerEntity): OrganizerEntity {
  const state = getState();
  state.organizers = [organizer, ...state.organizers];
  return organizer;
}

export function addCompetition(competition: Competition): Competition {
  const state = getState();
  state.competitions = [competition, ...state.competitions];
  return competition;
}
