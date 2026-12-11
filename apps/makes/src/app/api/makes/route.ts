import { NextResponse } from "next/server";
import { addEntity, addGood, listMakesCatalog } from "../../../lib/makesStore";
import {
  filterGoods,
  type GoodCategory,
  type MadeGood,
  type NepalProvince,
  type NepaliEntity
} from "../../../lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get("category") ?? "all") as GoodCategory | "all";
  const province = (searchParams.get("province") ?? "all") as NepalProvince | "all";
  const query = searchParams.get("q") ?? "";
  const exportOnly = searchParams.get("exportOnly") === "true";

  const { entities, goods } = await listMakesCatalog();
  const entitiesById = new Map(entities.map((e) => [e.id, e]));
  const filteredGoods = filterGoods(goods, entitiesById, {
    category,
    province,
    query,
    exportOnly
  });

  return NextResponse.json({
    entities,
    goods: filteredGoods,
    totalGoods: goods.length,
    totalEntities: entities.length
  });
}

interface PostPayload {
  kind?: "good" | "entity";
  good?: MadeGood;
  entity?: NepaliEntity;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PostPayload | null;
  if (!body?.kind) {
    return NextResponse.json(
      { error: "Missing listing kind ('good' or 'entity')." },
      { status: 400 }
    );
  }

  if (body.kind === "entity") {
    const entity = body.entity;
    if (!entity?.name?.en?.trim() || !entity.district?.trim()) {
      return NextResponse.json(
        { error: "Entity name and district are required." },
        { status: 400 }
      );
    }
    const created: NepaliEntity = {
      ...entity,
      id: entity.id || `ent-${Date.now()}`,
      verifiedMadeInNepal: true
    };
    await addEntity(created);
    return NextResponse.json({ ok: true, entity: created }, { status: 201 });
  }

  if (body.kind === "good") {
    const good = body.good;
    if (!good?.title?.en?.trim() || !good.entityId || !good.district?.trim()) {
      return NextResponse.json(
        { error: "Good title, maker entity, and district are required." },
        { status: 400 }
      );
    }
    const created: MadeGood = {
      ...good,
      id: good.id || `good-${Date.now()}`
    };
    await addGood(created);
    return NextResponse.json({ ok: true, good: created }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported listing kind." }, { status: 400 });
}
