import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { normalizeOverlayState } from "@/lib/types";

const addKickSchema = z.object({
  teamId: z.number().int().positive(),
  playerId: z.number().int().positive().nullable().optional(),
  result: z.enum(["SCORED", "MISSED", "SAVED"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    const access = await checkControlAccess(request, id);
    if (!access.authorized) {
      return NextResponse.json(
        { error: access.error || "Unauthorized", accessDenied: true },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = addKickSchema.parse(body);

    const kick = await prisma.$transaction(async (tx) => {
      const existingKicks = await tx.penaltyShootoutKick.findMany({
        where: { matchId: id },
        orderBy: { kickOrder: "asc" },
      });

      const teamKicksCount = existingKicks.filter(
        (k) => k.teamId === data.teamId
      ).length;
      const roundNumber = teamKicksCount + 1;
      const kickOrder = existingKicks.length + 1;

      const created = await tx.penaltyShootoutKick.create({
        data: {
          matchId: id,
          teamId: data.teamId,
          playerId: data.playerId ?? null,
          roundNumber,
          kickOrder,
          result: data.result,
        },
        include: { player: true },
      });

      await recalculateMatchFromHistory(tx, id);

      const m = await tx.match.findUnique({ where: { id } });
      if (m) {
        const overlay = normalizeOverlayState(m.activeOverlayBannerJson);
        if (!overlay.showPenaltyTracker) {
          overlay.showPenaltyTracker = true;
          await tx.match.update({
            where: { id },
            data: { activeOverlayBannerJson: overlay as unknown as object },
          });
        }
      }

      return created;
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ kick, match }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/penalties error:", err);
    return NextResponse.json({ error: "Failed to record penalty kick" }, { status: 500 });
  }
}
