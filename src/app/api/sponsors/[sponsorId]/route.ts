import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { realtimeHub } from "@/lib/realtime";

const updateSponsorSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  logoUrl: z.string().min(1).max(512).optional(),
  placement: z
    .enum(["SCOREBUG_CORNER", "LOWER_THIRD", "LINEUP_FOOTER", "ROTATING_STRIP"])
    .optional(),
  displayDurationSec: z.number().int().min(3).max(120).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sponsorId: string }> }
) {
  try {
    const { sponsorId } = await context.params;
    const id = Number(sponsorId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid sponsor ID" }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSponsorSchema.parse(body);

    const sponsor = await prisma.sponsor.update({
      where: { id },
      data,
    });
    await realtimeHub.broadcastAllActiveMatches();

    return NextResponse.json({ sponsor });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/sponsors/[sponsorId] error:", err);
    return NextResponse.json({ error: "Failed to update sponsor" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ sponsorId: string }> }
) {
  try {
    const { sponsorId } = await context.params;
    const id = Number(sponsorId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid sponsor ID" }, { status: 400 });
    }

    await prisma.sponsor.delete({ where: { id } });
    await realtimeHub.broadcastAllActiveMatches();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/sponsors/[sponsorId] error:", err);
    return NextResponse.json({ error: "Failed to delete sponsor" }, { status: 500 });
  }
}
