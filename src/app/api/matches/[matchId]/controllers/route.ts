import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { canUserAccessMatch, getCurrentUser } from "@/lib/auth";

const assignSchema = z.object({
  userId: z.number().int().positive(),
  canEditLineup: z.boolean().default(true),
  canControlOverlay: z.boolean().default(true),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    const allowed = await canUserAccessMatch(user, id);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [controllers, availableUsers] = await Promise.all([
      prisma.matchController.findMany({
        where: { matchId: id },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              role: true,
              isEnabled: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.adminUser.findMany({
        where: { isEnabled: true },
        select: {
          id: true,
          username: true,
          displayName: true,
          role: true,
        },
        orderBy: [{ role: "asc" }, { username: "asc" }],
      }),
    ]);

    return NextResponse.json({ controllers, availableUsers });
  } catch (err) {
    console.error("GET /api/matches/[matchId]/controllers error:", err);
    return NextResponse.json(
      { error: "Failed to load match controllers" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id },
      select: { ownerId: true },
    });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && match.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Only Super Admin or the match owner can assign controllers." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = assignSchema.parse(body);

    const controller = await prisma.matchController.upsert({
      where: { matchId_userId: { matchId: id, userId: data.userId } },
      update: {
        canEditLineup: data.canEditLineup,
        canControlOverlay: data.canControlOverlay,
      },
      create: {
        matchId: id,
        userId: data.userId,
        canEditLineup: data.canEditLineup,
        canControlOverlay: data.canControlOverlay,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            role: true,
            isEnabled: true,
          },
        },
      },
    });

    return NextResponse.json({ controller }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/controllers error:", err);
    return NextResponse.json(
      { error: "Failed to assign controller" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    const { searchParams } = new URL(request.url);
    const targetUserId = Number(searchParams.get("userId"));

    if (!Number.isInteger(id) || !Number.isInteger(targetUserId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id },
      select: { ownerId: true },
    });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN" && match.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Only Super Admin or the match owner can remove controllers." },
        { status: 403 }
      );
    }

    await prisma.matchController.deleteMany({
      where: { matchId: id, userId: targetUserId },
    });

    return NextResponse.json({ removed: true });
  } catch (err) {
    console.error("DELETE /api/matches/[matchId]/controllers error:", err);
    return NextResponse.json(
      { error: "Failed to remove controller" },
      { status: 500 }
    );
  }
}
