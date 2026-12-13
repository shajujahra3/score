import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";

const updateLineupsSchema = z.object({
  entries: z.array(
    z.object({
      playerId: z.number().int().positive(),
      teamId: z.number().int().positive(),
      jerseyNumber: z.number().int().min(0).max(99),
      isStarter: z.boolean(),
      formationX: z.number().nullable().optional(),
      formationY: z.number().nullable().optional(),
    })
  ),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    const body = await request.json();
    const { entries } = updateLineupsSchema.parse(body);

    await prisma.$transaction(async (tx) => {
      for (const entry of entries) {
        await tx.matchLineup.upsert({
          where: {
            matchId_playerId: {
              matchId: id,
              playerId: entry.playerId,
            },
          },
          update: {
            jerseyNumber: entry.jerseyNumber,
            isStarter: entry.isStarter,
            isOnPitch: entry.isStarter,
            formationX: entry.formationX ?? null,
            formationY: entry.formationY ?? null,
          },
          create: {
            matchId: id,
            teamId: entry.teamId,
            playerId: entry.playerId,
            jerseyNumber: entry.jerseyNumber,
            isStarter: entry.isStarter,
            isOnPitch: entry.isStarter,
            formationX: entry.formationX ?? null,
            formationY: entry.formationY ?? null,
          },
        });
      }

      await recalculateMatchFromHistory(tx, id);
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PUT /api/matches/[matchId]/lineups error:", err);
    return NextResponse.json({ error: "Failed to update lineups" }, { status: 500 });
  }
}
