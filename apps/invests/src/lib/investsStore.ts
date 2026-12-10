import { INITIAL_SYNDICATES, INITIAL_VENTURES } from "../data/seedCatalog";
import type { SyndicateEntity, VentureDeal } from "./types";

interface InvestsState {
  syndicates: SyndicateEntity[];
  ventures: VentureDeal[];
}

const globalKey = "__nepal_invests_store__";
const globalObj = globalThis as unknown as Record<string, InvestsState | undefined>;

function getState(): InvestsState {
  if (!globalObj[globalKey]) {
    globalObj[globalKey] = {
      syndicates: [...INITIAL_SYNDICATES],
      ventures: [...INITIAL_VENTURES]
    };
  }
  return globalObj[globalKey];
}

export function listInvestsCatalog(): InvestsState {
  const state = getState();
  return {
    syndicates: [...state.syndicates],
    ventures: [...state.ventures]
  };
}

export function addSyndicate(syndicate: SyndicateEntity): SyndicateEntity {
  const state = getState();
  state.syndicates = [syndicate, ...state.syndicates];
  return syndicate;
}

export function addVenture(venture: VentureDeal): VentureDeal {
  const state = getState();
  state.ventures = [venture, ...state.ventures];
  return venture;
}
