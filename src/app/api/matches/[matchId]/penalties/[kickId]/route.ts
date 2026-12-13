import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ matchId: string; kickId: string }> }
) {
  try {
    const { matchId, kickId } = await context.params;
    const mId = Number(matchId);
    const kId = Number(kickId);
    if (!Number.isInteger(mId) || !Number.isInteger(kId)) {
      return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
    }

    const access = await checkControlAccess(request, mId);
    if (!access.authorized) {
      return NextResponse.json(
        { error: access.error || "Unauthorized", accessDenied: true },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.penaltyShootoutKick.delete({
        where: { id: kId, matchId: mId },
      });

      // Re-index remaining kicks cleanly per team and overall order
      const remaining = await tx.penaltyShootoutKick.findMany({
        where: { matchId: mId },
        orderBy: [{ kickOrder: "asc" }, { id: "asc" }],
      });

      const teamRoundMap = new Map<number, number>();
      for (let i = 0; i < remaining.length; i++) {
        const k = remaining[i];
        const nextRound = (teamRoundMap.get(k.teamId) ?? 0) + 1;
        teamRoundMap.set(k.teamId, nextRound);
        await tx.penaltyShootoutKick.update({
          where: { id: k.id },
          data: {
            kickOrder: i + 1,
            roundNumber: nextRound,
          },
        });
      }

      await recalculateMatchFromHistory(tx, mId);
    });

    const match = await realtimeHub.broadcastMatchUpdate(mId);
    return NextResponse.json({ deleted: true, match });
  } catch (err) {
    console.error("DELETE /api/matches/[matchId]/penalties/[kickId] error:", err);
    return NextResponse.json({ error: "Failed to remove penalty kick" }, { status: 500 });
  }
}
