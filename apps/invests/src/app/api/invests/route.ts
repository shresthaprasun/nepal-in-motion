import { NextResponse } from "next/server";
import {
  addSyndicate,
  addVenture,
  listInvestsCatalog
} from "../../../lib/investsStore";
import {
  filterVentures,
  type NepalProvince,
  type SyndicateEntity,
  type VentureDeal,
  type VentureSector
} from "../../../lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sector = (searchParams.get("sector") ?? "all") as VentureSector | "all";
  const province = (searchParams.get("province") ?? "all") as
    | NepalProvince
    | "all";
  const query = searchParams.get("q") ?? "";
  const diasporaOnly = searchParams.get("diasporaOnly") === "true";

  const { syndicates, ventures } = await listInvestsCatalog();
  const syndicatesById = new Map(syndicates.map((s) => [s.id, s]));
  const filteredVentures = filterVentures(ventures, syndicatesById, {
    sector,
    province,
    query,
    diasporaOnly
  });

  return NextResponse.json({
    syndicates,
    ventures: filteredVentures,
    totalVentures: ventures.length,
    totalSyndicates: syndicates.length
  });
}

interface PostPayload {
  kind?: "venture" | "syndicate";
  venture?: VentureDeal;
  syndicate?: SyndicateEntity;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PostPayload | null;
  if (!body?.kind) {
    return NextResponse.json(
      { error: "Missing listing kind ('venture' or 'syndicate')." },
      { status: 400 }
    );
  }

  if (body.kind === "syndicate") {
    const syndicate = body.syndicate;
    if (!syndicate?.name?.en?.trim() || !syndicate.district?.trim()) {
      return NextResponse.json(
        { error: "Syndicate name and district are required." },
        { status: 400 }
      );
    }
    const created: SyndicateEntity = {
      ...syndicate,
      id: syndicate.id || `syn-${Date.now()}`
    };
    await addSyndicate(created);
    return NextResponse.json({ ok: true, syndicate: created }, { status: 201 });
  }

  if (body.kind === "venture") {
    const venture = body.venture;
    if (
      !venture?.title?.en?.trim() ||
      !venture.syndicateId ||
      !venture.district?.trim()
    ) {
      return NextResponse.json(
        { error: "Venture title, lead syndicate, and district are required." },
        { status: 400 }
      );
    }
    const created: VentureDeal = {
      ...venture,
      id: venture.id || `deal-${Date.now()}`
    };
    await addVenture(created);
    return NextResponse.json({ ok: true, venture: created }, { status: 201 });
  }

  return NextResponse.json(
    { error: "Unsupported listing kind." },
    { status: 400 }
  );
}
