import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateShareToken, getAdminSession } from "@/lib/auth";

const createShareLinkSchema = z.object({
  label: z.string().min(1).max(120).optional(),
  matchId: z.number().int().positive().nullable().optional(),
  expiresInHours: z.number().min(0).max(720).nullable().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin login required" }, { status: 401 });
  }

  const links = await prisma.controlShareLink.findMany({
    include: {
      match: {
        select: {
          id: true,
          title: true,
          status: true,
          homeTeam: { select: { shortName: true } },
          awayTeam: { select: { shortName: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ links });
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Admin login required" }, { status: 401 });
    }

    const body = await request.json();
    const data = createShareLinkSchema.parse(body);

    const expiresAt =
      data.expiresInHours && data.expiresInHours > 0
        ? new Date(Date.now() + data.expiresInHours * 3600 * 1000)
        : null;

    const link = await prisma.controlShareLink.create({
      data: {
        token: generateShareToken(),
        label: data.label?.trim() || "Score Controller",
        matchId: data.matchId ?? null,
        isEnabled: true,
        expiresAt,
      },
      include: {
        match: {
          select: {
            id: true,
            title: true,
            status: true,
            homeTeam: { select: { shortName: true } },
            awayTeam: { select: { shortName: true } },
          },
        },
      },
    });

    return NextResponse.json({ link }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/share-links error:", err);
    return NextResponse.json(
      { error: "Failed to create share link" },
      { status: 500 }
    );
  }
}
