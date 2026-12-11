import { NextResponse } from "next/server";
import {
  addCompetition,
  addOrganizer,
  listCompetesCatalog
} from "../../../lib/competesStore";
import {
  type Competition,
  type CompetitionCategory,
  filterCompetitions,
  type NepalProvince,
  type OrganizerEntity
} from "../../../lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get("category") ?? "all") as
    | CompetitionCategory
    | "all";
  const province = (searchParams.get("province") ?? "all") as
    | NepalProvince
    | "all";
  const query = searchParams.get("q") ?? "";
  const openOnly = searchParams.get("openOnly") === "true";

  const { organizers, competitions } = await listCompetesCatalog();
  const organizersById = new Map(organizers.map((o) => [o.id, o]));
  const filteredCompetitions = filterCompetitions(competitions, organizersById, {
    category,
    province,
    query,
    openOnly
  });

  return NextResponse.json({
    organizers,
    competitions: filteredCompetitions,
    totalCompetitions: competitions.length,
    totalOrganizers: organizers.length
  });
}

interface PostPayload {
  kind?: "competition" | "organizer";
  competition?: Competition;
  organizer?: OrganizerEntity;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PostPayload | null;
  if (!body?.kind) {
    return NextResponse.json(
      { error: "Missing listing kind ('competition' or 'organizer')." },
      { status: 400 }
    );
  }

  if (body.kind === "organizer") {
    const organizer = body.organizer;
    if (!organizer?.name?.en?.trim() || !organizer.district?.trim()) {
      return NextResponse.json(
        { error: "Organizer name and district are required." },
        { status: 400 }
      );
    }
    const created: OrganizerEntity = {
      ...organizer,
      id: organizer.id || `org-${Date.now()}`,
      verifiedTiming: true
    };
    await addOrganizer(created);
    return NextResponse.json({ ok: true, organizer: created }, { status: 201 });
  }

  if (body.kind === "competition") {
    const competition = body.competition;
    if (
      !competition?.title?.en?.trim() ||
      !competition.organizerId ||
      !competition.district?.trim()
    ) {
      return NextResponse.json(
        { error: "Competition title, organizer, and district are required." },
        { status: 400 }
      );
    }
    const created: Competition = {
      ...competition,
      id: competition.id || `comp-${Date.now()}`
    };
    await addCompetition(created);
    return NextResponse.json({ ok: true, competition: created }, { status: 201 });
  }

  return NextResponse.json(
    { error: "Unsupported listing kind." },
    { status: 400 }
  );
}
