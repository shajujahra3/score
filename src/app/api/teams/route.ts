import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSportAllowed } from "@/lib/auth";
import { ensureSport, formatApiError } from "@/lib/ensure-sport";

const playerInputSchema = z.object({
  jerseyNumber: z.number().int().min(0).max(99),
  name: z.string().min(1).max(120),
  displayName: z.string().max(80).nullable().optional(),
  position: z.string().min(1).max(16).default("MID"),
  photoUrl: z.string().max(512).nullable().optional(),
  isStarter: z.boolean().optional(),
});

const createTeamSchema = z.object({
  sportSlug: z.string().default("soccer"),
  name: z.string().min(1).max(120),
  shortName: z.string().min(2).max(6).transform((v) => v.toUpperCase()),
  logoUrl: z.string().max(512).nullable().optional(),
  primaryColor: z.string().max(32).default("#1D4ED8"),
  secondaryColor: z.string().max(32).default("#0F172A"),
  textColor: z.string().max(32).default("#FFFFFF"),
  players: z.array(playerInputSchema).default([]),
});

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const sportSlug = searchParams.get("sport") || undefined;

    const where: Record<string, unknown> = {};
    if (sportSlug && sportSlug !== "all") {
      where.sport = { slug: sportSlug };
    } else if (user && user.role !== "SUPER_ADMIN" && !user.allowedSports.includes("*")) {
      where.sport = { slug: { in: user.allowedSports } };
    }

    if (user && user.role !== "SUPER_ADMIN") {
      where.OR = [{ ownerId: user.id }, { ownerId: null }];
    }

    const teams = await prisma.team.findMany({
      where,
      include: {
        sport: { select: { id: true, slug: true, name: true } },
        owner: { select: { id: true, username: true, displayName: true } },
        players: {
          where: { isActive: true },
          orderBy: [{ jerseyNumber: "asc" }, { id: "asc" }],
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });

    return NextResponse.json({ teams });
  } catch (err) {
    console.error("GET /api/teams error:", err);
    return NextResponse.json({ error: "Failed to load teams" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const data = createTeamSchema.parse(body);

    if (!isSportAllowed(user, data.sportSlug)) {
      return NextResponse.json(
        { error: `Your account does not have access to sport "${data.sportSlug}".` },
        { status: 403 }
      );
    }

    const sport = await ensureSport(data.sportSlug);

    const team = await prisma.team.create({
      data: {
        sportId: sport.id,
        ownerId: user.id,
        name: data.name,
        shortName: data.shortName,
        logoUrl: data.logoUrl ?? null,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        textColor: data.textColor,
        players: {
          create: data.players.map((p) => ({
            jerseyNumber: p.jerseyNumber,
            name: p.name,
            displayName: p.displayName ?? null,
            position: p.position.toUpperCase(),
            photoUrl: p.photoUrl ?? null,
          })),
        },
      },
      include: {
        sport: { select: { id: true, slug: true, name: true } },
        players: { orderBy: { jerseyNumber: "asc" } },
      },
    });

    return NextResponse.json({ team }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/teams error:", err);
    return NextResponse.json(
      { error: formatApiError(err, "Failed to create team") },
      { status: 500 }
    );
  }
}
