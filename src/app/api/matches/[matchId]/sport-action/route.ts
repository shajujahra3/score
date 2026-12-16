import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { realtimeHub } from "@/lib/realtime";
import { normalizeOverlayState } from "@/lib/types";
import {
  applyMultiSportAction,
  normalizeSportState,
} from "@/sports/registry";

const sportActionSchema = z
  .object({
    type: z.string().min(1).max(64),
  })
  .passthrough();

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
    const action = sportActionSchema.parse(body);

    const matchRecord = await prisma.match.findUnique({
      where: { id },
      include: {
        sport: true,
        homeTeam: true,
        awayTeam: true,
      },
    });

    if (!matchRecord) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const slug = matchRecord.sport.slug;
    const prevState = normalizeSportState(slug, matchRecord.sportStateJson);

    const result = applyMultiSportAction(slug, prevState, action, {
      homeName: matchRecord.homeTeam.name,
      awayName: matchRecord.awayTeam.name,
      homeShort: matchRecord.homeTeam.shortName,
      awayShort: matchRecord.awayTeam.shortName,
      homeColor: matchRecord.homeTeam.primaryColor,
      awayColor: matchRecord.awayTeam.primaryColor,
    });

    if (!result) {
      return NextResponse.json(
        { error: `Sport "${slug}" does not support sport-action dispatch.` },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const overlay = normalizeOverlayState(matchRecord.activeOverlayBannerJson);
      if (result.banner) {
        overlay.activeBanner = result.banner;
      }

      // Skip logging noisy clock-tick toggles as undoable scoring events unless scoring/state changed
      const nonUndoableClockActions = new Set([
        "CLOCK_START",
        "CLOCK_PAUSE",
        "SHOT_CLOCK_TOGGLE",
      ]);

      if (!nonUndoableClockActions.has(action.type)) {
        await tx.matchEvent.create({
          data: {
            matchId: id,
            eventType: "SPORT_ACTION",
            minute: 0,
            stoppageMinute: 0,
            period: result.phase,
            notes: result.summary.slice(0, 250),
            payloadJson: {
              action,
              prevState,
              prevHomeScore: matchRecord.homeScore,
              prevAwayScore: matchRecord.awayScore,
              prevPhase: matchRecord.phase,
            } as unknown as object,
          },
        });
      }

      await tx.match.update({
        where: { id },
        data: {
          homeScore: result.homeScore,
          awayScore: result.awayScore,
          phase: result.phase,
          sportStateJson: result.state as unknown as object,
          activeOverlayBannerJson: overlay as unknown as object,
          ...(matchRecord.status === "SCHEDULED" ? { status: "LIVE" } : {}),
        },
      });
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ match, summary: result.summary });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/sport-action error:", err);
    return NextResponse.json(
      { error: "Failed to apply sport action" },
      { status: 500 }
    );
  }
}
