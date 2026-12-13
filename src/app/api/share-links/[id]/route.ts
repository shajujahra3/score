import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateShareToken, getAdminSession } from "@/lib/auth";

const updateShareLinkSchema = z.object({
  label: z.string().min(1).max(120).optional(),
  isEnabled: z.boolean().optional(),
  matchId: z.number().int().positive().nullable().optional(),
  regenerateToken: z.boolean().optional(),
  expiresInHours: z.number().min(0).max(720).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Admin login required" }, { status: 401 });
    }

    const { id } = await context.params;
    const linkId = Number(id);
    if (!Number.isInteger(linkId) || linkId <= 0) {
      return NextResponse.json({ error: "Invalid link ID" }, { status: 400 });
    }

    const body = await request.json();
    const data = updateShareLinkSchema.parse(body);

    let expiresAtUpdate: Date | null | undefined = undefined;
    if (data.expiresInHours !== undefined) {
      expiresAtUpdate =
        data.expiresInHours && data.expiresInHours > 0
          ? new Date(Date.now() + data.expiresInHours * 3600 * 1000)
          : null;
    }

    const link = await prisma.controlShareLink.update({
      where: { id: linkId },
      data: {
        ...(data.label !== undefined ? { label: data.label.trim() } : {}),
        ...(data.isEnabled !== undefined ? { isEnabled: data.isEnabled } : {}),
        ...(data.matchId !== undefined ? { matchId: data.matchId } : {}),
        ...(data.regenerateToken ? { token: generateShareToken() } : {}),
        ...(expiresAtUpdate !== undefined ? { expiresAt: expiresAtUpdate } : {}),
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

    return NextResponse.json({ link });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/share-links/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update share link" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin login required" }, { status: 401 });
  }

  const { id } = await context.params;
  const linkId = Number(id);
  if (!Number.isInteger(linkId) || linkId <= 0) {
    return NextResponse.json({ error: "Invalid link ID" }, { status: 400 });
  }

  await prisma.controlShareLink.delete({ where: { id: linkId } });
  return NextResponse.json({ deleted: true });
}
