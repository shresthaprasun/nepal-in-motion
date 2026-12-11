import { NextResponse } from "next/server";
import {
  addLab,
  addProject,
  listInnovatesCatalog
} from "../../../lib/innovatesStore";
import {
  filterProjects,
  type InnovationDomain,
  type InnovationProject,
  type NepalProvince,
  type ResearchLab
} from "../../../lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const domain = (searchParams.get("domain") ?? "all") as
    | InnovationDomain
    | "all";
  const province = (searchParams.get("province") ?? "all") as
    | NepalProvince
    | "all";
  const query = searchParams.get("q") ?? "";
  const openContributorsOnly =
    searchParams.get("openContributorsOnly") === "true";

  const { labs, projects } = await listInnovatesCatalog();
  const labsById = new Map(labs.map((l) => [l.id, l]));
  const filteredProjects = filterProjects(projects, labsById, {
    domain,
    province,
    query,
    openContributorsOnly
  });

  return NextResponse.json({
    labs,
    projects: filteredProjects,
    totalProjects: projects.length,
    totalLabs: labs.length
  });
}

interface PostPayload {
  kind?: "project" | "lab";
  project?: InnovationProject;
  lab?: ResearchLab;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PostPayload | null;
  if (!body?.kind) {
    return NextResponse.json(
      { error: "Missing listing kind ('project' or 'lab')." },
      { status: 400 }
    );
  }

  if (body.kind === "lab") {
    const lab = body.lab;
    if (!lab?.name?.en?.trim() || !lab.district?.trim()) {
      return NextResponse.json(
        { error: "Lab name and district are required." },
        { status: 400 }
      );
    }
    const created: ResearchLab = {
      ...lab,
      id: lab.id || `lab-${Date.now()}`
    };
    await addLab(created);
    return NextResponse.json({ ok: true, lab: created }, { status: 201 });
  }

  if (body.kind === "project") {
    const project = body.project;
    if (
      !project?.title?.en?.trim() ||
      !project.labId ||
      !project.district?.trim()
    ) {
      return NextResponse.json(
        { error: "Project title, research lab, and district are required." },
        { status: 400 }
      );
    }
    const created: InnovationProject = {
      ...project,
      id: project.id || `proj-${Date.now()}`
    };
    await addProject(created);
    return NextResponse.json({ ok: true, project: created }, { status: 201 });
  }

  return NextResponse.json(
    { error: "Unsupported listing kind." },
    { status: 400 }
  );
}
