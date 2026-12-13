import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { realtimeHub } from "@/lib/realtime";
import { getSportDefinition } from "@/sports/registry";
import { normalizeOverlayState, type MatchPhaseType } from "@/lib/types";

const clockActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("pause") }),
  z.object({ action: z.literal("resume") }),
  z.object({
    action: z.literal("set_clock"),
    minutes: z.number().int().min(0).max(200),
    seconds: z.number().int().min(0).max(59),
  }),
  z.object({
    action: z.literal("set_stoppage"),
    stoppageMinutes: z.number().int().min(0).max(99),
  }),
  z.object({
    action: z.literal("next_phase"),
    allowExtraTime: z.boolean().optional(),
    autoStartClock: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("set_phase"),
    phase: z.enum([
      "PRE_MATCH",
      "FIRST_HALF",
      "HALF_TIME",
      "SECOND_HALF",
      "EXTRA_TIME_1",
      "EXTRA_TIME_BREAK",
      "EXTRA_TIME_2",
      "PENALTIES",
      "FULL_TIME",
    ]),
    resetClockToPhaseStart: z.boolean().optional(),
    autoStartClock: z.boolean().optional(),
  }),
]);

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
    const payload = clockActionSchema.parse(body);

    const existing = await prisma.match.findUnique({
      where: { id },
      include: { sport: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const sport = getSportDefinition(existing.sport.slug);
    const now = new Date();
    const elapsedSeconds = sport.computeElapsedSeconds(
      {
        clockSeconds: existing.clockSeconds,
        clockRunning: existing.clockRunning,
        clockStartedAt: existing.clockStartedAt,
        phase: existing.phase as MatchPhaseType,
        halfDurationMinutes: existing.halfDurationMinutes,
        extraTimeDurationMinutes: existing.extraTimeDurationMinutes,
        stoppageMinutes: existing.stoppageMinutes,
      },
      now.getTime()
    );

    const overlayState = normalizeOverlayState(existing.activeOverlayBannerJson);

    if (payload.action === "start" || payload.action === "resume") {
      const nextPhase =
        existing.phase === "PRE_MATCH"
          ? "FIRST_HALF"
          : existing.phase === "HALF_TIME"
            ? "SECOND_HALF"
            : existing.phase === "EXTRA_TIME_BREAK"
              ? "EXTRA_TIME_2"
              : existing.phase;

      const phaseMeta = sport.getPhaseMeta(nextPhase as MatchPhaseType);
      const startSec =
        nextPhase !== existing.phase
          ? phaseMeta.startClockSeconds(
              existing.halfDurationMinutes,
              existing.extraTimeDurationMinutes
            )
          : elapsedSeconds;

      await prisma.match.update({
        where: { id },
        data: {
          status: "LIVE",
          phase: nextPhase,
          clockSeconds: startSec,
          clockRunning: true,
          clockStartedAt: now,
          ...(nextPhase !== existing.phase ? { stoppageMinutes: 0 } : {}),
        },
      });
    } else if (payload.action === "pause") {
      await prisma.match.update({
        where: { id },
        data: {
          clockSeconds: elapsedSeconds,
          clockRunning: false,
          clockStartedAt: null,
        },
      });
    } else if (payload.action === "set_clock") {
      const totalSeconds = payload.minutes * 60 + payload.seconds;
      await prisma.match.update({
        where: { id },
        data: {
          clockSeconds: totalSeconds,
          clockStartedAt: existing.clockRunning ? now : null,
        },
      });
    } else if (payload.action === "set_stoppage") {
      await prisma.match.update({
        where: { id },
        data: {
          stoppageMinutes: payload.stoppageMinutes,
        },
      });
    } else if (payload.action === "next_phase" || payload.action === "set_phase") {
      const isTied = existing.homeScore === existing.awayScore;
      const targetPhase: MatchPhaseType =
        payload.action === "next_phase"
          ? sport.getNextPhase(
              existing.phase as MatchPhaseType,
              isTied,
              payload.allowExtraTime ?? false
            )
          : payload.phase;

      const meta = sport.getPhaseMeta(targetPhase);
      const shouldReset =
        payload.action === "next_phase"
          ? true
          : (payload.resetClockToPhaseStart ?? true);

      const newClockSeconds = shouldReset
        ? meta.startClockSeconds(
            existing.halfDurationMinutes,
            existing.extraTimeDurationMinutes
          )
        : elapsedSeconds;

      const shouldRun = Boolean(payload.autoStartClock && meta.clockActive);

      const nextOverlay = { ...overlayState };
      if (targetPhase === "PENALTIES") {
        nextOverlay.showPenaltyTracker = true;
      }

      const nextStatus =
        targetPhase === "FULL_TIME"
          ? "FINISHED"
          : targetPhase === "PRE_MATCH"
            ? existing.status
            : "LIVE";

      await prisma.$transaction(async (tx) => {
        await tx.match.update({
          where: { id },
          data: {
            phase: targetPhase,
            status: nextStatus,
            clockSeconds: newClockSeconds,
            stoppageMinutes: 0,
            clockRunning: shouldRun,
            clockStartedAt: shouldRun ? now : null,
            activeOverlayBannerJson: nextOverlay as unknown as object,
          },
        });

        await tx.matchEvent.create({
          data: {
            matchId: id,
            eventType: meta.clockActive ? "PERIOD_START" : "PERIOD_END",
            minute: Math.floor(newClockSeconds / 60),
            stoppageMinute: 0,
            period: targetPhase,
            notes: `Phase changed to ${meta.label}`,
          },
        });
      });
    }

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/clock error:", err);
    return NextResponse.json({ error: "Clock update failed" }, { status: 500 });
  }
}
