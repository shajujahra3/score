import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getHydratedMatch } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";
import { DEFAULT_OVERLAY_STATE } from "@/lib/types";
import { ensureSport, formatApiError } from "@/lib/ensure-sport";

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
  homeStarterIds: z.array(z.number().int().positive()).optional(),
  awayStarterIds: z.array(z.number().int().positive()).optional(),
});

export async function GET() {
  try {
    const matches = await prisma.match.findMany({
      include: {
        sport: true,
        homeTeam: true,
        awayTeam: true,
        template: { select: { id: true, name: true, themePreset: true } },
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    });

    // Sort LIVE first
    const statusRank: Record<string, number> = {
      LIVE: 0,
      PAUSED: 1,
      SCHEDULED: 2,
      FINISHED: 3,
    };
    matches.sort((a, b) => (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9));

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
    const body = await request.json();
    const data = createMatchSchema.parse(body);

    if (data.homeTeamId === data.awayTeamId) {
      return NextResponse.json(
        { error: "Home and away teams must be different" },
        { status: 400 }
      );
    }

    const sport = await ensureSport(data.sportSlug);

    let templateId = data.templateId ?? null;
    if (!templateId) {
      const defTpl = await prisma.template.findFirst({
        where: { sportId: sport.id },
        orderBy: [{ isDefault: "desc" }, { id: "asc" }],
      });
      templateId = defTpl?.id ?? null;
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

    const match = await prisma.$transaction(async (tx) => {
      if (data.goLiveNow) {
        await tx.match.updateMany({
          where: { status: "LIVE" },
          data: { status: "PAUSED" },
        });
      }

      const created = await tx.match.create({
        data: {
          sportId: sport.id,
          templateId,
          title: data.title,
          venue: data.venue ?? null,
          homeTeamId: data.homeTeamId,
          awayTeamId: data.awayTeamId,
          halfDurationMinutes: data.halfDurationMinutes,
          extraTimeDurationMinutes: data.extraTimeDurationMinutes,
          status: data.goLiveNow ? "LIVE" : "SCHEDULED",
          phase: "PRE_MATCH",
          clockSeconds: 0,
          stoppageMinutes: 0,
          clockRunning: false,
          clockStartedAt: null,
          activeOverlayBannerJson: DEFAULT_OVERLAY_STATE as unknown as object,
        },
      });

      const homeStarterSet = new Set(
        data.homeStarterIds && data.homeStarterIds.length > 0
          ? data.homeStarterIds
          : homePlayers.slice(0, 11).map((p) => p.id)
      );
      const awayStarterSet = new Set(
        data.awayStarterIds && data.awayStarterIds.length > 0
          ? data.awayStarterIds
          : awayPlayers.slice(0, 11).map((p) => p.id)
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
