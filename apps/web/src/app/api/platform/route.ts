import { NextResponse } from "next/server";
import { getPlatformSnapshot } from "../../../server/platformStore";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(getPlatformSnapshot());
}
