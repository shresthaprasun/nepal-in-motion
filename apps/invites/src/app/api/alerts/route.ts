import { NextResponse } from "next/server";
import type { GeofenceHazardAlert } from "@nepal-in-motion/shared";
import {
  addAlertInStore,
  toggleAlertInStore
} from "../../../server/platformStore";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as GeofenceHazardAlert | null;
  if (!body?.id || !body.title?.en) {
    return NextResponse.json({ error: "Invalid alert payload" }, { status: 400 });
  }
  const saved = await addAlertInStore(body);
  return NextResponse.json({ ok: true, alert: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) {
    return NextResponse.json({ error: "Missing alert id" }, { status: 400 });
  }
  const updated = await toggleAlertInStore(body.id);
  if (!updated) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, alert: updated });
}
