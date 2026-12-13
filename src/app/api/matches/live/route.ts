import { NextResponse } from "next/server";
import { getHydratedMatch, getLiveMatchId } from "@/lib/match-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const liveId = await getLiveMatchId();
    if (!liveId) {
      return NextResponse.json({ match: null });
    }
    const match = await getHydratedMatch(liveId);
    return NextResponse.json({ match });
  } catch (err) {
    console.error("GET /api/matches/live error:", err);
    return NextResponse.json(
      { error: "Failed to fetch active live match" },
      { status: 500 }
    );
  }
}
