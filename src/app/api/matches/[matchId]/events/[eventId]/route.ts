import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { getSportDefinition } from "@/sports/registry";
import { normalizeOverlayState } from "@/lib/types";

const updateEventSchema = z.object({
  playerId: z.number().int().positive().nullable().optional(),
  secondaryPlayerId: z.number().int().positive().nullable().optional(),
  minute: z.number().int().min(0).max(200).optional(),
  stoppageMinute: z.number().int().min(0).max(30).optional(),
  notes: z.string().max(255).nullable().optional(),
  isUndone: z.boolean().optional(),
  refreshBanner: z.boolean().default(true),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ matchId: string; eventId: string }> }
) {
  try {
    const { matchId, eventId } = await context.params;
    const mId = Number(matchId);
    const eId = Number(eventId);
    if (!Number.isInteger(mId) || !Number.isInteger(eId)) {
      return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
    }

    const access = await checkControlAccess(request, mId);
    if (!access.authorized) {
      return NextResponse.json(
        { error: access.error || "Unauthorized", accessDenied: true },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = updateEventSchema.parse(body);

    const matchRecord = await prisma.match.findUnique({
      where: { id: mId },
      include: { sport: true },
    });
    if (!matchRecord) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const sport = getSportDefinition(matchRecord.sport.slug);

    const updated = await prisma.$transaction(async (tx) => {
      const ev = await tx.matchEvent.update({
        where: { id: eId, matchId: mId },
        data: {
          ...(data.playerId !== undefined ? { playerId: data.playerId } : {}),
          ...(data.secondaryPlayerId !== undefined
            ? { secondaryPlayerId: data.secondaryPlayerId }
            : {}),
          ...(data.minute !== undefined ? { minute: data.minute } : {}),
          ...(data.stoppageMinute !== undefined
            ? { stoppageMinute: data.stoppageMinute }
            : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
          ...(data.isUndone !== undefined ? { isUndone: data.isUndone } : {}),
        },
        include: {
          player: true,
          secondaryPlayer: true,
          team: true,
        },
      });

      const scores = await recalculateMatchFromHistory(tx, mId);

      // Update active banner in place if this event is currently on screen
      const overlay = normalizeOverlayState(matchRecord.activeOverlayBannerJson);
      if (
        data.refreshBanner &&
        overlay.activeBanner &&
        "eventId" in overlay.activeBanner &&
        overlay.activeBanner.eventId === ev.id
      ) {
        if (ev.isUndone) {
          overlay.activeBanner = null;
        } else {
          const minuteLabel = sport.formatEventMinute(
            ev.minute,
            ev.stoppageMinute,
            ev.period,
            matchRecord.halfDurationMinutes,
            matchRecord.extraTimeDurationMinutes
          );
          if (overlay.activeBanner.type === "GOAL") {
            overlay.activeBanner = {
              ...overlay.activeBanner,
              scorerName:
                ev.player?.displayName ||
                ev.player?.name ||
                overlay.activeBanner.teamName,
              jerseyNumber: ev.player?.jerseyNumber ?? null,
              assistName:
                ev.secondaryPlayer?.displayName ||
                ev.secondaryPlayer?.name ||
                null,
              minuteLabel,
              homeScore: scores.homeScore,
              awayScore: scores.awayScore,
            };
          } else if (overlay.activeBanner.type === "CARD") {
            overlay.activeBanner = {
              ...overlay.activeBanner,
              playerName:
                ev.player?.displayName ||
                ev.player?.name ||
                overlay.activeBanner.playerName,
              jerseyNumber: ev.player?.jerseyNumber ?? null,
              minuteLabel,
            };
          } else if (overlay.activeBanner.type === "SUBSTITUTION") {
            overlay.activeBanner = {
              ...overlay.activeBanner,
              playerInName:
                ev.player?.displayName ||
                ev.player?.name ||
                overlay.activeBanner.playerInName,
              playerInNumber: ev.player?.jerseyNumber ?? null,
              playerOutName:
                ev.secondaryPlayer?.displayName ||
                ev.secondaryPlayer?.name ||
                overlay.activeBanner.playerOutName,
              playerOutNumber: ev.secondaryPlayer?.jerseyNumber ?? null,
              minuteLabel,
            };
          }
        }

        await tx.match.update({
          where: { id: mId },
          data: {
            activeOverlayBannerJson: overlay as unknown as object,
          },
        });
      }

      return ev;
    });

    const match = await realtimeHub.broadcastMatchUpdate(mId);
    return NextResponse.json({ event: updated, match });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/matches/[matchId]/events/[eventId] error:", err);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ matchId: string; eventId: string }> }
) {
  try {
    const { matchId, eventId } = await context.params;
    const mId = Number(matchId);
    const eId = Number(eventId);
    if (!Number.isInteger(mId) || !Number.isInteger(eId)) {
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
      await tx.matchEvent.delete({ where: { id: eId, matchId: mId } });
      await recalculateMatchFromHistory(tx, mId);
    });

    const match = await realtimeHub.broadcastMatchUpdate(mId);
    return NextResponse.json({ deleted: true, match });
  } catch (err) {
    console.error("DELETE /api/matches/[matchId]/events/[eventId] error:", err);
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 });
  }
}
