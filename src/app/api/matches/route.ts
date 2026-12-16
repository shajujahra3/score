import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSportAllowed } from "@/lib/auth";
import { getHydratedMatch } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { DEFAULT_OVERLAY_STATE } from "@/lib/types";
import { ensureSport, formatApiError } from "@/lib/ensure-sport";
import {
  createInitialSportState,
  getSportCatalogMeta,
} from "@/sports/registry";

const createMatchSchema = z.object({
  sportSlug: z.string().default("soccer"),
  templateId: z.number().int().positive().nullable().optional(),
  title: z.string().min(1).max(160),
  venue: z.string().max(160).nullable().optional(),
  homeTeamId: z.number().int().positive(),
  awayTeamId: z.number().int().positive(),
  halfDurationMinutes: z.number().int().min(1).max(120).default(45),
  extraTimeDurationMinutes: z.number().int().min(1).max(60).default(15),
  goLiveNow: z.boolean().default(false),
  makeExclusiveLive: z.boolean().default(false),
  homeStarterIds: z.array(z.number().int().positive()).optional(),
  awayStarterIds: z.array(z.number().int().positive()).optional(),
  sportConfig: z.record(z.unknown()).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const sportSlug = searchParams.get("sport") || undefined;

    const where: Record<string, unknown> = {};
    if (sportSlug && sportSlug !== "all") {
      where.sport = { slug: sportSlug };
    }

    if (user && user.role !== "SUPER_ADMIN") {
      const accessClauses: Record<string, unknown>[] = [
        { ownerId: user.id },
        { controllers: { some: { userId: user.id } } },
      ];
      if (user.role === "PRODUCER") {
        accessClauses.push({ ownerId: null });
      }
      where.OR = accessClauses;
    }

    const matches = await prisma.match.findMany({
      where,
      include: {
        sport: true,
        homeTeam: true,
        awayTeam: true,
        template: { select: { id: true, name: true, themePreset: true } },
        owner: { select: { id: true, username: true, displayName: true } },
        controllers: {
          include: {
            user: {
              select: { id: true, username: true, displayName: true, role: true },
            },
          },
        },
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    });

    const statusRank: Record<string, number> = {
      LIVE: 0,
      PAUSED: 1,
      SCHEDULED: 2,
      FINISHED: 3,
    };
    matches.sort(
      (a, b) => (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9)
    );

    return NextResponse.json({ matches });
  } catch (err) {
    console.error("GET /api/matches error:", err);
    return NextResponse.json(
      { error: "Failed to load matches" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const data = createMatchSchema.parse(body);

    if (!isSportAllowed(user, data.sportSlug)) {
      return NextResponse.json(
        {
          error: `Your account does not have permission to create "${data.sportSlug}" matches.`,
        },
        { status: 403 }
      );
    }

    if (data.homeTeamId === data.awayTeamId) {
      return NextResponse.json(
        { error: "Home and away teams must be different" },
        { status: 400 }
      );
    }

    // Enforce concurrent live game quota for non-super-admins
    if (data.goLiveNow && user.role !== "SUPER_ADMIN") {
      const currentLive = await prisma.match.count({
        where: { ownerId: user.id, status: "LIVE" },
      });
      if (currentLive >= user.maxLiveGames) {
        return NextResponse.json(
          {
            error: `Live game limit reached (${user.maxLiveGames} simultaneous live games). Pause or finish an active game first.`,
          },
          { status: 403 }
        );
      }
    }

    const sport = await ensureSport(data.sportSlug);
    const sportMeta = getSportCatalogMeta(sport.slug);

    let templateId = data.templateId ?? null;
    if (!templateId) {
      const defTpl = await prisma.template.findFirst({
        where: {
          sportId: sport.id,
          ...(user.role === "SUPER_ADMIN"
            ? {}
            : { OR: [{ ownerId: user.id }, { isGlobal: true }] }),
        },
        orderBy: [{ isDefault: "desc" }, { id: "asc" }],
      });
      if (defTpl) {
        templateId = defTpl.id;
      } else {
        // Fallback to any global default template so custom colors/logos still apply
        const fallbackTpl = await prisma.template.findFirst({
          where: { isGlobal: true },
          orderBy: [{ isDefault: "desc" }, { id: "asc" }],
        });
        templateId = fallbackTpl?.id ?? null;
      }
    }

    const [homePlayers, awayPlayers] = await Promise.all([
      prisma.player.findMany({
        where: { teamId: data.homeTeamId, isActive: true },
        orderBy: [{ jerseyNumber: "asc" }, { id: "asc" }],
      }),
      prisma.player.findMany({
        where: { teamId: data.awayTeamId, isActive: true },
        orderBy: [{ jerseyNumber: "asc" }, { id: "asc" }],
      }),
    ]);

    const initialSportState = createInitialSportState(
      sport.slug,
      data.sportConfig
    );

    // Pre-populate Cricket opening batters/bowler or Padel pair labels if players exist
    if (sport.slug === "cricket" && initialSportState) {
      if (homePlayers[0]) {
        (initialSportState.striker as Record<string, unknown>).name =
          homePlayers[0].displayName || homePlayers[0].name;
        (initialSportState.striker as Record<string, unknown>).playerId =
          homePlayers[0].id;
      }
      if (homePlayers[1]) {
        (initialSportState.nonStriker as Record<string, unknown>).name =
          homePlayers[1].displayName || homePlayers[1].name;
        (initialSportState.nonStriker as Record<string, unknown>).playerId =
          homePlayers[1].id;
      }
      if (awayPlayers[0]) {
        (initialSportState.bowler as Record<string, unknown>).name =
          awayPlayers[0].displayName || awayPlayers[0].name;
        (initialSportState.bowler as Record<string, unknown>).playerId =
          awayPlayers[0].id;
      }
    } else if (sport.slug === "padel" && initialSportState) {
      if (homePlayers.length > 0) {
        initialSportState.homePairLabel = homePlayers
          .slice(0, 2)
          .map((p) => p.displayName || p.name)
          .join(" / ");
      }
      if (awayPlayers.length > 0) {
        initialSportState.awayPairLabel = awayPlayers
          .slice(0, 2)
          .map((p) => p.displayName || p.name)
          .join(" / ");
      }
    }

    const match = await prisma.$transaction(async (tx) => {
      if (data.goLiveNow && data.makeExclusiveLive) {
        await tx.match.updateMany({
          where: {
            status: "LIVE",
            ...(user.role === "SUPER_ADMIN" ? {} : { ownerId: user.id }),
          },
          data: { status: "PAUSED" },
        });
      }

      const created = await tx.match.create({
        data: {
          sportId: sport.id,
          ownerId: user.id,
          templateId,
          title: data.title,
          venue: data.venue ?? null,
          homeTeamId: data.homeTeamId,
          awayTeamId: data.awayTeamId,
          halfDurationMinutes: data.halfDurationMinutes,
          extraTimeDurationMinutes: data.extraTimeDurationMinutes,
          status: data.goLiveNow ? "LIVE" : "SCHEDULED",
          phase: sport.slug === "soccer" ? "PRE_MATCH" : "FIRST_HALF",
          clockSeconds: 0,
          stoppageMinutes: 0,
          clockRunning: false,
          clockStartedAt: null,
          activeOverlayBannerJson: DEFAULT_OVERLAY_STATE as unknown as object,
          ...(initialSportState
            ? { sportStateJson: initialSportState as unknown as object }
            : {}),
        },
      });

      const maxStarters = sportMeta.maxStarters;
      const homeStarterSet = new Set(
        data.homeStarterIds && data.homeStarterIds.length > 0
          ? data.homeStarterIds
          : homePlayers.slice(0, maxStarters).map((p) => p.id)
      );
      const awayStarterSet = new Set(
        data.awayStarterIds && data.awayStarterIds.length > 0
          ? data.awayStarterIds
          : awayPlayers.slice(0, maxStarters).map((p) => p.id)
      );

      const lineupData = [
        ...homePlayers.map((p) => ({
          matchId: created.id,
          teamId: data.homeTeamId,
          playerId: p.id,
          jerseyNumber: p.jerseyNumber,
          isStarter: homeStarterSet.has(p.id),
          isOnPitch: homeStarterSet.has(p.id),
        })),
        ...awayPlayers.map((p) => ({
          matchId: created.id,
          teamId: data.awayTeamId,
          playerId: p.id,
          jerseyNumber: p.jerseyNumber,
          isStarter: awayStarterSet.has(p.id),
          isOnPitch: awayStarterSet.has(p.id),
        })),
      ];

      if (lineupData.length > 0) {
        await tx.matchLineup.createMany({ data: lineupData });
      }

      return created;
    });

    if (data.goLiveNow) {
      await realtimeHub.broadcastLiveMatchSwitch(match.id);
      await realtimeHub.broadcastUserLiveSwitch(user.id, match.id);
    }

    const hydrated = await getHydratedMatch(match.id);
    return NextResponse.json({ match: hydrated }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches error:", err);
    return NextResponse.json(
      { error: formatApiError(err, "Failed to create match") },
      { status: 500 }
    );
  }
}
