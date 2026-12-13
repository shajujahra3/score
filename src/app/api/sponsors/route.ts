import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { realtimeHub } from "@/lib/realtime";

const createSponsorSchema = z.object({
  name: z.string().min(1).max(120),
  logoUrl: z.string().min(1).max(512),
  placement: z
    .enum(["SCOREBUG_CORNER", "LOWER_THIRD", "LINEUP_FOOTER", "ROTATING_STRIP"])
    .default("SCOREBUG_CORNER"),
  displayDurationSec: z.number().int().min(3).max(120).default(10),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const sponsors = await prisma.sponsor.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ sponsors });
  } catch (err) {
    console.error("GET /api/sponsors error:", err);
    return NextResponse.json({ error: "Failed to load sponsors" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = createSponsorSchema.parse(body);

    const sponsor = await prisma.sponsor.create({ data });
    await realtimeHub.broadcastAllActiveMatches();

    return NextResponse.json({ sponsor }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/sponsors error:", err);
    return NextResponse.json({ error: "Failed to create sponsor" }, { status: 500 });
  }
}
