import { NextResponse } from "next/server";
import { getPlatformSnapshot } from "../../../server/platformStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getPlatformSnapshot());
}
