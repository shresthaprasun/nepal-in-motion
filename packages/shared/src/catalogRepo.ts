import { createGlobalStore } from "./ecosystem.js";

declare const process: {
  env: Record<string, string | undefined>;
};

declare function fetch(
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    cache?: string;
  }
): Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export type EcosystemPillarKey =
  | "invites"
  | "makes"
  | "competes"
  | "invests"
  | "innovates";

export interface IdentifiableRecord {
  id: string;
}

export interface PillarCatalogRepository<
  TItem extends IdentifiableRecord,
  TEntity extends IdentifiableRecord
> {
  list: () => Promise<{ items: TItem[]; entities: TEntity[] }>;
  addItem: (item: TItem) => Promise<TItem>;
  addEntity: (entity: TEntity) => Promise<TEntity>;
}

interface SupabaseRestConfig {
  url: string;
  key: string;
}

function readServerSupabaseRestConfig(): SupabaseRestConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

function mergeById<T extends IdentifiableRecord>(
  primary: T[],
  fallback: T[]
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of [...primary, ...fallback]) {
    if (!seen.has(row.id)) {
      seen.add(row.id);
      out.push(row);
    }
  }
  return out;
}

export async function listEcosystemRecordsByPillar(
  pillar: EcosystemPillarKey
): Promise<Array<{ kind: string; payload: unknown }> | null> {
  const cfg = readServerSupabaseRestConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/ecosystem_records?pillar=eq.${encodeURIComponent(pillar)}&select=kind,payload&order=created_at.desc`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`
        },
        cache: "no-store"
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as Array<{ kind: string; payload: unknown }>;
  } catch {
    return null;
  }
}

export async function upsertEcosystemRecord(
  pillar: EcosystemPillarKey,
  kind: string,
  record: IdentifiableRecord
): Promise<void> {
  const cfg = readServerSupabaseRestConfig();
  if (!cfg) return;
  try {
    await fetch(`${cfg.url}/rest/v1/ecosystem_records`, {
      method: "POST",
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        pillar,
        kind,
        record_id: record.id,
        payload: record
      })
    });
  } catch {
    // Fall back to in-memory state if Supabase is unreachable or unmigrated
  }
}

/**
 * Dependency-inverted catalog repository for Nepal in Motion pillar apps.
 * Persists submissions to Supabase Postgres (`public.ecosystem_records`) when
 * configured and migrated, while transparently falling back to an in-memory
 * `globalThis` store for local dev, offline usage, and unit tests.
 */
export function createPillarCatalogRepository<
  TItem extends IdentifiableRecord,
  TEntity extends IdentifiableRecord
>(options: {
  pillar: EcosystemPillarKey;
  itemKind: string;
  entityKind: string;
  storeKey: string;
  seedItems: TItem[];
  seedEntities: TEntity[];
}): PillarCatalogRepository<TItem, TEntity> {
  const getMemory = createGlobalStore<{
    items: TItem[];
    entities: TEntity[];
  }>(options.storeKey, () => ({
    items: [...options.seedItems],
    entities: [...options.seedEntities]
  }));

  return {
    async list() {
      const mem = getMemory();
      const rows = await listEcosystemRecordsByPillar(options.pillar);
      if (!rows) {
        return { items: [...mem.items], entities: [...mem.entities] };
      }

      const dbItems = rows
        .filter((r) => r.kind === options.itemKind && r.payload)
        .map((r) => r.payload as TItem);
      const dbEntities = rows
        .filter((r) => r.kind === options.entityKind && r.payload)
        .map((r) => r.payload as TEntity);

      return {
        items: mergeById(dbItems, mem.items),
        entities: mergeById(dbEntities, mem.entities)
      };
    },

    async addItem(item: TItem) {
      const mem = getMemory();
      mem.items = [item, ...mem.items];
      await upsertEcosystemRecord(options.pillar, options.itemKind, item);
      return item;
    },

    async addEntity(entity: TEntity) {
      const mem = getMemory();
      mem.entities = [entity, ...mem.entities];
      await upsertEcosystemRecord(options.pillar, options.entityKind, entity);
      return entity;
    }
  };
}
