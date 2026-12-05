import { NextResponse } from "next/server";
import { announcementReleaseState } from "@/lib/finalAnnouncementServer";

export const dynamic = "force-dynamic";
export async function GET() {
  const state = await announcementReleaseState();
  return NextResponse.json({ state }, {
    status: state === "unavailable" ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
