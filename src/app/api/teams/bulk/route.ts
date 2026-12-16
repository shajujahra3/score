import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSportAllowed } from "@/lib/auth";
import { ensureSport, formatApiError } from "@/lib/ensure-sport";

const bulkPlayerSchema = z.object({
  jerseyNumber: z.number().int().min(0).max(99),
  name: z.string().min(1).max(120),
  displayName: z.string().max(80).nullable().optional(),
  position: z.string().min(1).max(16).default("MID"),
  isStarter: z.boolean().optional(),
});

const bulkTeamSchema = z.object({
  name: z.string().min(1).max(120),
  shortName: z
    .string()
    .min(2)
    .max(6)
    .transform((v) => v.toUpperCase()),
  logoUrl: z.string().max(512).nullable().optional(),
  primaryColor: z.string().max(32).default("#1D4ED8"),
  secondaryColor: z.string().max(32).default("#0F172A"),
  textColor: z.string().max(32).default("#FFFFFF"),
  players: z.array(bulkPlayerSchema).default([]),
});

const bulkRequestSchema = z.object({
  sportSlug: z.string().default("soccer"),
  teams: z.array(bulkTeamSchema).min(1).max(50),
});

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const { sportSlug, teams } = bulkRequestSchema.parse(body);

    if (!isSportAllowed(user, sportSlug)) {
      return NextResponse.json(
        { error: `Your account does not have access to sport "${sportSlug}".` },
        { status: 403 }
      );
    }

    const sport = await ensureSport(sportSlug);

    const createdTeams = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of teams) {
        const created = await tx.team.create({
          data: {
            sportId: sport.id,
            ownerId: user.id,
            name: item.name,
            shortName: item.shortName,
            logoUrl: item.logoUrl ?? null,
            primaryColor: item.primaryColor,
            secondaryColor: item.secondaryColor,
            textColor: item.textColor,
            players: {
              create: item.players.map((p) => ({
                jerseyNumber: p.jerseyNumber,
                name: p.name,
                displayName: p.displayName ?? null,
                position: p.position.toUpperCase(),
                isActive: true,
              })),
            },
          },
          include: {
            sport: { select: { id: true, slug: true, name: true } },
            players: { orderBy: { jerseyNumber: "asc" } },
          },
        });
        results.push(created);
      }
      return results;
    });

    return NextResponse.json(
      {
        createdCount: createdTeams.length,
        teams: createdTeams,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      const detail = err.errors
        .map((e) => `${e.path.join(".")}: ${e.message}`)
        .join("; ");
      return NextResponse.json({ error: `Validation error: ${detail}` }, { status: 400 });
    }
    console.error("POST /api/teams/bulk error:", err);
    return NextResponse.json(
      { error: formatApiError(err, "Bulk import failed") },
      { status: 500 }
    );
  }
}
