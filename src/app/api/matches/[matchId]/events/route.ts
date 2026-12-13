import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { recalculateMatchFromHistory } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { getSportDefinition } from "@/sports/registry";
import {
  normalizeOverlayState,
  type ActiveBanner,
  type MatchPhaseType,
} from "@/lib/types";

const createEventSchema = z.object({
  eventType: z.enum([
    "GOAL",
    "OWN_GOAL",
    "PENALTY_GOAL",
    "PENALTY_MISS",
    "YELLOW_CARD",
    "SECOND_YELLOW_RED",
    "RED_CARD",
    "SUBSTITUTION",
    "SCORE_OVERRIDE",
  ]),
  teamId: z.number().int().positive().nullable().optional(),
  playerId: z.number().int().positive().nullable().optional(),
  secondaryPlayerId: z.number().int().positive().nullable().optional(),
  minute: z.number().int().min(0).max(200).optional(),
  stoppageMinute: z.number().int().min(0).max(30).optional(),
  notes: z.string().max(255).nullable().optional(),
  homeScore: z.number().int().min(0).max(99).optional(),
  awayScore: z.number().int().min(0).max(99).optional(),
  autoPromoteSecondYellow: z.boolean().default(true),
  triggerBanner: z.boolean().default(true),
  bannerDurationMs: z.number().int().min(2000).max(30000).default(7500),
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
    const data = createEventSchema.parse(body);

    const existing = await prisma.match.findUnique({
      where: { id },
      include: {
        sport: true,
        homeTeam: true,
        awayTeam: true,
        lineups: { include: { player: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const sport = getSportDefinition(existing.sport.slug);
    const formattedClock = sport.formatClock({
      clockSeconds: existing.clockSeconds,
      clockRunning: existing.clockRunning,
      clockStartedAt: existing.clockStartedAt,
      phase: existing.phase as MatchPhaseType,
      halfDurationMinutes: existing.halfDurationMinutes,
      extraTimeDurationMinutes: existing.extraTimeDurationMinutes,
      stoppageMinutes: existing.stoppageMinutes,
    });

    const eventMinute = data.minute ?? formattedClock.minute;
    const eventStoppage = data.stoppageMinute ?? formattedClock.stoppageMinute;

    let resolvedEventType = data.eventType;
    if (
      resolvedEventType === "YELLOW_CARD" &&
      data.autoPromoteSecondYellow &&
      data.playerId
    ) {
      const lineupRow = existing.lineups.find((l) => l.playerId === data.playerId);
      if (lineupRow && lineupRow.yellowCards >= 1) {
        resolvedEventType = "SECOND_YELLOW_RED";
      }
    }

    const notesPayload =
      resolvedEventType === "SCORE_OVERRIDE"
        ? JSON.stringify({
            homeScore: data.homeScore ?? existing.homeScore,
            awayScore: data.awayScore ?? existing.awayScore,
            reason: data.notes ?? "Manual score adjustment",
          })
        : (data.notes ?? null);

    const createdEvent = await prisma.$transaction(async (tx) => {
      const ev = await tx.matchEvent.create({
        data: {
          matchId: id,
          teamId: data.teamId ?? null,
          playerId: data.playerId ?? null,
          secondaryPlayerId: data.secondaryPlayerId ?? null,
          eventType: resolvedEventType,
          minute: eventMinute,
          stoppageMinute: eventStoppage,
          period: existing.phase,
          notes: notesPayload,
        },
        include: {
          team: true,
          player: true,
          secondaryPlayer: true,
        },
      });

      const scores = await recalculateMatchFromHistory(tx, id);

      if (data.triggerBanner) {
        const currentOverlay = normalizeOverlayState(
          existing.activeOverlayBannerJson
        );
        const minuteLabel = sport.formatEventMinute(
          eventMinute,
          eventStoppage,
          existing.phase,
          existing.halfDurationMinutes,
          existing.extraTimeDurationMinutes
        );

        let banner: ActiveBanner | null = null;
        const scoringTeam =
          resolvedEventType === "OWN_GOAL"
            ? ev.teamId === existing.homeTeamId
              ? existing.awayTeam
              : existing.homeTeam
            : ev.team ??
              (ev.teamId === existing.homeTeamId
                ? existing.homeTeam
                : existing.awayTeam);

        if (
          resolvedEventType === "GOAL" ||
          resolvedEventType === "OWN_GOAL" ||
          resolvedEventType === "PENALTY_GOAL"
        ) {
          banner = {
            type: "GOAL",
            id: `goal-${ev.id}-${Date.now()}`,
            eventId: ev.id,
            teamId: scoringTeam.id,
            teamName: scoringTeam.name,
            teamShortName: scoringTeam.shortName,
            teamLogoUrl: scoringTeam.logoUrl,
            teamPrimaryColor: scoringTeam.primaryColor,
            teamSecondaryColor: scoringTeam.secondaryColor,
            scorerName:
              ev.player?.displayName || ev.player?.name || scoringTeam.name,
            jerseyNumber: ev.player?.jerseyNumber ?? null,
            assistName:
              ev.secondaryPlayer?.displayName ||
              ev.secondaryPlayer?.name ||
              null,
            minuteLabel,
            goalVariant: resolvedEventType,
            homeScore: scores.homeScore,
            awayScore: scores.awayScore,
            triggeredAt: new Date().toISOString(),
            durationMs: data.bannerDurationMs,
          };
        } else if (
          resolvedEventType === "YELLOW_CARD" ||
          resolvedEventType === "SECOND_YELLOW_RED" ||
          resolvedEventType === "RED_CARD"
        ) {
          const cardTeam = ev.team ?? existing.homeTeam;
          banner = {
            type: "CARD",
            id: `card-${ev.id}-${Date.now()}`,
            eventId: ev.id,
            teamId: cardTeam.id,
            teamName: cardTeam.name,
            teamShortName: cardTeam.shortName,
            teamLogoUrl: cardTeam.logoUrl,
            teamPrimaryColor: cardTeam.primaryColor,
            playerName:
              ev.player?.displayName || ev.player?.name || "Team Official",
            jerseyNumber: ev.player?.jerseyNumber ?? null,
            cardType: resolvedEventType,
            minuteLabel,
            triggeredAt: new Date().toISOString(),
            durationMs: data.bannerDurationMs,
          };
        } else if (resolvedEventType === "SUBSTITUTION") {
          const subTeam = ev.team ?? existing.homeTeam;
          banner = {
            type: "SUBSTITUTION",
            id: `sub-${ev.id}-${Date.now()}`,
            eventId: ev.id,
            teamId: subTeam.id,
            teamName: subTeam.name,
            teamShortName: subTeam.shortName,
            teamLogoUrl: subTeam.logoUrl,
            teamPrimaryColor: subTeam.primaryColor,
            playerInName:
              ev.player?.displayName || ev.player?.name || "Incoming Player",
            playerInNumber: ev.player?.jerseyNumber ?? null,
            playerOutName:
              ev.secondaryPlayer?.displayName ||
              ev.secondaryPlayer?.name ||
              "Outgoing Player",
            playerOutNumber: ev.secondaryPlayer?.jerseyNumber ?? null,
            minuteLabel,
            triggeredAt: new Date().toISOString(),
            durationMs: data.bannerDurationMs,
          };
        }

        if (banner) {
          await tx.match.update({
            where: { id },
            data: {
              activeOverlayBannerJson: {
                ...currentOverlay,
                activeBanner: banner,
              } as unknown as object,
            },
          });
        }
      }

      return ev;
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ event: createdEvent, match }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/events error:", err);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
