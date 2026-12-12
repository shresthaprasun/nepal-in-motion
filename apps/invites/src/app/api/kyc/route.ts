import { NextResponse } from "next/server";
import {
  isValidInvitesHostType,
  type KycStatus,
  type KycSubmission
} from "@nepal-in-motion/shared";
import {
  submitKycInStore,
  updateKycStatusInStore
} from "../../../server/platformStore";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as KycSubmission | null;
  if (
    !body?.id ||
    !body.hostName ||
    !isValidInvitesHostType(body.profileType)
  ) {
    return NextResponse.json(
      {
        error:
          "Invalid KYC payload (hostName and profileType: individual | group | organization are required)."
      },
      { status: 400 }
    );
  }
  const saved = await submitKycInStore(body);
  return NextResponse.json({ ok: true, submission: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    status?: KycStatus;
  } | null;
  if (!body?.id || !body.status) {
    return NextResponse.json({ error: "Missing id or status" }, { status: 400 });
  }
  const updated = await updateKycStatusInStore(body.id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "KYC submission not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, submission: updated });
}
