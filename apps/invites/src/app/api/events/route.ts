import { NextResponse } from "next/server";
import type { EventListing } from "@nepal-in-motion/shared";
import {
  bookSeatInStore,
  joinWaitlistInStore,
  publishEventInStore
} from "../../../server/platformStore";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as EventListing | null;
  if (!body?.id || !body.title?.en) {
    return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  }
  const saved = await publishEventInStore(body);
  return NextResponse.json({ ok: true, event: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    action?: "book" | "waitlist";
    eventId?: string;
  } | null;
  if (!body?.eventId || !body.action) {
    return NextResponse.json({ error: "Missing action or eventId" }, { status: 400 });
  }
  const updated =
    body.action === "book"
      ? await bookSeatInStore(body.eventId)
      : await joinWaitlistInStore(body.eventId);
  if (!updated) {
    return NextResponse.json(
      { error: "Event not found or capacity reached" },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true, event: updated });
}
