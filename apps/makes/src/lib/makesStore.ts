import { INITIAL_ENTITIES, INITIAL_GOODS } from "../data/seedCatalog";
import type { MadeGood, NepaliEntity } from "./types";

interface MakesState {
  entities: NepaliEntity[];
  goods: MadeGood[];
}

const globalKey = "__nepal_makes_store__";
const globalObj = globalThis as unknown as Record<string, MakesState | undefined>;

function getState(): MakesState {
  if (!globalObj[globalKey]) {
    globalObj[globalKey] = {
      entities: [...INITIAL_ENTITIES],
      goods: [...INITIAL_GOODS]
    };
  }
  return globalObj[globalKey];
}

export function listMakesCatalog(): MakesState {
  const state = getState();
  return {
    entities: [...state.entities],
    goods: [...state.goods]
  };
}

export function addEntity(entity: NepaliEntity): NepaliEntity {
  const state = getState();
  state.entities = [entity, ...state.entities];
  return entity;
}

export function addGood(good: MadeGood): MadeGood {
  const state = getState();
  state.goods = [good, ...state.goods];
  return good;
}
