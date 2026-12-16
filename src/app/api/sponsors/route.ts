import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { realtimeHub } from "@/lib/realtime";

const createSponsorSchema = z.object({
  name: z.string().min(1).max(120),
  logoUrl: z.string().min(1).max(512),
  placement: z
    .enum(["SCOREBUG_CORNER", "LOWER_THIRD", "LINEUP_FOOTER", "ROTATING_STRIP"])
    .default("SCOREBUG_CORNER"),
  displayDurationSec: z.number().int().min(3).max(120).default(10),
  isActive: z.boolean().default(true),
  isGlobal: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const where =
      user && user.role !== "SUPER_ADMIN"
        ? { OR: [{ ownerId: user.id }, { isGlobal: true }] }
        : undefined;

    const sponsors = await prisma.sponsor.findMany({
      where,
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
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const data = createSponsorSchema.parse(body);

    const isGlobal =
      user.role === "SUPER_ADMIN" ? (data.isGlobal ?? true) : false;

    const sponsor = await prisma.sponsor.create({
      data: {
        name: data.name,
        logoUrl: data.logoUrl,
        placement: data.placement,
        displayDurationSec: data.displayDurationSec,
        isActive: data.isActive,
        ownerId: user.id,
        isGlobal,
      },
    });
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
