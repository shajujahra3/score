import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { normalizeOverlayState, type MatchPhaseType } from "@/lib/types";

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

    const undoneEvent = await prisma.$transaction(async (tx) => {
      const matchMeta = await tx.match.findUnique({
        where: { id },
        include: { sport: { select: { slug: true } } },
      });
      if (!matchMeta) return null;

      const lastEvent = await tx.matchEvent.findFirst({
        where: {
          matchId: id,
          isUndone: false,
          eventType: { notIn: ["PERIOD_START", "PERIOD_END"] },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });

      if (!lastEvent) return null;

      await tx.matchEvent.update({
        where: { id: lastEvent.id },
        data: { isUndone: true },
      });

      if (
        matchMeta.sport.slug !== "soccer" &&
        lastEvent.eventType === "SPORT_ACTION" &&
        lastEvent.payloadJson &&
        typeof lastEvent.payloadJson === "object"
      ) {
        const payload = lastEvent.payloadJson as {
          prevState?: Record<string, unknown>;
          prevHomeScore?: number;
          prevAwayScore?: number;
          prevPhase?: MatchPhaseType;
        };
        const overlay = normalizeOverlayState(matchMeta.activeOverlayBannerJson);
        overlay.activeBanner = null;

        await tx.match.update({
          where: { id },
          data: {
            ...(payload.prevState !== undefined
              ? { sportStateJson: payload.prevState as unknown as object }
              : {}),
            ...(typeof payload.prevHomeScore === "number"
              ? { homeScore: payload.prevHomeScore }
              : {}),
            ...(typeof payload.prevAwayScore === "number"
              ? { awayScore: payload.prevAwayScore }
              : {}),
            ...(payload.prevPhase ? { phase: payload.prevPhase } : {}),
            activeOverlayBannerJson: overlay as unknown as object,
          },
        });
      } else {
        await recalculateMatchFromHistory(tx, id);

        const m = await tx.match.findUnique({ where: { id } });
        if (m) {
          const overlay = normalizeOverlayState(m.activeOverlayBannerJson);
          if (
            overlay.activeBanner &&
            "eventId" in overlay.activeBanner &&
            overlay.activeBanner.eventId === lastEvent.id
          ) {
            overlay.activeBanner = null;
            await tx.match.update({
              where: { id },
              data: { activeOverlayBannerJson: overlay as unknown as object },
            });
          }
        }
      }

      return lastEvent;
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ undoneEvent, match });
  } catch (err) {
    console.error("POST /api/matches/[matchId]/undo error:", err);
    return NextResponse.json(
      { error: "Failed to undo last event" },
      { status: 500 }
    );
  }
}
