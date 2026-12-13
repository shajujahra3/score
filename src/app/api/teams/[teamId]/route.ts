import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const updateTeamSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  shortName: z
    .string()
    .min(2)
    .max(6)
    .transform((v) => v.toUpperCase())
    .optional(),
  logoUrl: z.string().max(512).nullable().optional(),
  primaryColor: z.string().max(32).optional(),
  secondaryColor: z.string().max(32).optional(),
  textColor: z.string().max(32).optional(),
  players: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        jerseyNumber: z.number().int().min(0).max(99),
        name: z.string().min(1).max(120),
        displayName: z.string().max(80).nullable().optional(),
        position: z.string().min(1).max(16).default("MID"),
        photoUrl: z.string().max(512).nullable().optional(),
      })
    )
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  try {
    const { teamId } = await context.params;
    const id = Number(teamId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        players: {
          where: { isActive: true },
          orderBy: [{ jerseyNumber: "asc" }, { id: "asc" }],
        },
      },
    });
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }
    return NextResponse.json({ team });
  } catch (err) {
    console.error("GET /api/teams/[teamId] error:", err);
    return NextResponse.json({ error: "Failed to load team" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  try {
    const { teamId } = await context.params;
    const id = Number(teamId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    const body = await request.json();
    const data = updateTeamSchema.parse(body);

    const team = await prisma.$transaction(async (tx) => {
      await tx.team.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.shortName !== undefined ? { shortName: data.shortName } : {}),
          ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
          ...(data.primaryColor !== undefined ? { primaryColor: data.primaryColor } : {}),
          ...(data.secondaryColor !== undefined
            ? { secondaryColor: data.secondaryColor }
            : {}),
          ...(data.textColor !== undefined ? { textColor: data.textColor } : {}),
        },
      });

      if (data.players !== undefined) {
        const keepIds = data.players
          .map((p) => p.id)
          .filter((v): v is number => typeof v === "number");

        // Soft-deactivate removed players so historical match events remain intact
        await tx.player.updateMany({
          where: {
            teamId: id,
            ...(keepIds.length > 0 ? { id: { notIn: keepIds } } : {}),
          },
          data: { isActive: false },
        });

        for (const p of data.players) {
          if (p.id) {
            await tx.player.update({
              where: { id: p.id },
              data: {
                jerseyNumber: p.jerseyNumber,
                name: p.name,
                displayName: p.displayName ?? null,
                position: p.position.toUpperCase(),
                photoUrl: p.photoUrl ?? null,
                isActive: true,
              },
            });
          } else {
            await tx.player.create({
              data: {
                teamId: id,
                jerseyNumber: p.jerseyNumber,
                name: p.name,
                displayName: p.displayName ?? null,
                position: p.position.toUpperCase(),
                photoUrl: p.photoUrl ?? null,
                isActive: true,
              },
            });
          }
        }
      }

      return tx.team.findUnique({
        where: { id },
        include: {
          players: {
            where: { isActive: true },
            orderBy: [{ jerseyNumber: "asc" }, { id: "asc" }],
          },
        },
      });
    });

    return NextResponse.json({ team });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/teams/[teamId] error:", err);
    return NextResponse.json({ error: "Failed to update team" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  try {
    const { teamId } = await context.params;
    const id = Number(teamId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid team ID" }, { status: 400 });
    }

    const matchUsage = await prisma.match.count({
      where: { OR: [{ homeTeamId: id }, { awayTeamId: id }] },
    });
    if (matchUsage > 0) {
      return NextResponse.json(
        { error: "Cannot delete team linked to existing matches. Delete those matches first." },
        { status: 409 }
      );
    }

    await prisma.team.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/teams/[teamId] error:", err);
    return NextResponse.json({ error: "Failed to delete team" }, { status: 500 });
  }
}
