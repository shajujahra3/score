import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess, getAdminSession } from "@/lib/auth";
import { getHydratedMatch } from "@/lib/match-service";
import { realtimeHub } from "@/lib/realtime";

const updateMatchSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  venue: z.string().max(160).nullable().optional(),
  templateId: z.number().int().positive().nullable().optional(),
  status: z.enum(["SCHEDULED", "LIVE", "PAUSED", "FINISHED"]).optional(),
  halfDurationMinutes: z.number().int().min(1).max(120).optional(),
  extraTimeDurationMinutes: z.number().int().min(1).max(60).optional(),
  makeExclusiveLive: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }
    const match = await getHydratedMatch(id);
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    return NextResponse.json({ match });
  } catch (err) {
    console.error("GET /api/matches/[matchId] error:", err);
    return NextResponse.json({ error: "Failed to load match" }, { status: 500 });
  }
}

export async function PATCH(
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
    const data = updateMatchSchema.parse(body);

    await prisma.$transaction(async (tx) => {
      if (data.status === "LIVE" && data.makeExclusiveLive !== false) {
        await tx.match.updateMany({
          where: { status: "LIVE", id: { not: id } },
          data: { status: "PAUSED" },
        });
      }

      await tx.match.update({
        where: { id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.venue !== undefined ? { venue: data.venue } : {}),
          ...(data.templateId !== undefined ? { templateId: data.templateId } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.halfDurationMinutes !== undefined
            ? { halfDurationMinutes: data.halfDurationMinutes }
            : {}),
          ...(data.extraTimeDurationMinutes !== undefined
            ? { extraTimeDurationMinutes: data.extraTimeDurationMinutes }
            : {}),
        },
      });
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    if (data.status === "LIVE") {
      await realtimeHub.broadcastLiveMatchSwitch(id);
    }

    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/matches/[matchId] error:", err);
    return NextResponse.json({ error: "Failed to update match" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json(
        { error: "Only the main administrator can delete matches." },
        { status: 403 }
      );
    }

    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    await prisma.match.delete({ where: { id } });
    await realtimeHub.broadcastLiveMatchSwitch();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/matches/[matchId] error:", err);
    return NextResponse.json({ error: "Failed to delete match" }, { status: 500 });
  }
}
