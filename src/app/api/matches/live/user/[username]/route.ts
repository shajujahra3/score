import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getHydratedMatch, getUserLiveMatchId } from "@/lib/match-service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await context.params;
    const clean = decodeURIComponent(username || "").trim();
    if (!clean) {
      return NextResponse.json({ match: null });
    }

    const user = await prisma.adminUser.findUnique({
      where: { username: clean },
      select: { id: true, isEnabled: true },
    });

    if (!user || !user.isEnabled) {
      return NextResponse.json({ match: null }, { status: 404 });
    }

    const liveId = await getUserLiveMatchId(user.id);
    const match = liveId ? await getHydratedMatch(liveId) : null;
    return NextResponse.json({ match });
  } catch (err) {
    console.error("GET /api/matches/live/user/[username] error:", err);
    return NextResponse.json(
      { error: "Failed to load user live match" },
      { status: 500 }
    );
  }
}
