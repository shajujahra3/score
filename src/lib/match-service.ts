import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  normalizeOverlayState,
  normalizeTemplateLayout,
  type HydratedMatch,
  type MatchEventTypeValue,
  type PenaltyKickResultType,
  type SponsorPlacementType,
  type ThemePresetType,
} from "@/lib/types";
import { getSportDefinition } from "@/sports/registry";

export async function getHydratedMatch(matchId: number): Promise<HydratedMatch | null> {
  const [match, sponsors] = await Promise.all([
    prisma.match.findUnique({
      where: { id: matchId },
      include: {
        sport: true,
        homeTeam: true,
        awayTeam: true,
        template: true,
        lineups: {
          include: { player: true },
          orderBy: [{ isStarter: "desc" }, { jerseyNumber: "asc" }],
        },
        events: {
          include: {
            team: true,
            player: true,
            secondaryPlayer: true,
          },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        },
        penaltyKicks: {
          include: { player: true },
          orderBy: [{ kickOrder: "asc" }, { id: "asc" }],
        },
      },
    }),
    prisma.sponsor.findMany({
      where: { isActive: true },
      orderBy: { id: "asc" },
    }),
  ]);

  if (!match) return null;

  const homeRedCards = match.lineups.filter(
    (l) => l.teamId === match.homeTeamId && l.redCard
  ).length;
  const awayRedCards = match.lineups.filter(
    (l) => l.teamId === match.awayTeamId && l.redCard
  ).length;

  return {
    id: match.id,
    sportId: match.sportId,
    sportSlug: match.sport.slug,
    sportName: match.sport.name,
    ownerId: match.ownerId,
    templateId: match.templateId,
    title: match.title,
    venue: match.venue,
    homeTeamId: match.homeTeamId,
    awayTeamId: match.awayTeamId,
    homeScore: match.homeScore,
    awayScore: match.awayScore,
    homePenalties: match.homePenalties,
    awayPenalties: match.awayPenalties,
    status: match.status,
    phase: match.phase,
    halfDurationMinutes: match.halfDurationMinutes,
    extraTimeDurationMinutes: match.extraTimeDurationMinutes,
    clockSeconds: match.clockSeconds,
    stoppageMinutes: match.stoppageMinutes,
    clockRunning: match.clockRunning,
    clockStartedAt: match.clockStartedAt ? match.clockStartedAt.toISOString() : null,
    overlayState: normalizeOverlayState(match.activeOverlayBannerJson),
    sportState:
      match.sportStateJson && typeof match.sportStateJson === "object"
        ? (match.sportStateJson as Record<string, unknown>)
        : null,
    homeTeam: {
      id: match.homeTeam.id,
      sportId: match.homeTeam.sportId,
      name: match.homeTeam.name,
      shortName: match.homeTeam.shortName,
      logoUrl: match.homeTeam.logoUrl,
      primaryColor: match.homeTeam.primaryColor,
      secondaryColor: match.homeTeam.secondaryColor,
      textColor: match.homeTeam.textColor,
    },
    awayTeam: {
      id: match.awayTeam.id,
      sportId: match.awayTeam.sportId,
      name: match.awayTeam.name,
      shortName: match.awayTeam.shortName,
      logoUrl: match.awayTeam.logoUrl,
      primaryColor: match.awayTeam.primaryColor,
      secondaryColor: match.awayTeam.secondaryColor,
      textColor: match.awayTeam.textColor,
    },
    template: match.template
      ? {
          id: match.template.id,
          sportId: match.template.sportId,
          name: match.template.name,
          themePreset: match.template.themePreset as ThemePresetType,
          layoutJson: normalizeTemplateLayout(match.template.layoutJson),
          isDefault: match.template.isDefault,
        }
      : null,
    lineups: match.lineups.map((l) => ({
      id: l.id,
      matchId: l.matchId,
      teamId: l.teamId,
      playerId: l.playerId,
      jerseyNumber: l.jerseyNumber,
      isStarter: l.isStarter,
      isOnPitch: l.isOnPitch,
      formationX: l.formationX,
      formationY: l.formationY,
      yellowCards: l.yellowCards,
      redCard: l.redCard,
      subbedInMinute: l.subbedInMinute,
      subbedOutMinute: l.subbedOutMinute,
      player: {
        id: l.player.id,
        teamId: l.player.teamId,
        jerseyNumber: l.player.jerseyNumber,
        name: l.player.name,
        displayName: l.player.displayName,
        position: l.player.position,
        photoUrl: l.player.photoUrl,
        isActive: l.player.isActive,
      },
    })),
    events: match.events.map((e) => ({
      id: e.id,
      matchId: e.matchId,
      teamId: e.teamId,
      playerId: e.playerId,
      secondaryPlayerId: e.secondaryPlayerId,
      eventType: e.eventType as MatchEventTypeValue,
      minute: e.minute,
      stoppageMinute: e.stoppageMinute,
      period: e.period,
      notes: e.notes,
      isUndone: e.isUndone,
      createdAt: e.createdAt.toISOString(),
      team: e.team
        ? {
            id: e.team.id,
            sportId: e.team.sportId,
            name: e.team.name,
            shortName: e.team.shortName,
            logoUrl: e.team.logoUrl,
            primaryColor: e.team.primaryColor,
            secondaryColor: e.team.secondaryColor,
            textColor: e.team.textColor,
          }
        : null,
      player: e.player
        ? {
            id: e.player.id,
            teamId: e.player.teamId,
            jerseyNumber: e.player.jerseyNumber,
            name: e.player.name,
            displayName: e.player.displayName,
            position: e.player.position,
            photoUrl: e.player.photoUrl,
            isActive: e.player.isActive,
          }
        : null,
      secondaryPlayer: e.secondaryPlayer
        ? {
            id: e.secondaryPlayer.id,
            teamId: e.secondaryPlayer.teamId,
            jerseyNumber: e.secondaryPlayer.jerseyNumber,
            name: e.secondaryPlayer.name,
            displayName: e.secondaryPlayer.displayName,
            position: e.secondaryPlayer.position,
            photoUrl: e.secondaryPlayer.photoUrl,
            isActive: e.secondaryPlayer.isActive,
          }
        : null,
    })),
    penaltyKicks: match.penaltyKicks.map((k) => ({
      id: k.id,
      matchId: k.matchId,
      teamId: k.teamId,
      playerId: k.playerId,
      roundNumber: k.roundNumber,
      kickOrder: k.kickOrder,
      result: k.result as PenaltyKickResultType,
      createdAt: k.createdAt.toISOString(),
      player: k.player
        ? {
            id: k.player.id,
            teamId: k.player.teamId,
            jerseyNumber: k.player.jerseyNumber,
            name: k.player.name,
            displayName: k.player.displayName,
            position: k.player.position,
            photoUrl: k.player.photoUrl,
            isActive: k.player.isActive,
          }
        : null,
    })),
    sponsors: sponsors.map((s) => ({
      id: s.id,
      name: s.name,
      logoUrl: s.logoUrl,
      placement: s.placement as SponsorPlacementType,
      displayDurationSec: s.displayDurationSec,
      isActive: s.isActive,
    })),
    homeRedCards,
    awayRedCards,
    serverTime: new Date().toISOString(),
  };
}

export async function getLiveMatchId(): Promise<number | null> {
  const live = await prisma.match.findFirst({
    where: { status: "LIVE" },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  if (live) return live.id;

  const latest = await prisma.match.findFirst({
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  return latest?.id ?? null;
}

export async function getUserLiveMatchId(userId: number): Promise<number | null> {
  const whereOwnerOrController = {
    OR: [
      { ownerId: userId },
      { controllers: { some: { userId } } },
    ],
  };

  const live = await prisma.match.findFirst({
    where: { status: "LIVE", ...whereOwnerOrController },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  if (live) return live.id;

  const latest = await prisma.match.findFirst({
    where: whereOwnerOrController,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  return latest?.id ?? null;
}

/**
 * Deterministically recomputes match scores, penalty totals, cards, and pitch status
 * from non-undone events and shootout kicks inside a Prisma transaction.
 */
export async function recalculateMatchFromHistory(
  tx: Prisma.TransactionClient,
  matchId: number
) {
  const match = await tx.match.findUniqueOrThrow({
    where: { id: matchId },
    include: {
      sport: true,
      lineups: true,
      events: {
        where: { isUndone: false },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      },
      penaltyKicks: {
        orderBy: [{ kickOrder: "asc" }, { id: "asc" }],
      },
    },
  });

  const sportDef = getSportDefinition(match.sport.slug);
  const scores = sportDef.recalculateScores({
    homeTeamId: match.homeTeamId,
    awayTeamId: match.awayTeamId,
    events: match.events.map((e) => ({
      teamId: e.teamId,
      eventType: e.eventType as MatchEventTypeValue,
      isUndone: e.isUndone,
      notes: e.notes,
    })),
    penaltyKicks: match.penaltyKicks.map((k) => ({
      teamId: k.teamId,
      result: k.result as PenaltyKickResultType,
    })),
  });

  // Rebuild lineup flags deterministically from isStarter + active events
  const lineupState = new Map<
    number,
    {
      id: number;
      isOnPitch: boolean;
      yellowCards: number;
      redCard: boolean;
      subbedInMinute: number | null;
      subbedOutMinute: number | null;
    }
  >();

  for (const row of match.lineups) {
    lineupState.set(row.playerId, {
      id: row.id,
      isOnPitch: row.isStarter,
      yellowCards: 0,
      redCard: false,
      subbedInMinute: null,
      subbedOutMinute: null,
    });
  }

  for (const ev of match.events) {
    if (ev.eventType === "YELLOW_CARD" && ev.playerId) {
      const entry = lineupState.get(ev.playerId);
      if (entry) entry.yellowCards += 1;
    } else if (ev.eventType === "SECOND_YELLOW_RED" && ev.playerId) {
      const entry = lineupState.get(ev.playerId);
      if (entry) {
        entry.yellowCards = Math.max(2, entry.yellowCards + 1);
        entry.redCard = true;
        entry.isOnPitch = false;
      }
    } else if (ev.eventType === "RED_CARD" && ev.playerId) {
      const entry = lineupState.get(ev.playerId);
      if (entry) {
        entry.redCard = true;
        entry.isOnPitch = false;
      }
    } else if (ev.eventType === "SUBSTITUTION") {
      // Convention: playerId = player coming IN, secondaryPlayerId = player going OUT
      if (ev.secondaryPlayerId) {
        const outEntry = lineupState.get(ev.secondaryPlayerId);
        if (outEntry) {
          outEntry.isOnPitch = false;
          outEntry.subbedOutMinute = ev.minute;
        }
      }
      if (ev.playerId) {
        const inEntry = lineupState.get(ev.playerId);
        if (inEntry) {
          inEntry.isOnPitch = true;
          inEntry.subbedInMinute = ev.minute;
        }
      }
    }
  }

  await Promise.all([
    tx.match.update({
      where: { id: matchId },
      data: {
        homeScore: scores.homeScore,
        awayScore: scores.awayScore,
        homePenalties: scores.homePenalties,
        awayPenalties: scores.awayPenalties,
      },
    }),
    ...Array.from(lineupState.values()).map((entry) =>
      tx.matchLineup.update({
        where: { id: entry.id },
        data: {
          isOnPitch: entry.isOnPitch,
          yellowCards: entry.yellowCards,
          redCard: entry.redCard,
          subbedInMinute: entry.subbedInMinute,
          subbedOutMinute: entry.subbedOutMinute,
        },
      })
    ),
  ]);

  return scores;
}
