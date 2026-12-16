import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { realtimeHub } from "@/lib/realtime";
import { normalizeTemplateLayout } from "@/lib/types";
import { ensureSport } from "@/lib/ensure-sport";

const updateTemplateSchema = z.object({
  sportSlug: z.string().min(1).max(40).optional(),
  name: z.string().min(1).max(120).optional(),
  themePreset: z
    .enum(["FIFA_MODERN", "CHAMPIONS_DARK", "CLEAN_MINIMAL", "BROADCAST_BOLD"])
    .optional(),
  layoutJson: z.record(z.unknown()).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    const id = Number(templateId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
    }

    const body = await request.json();
    const data = updateTemplateSchema.parse(body);

    const existing = await prisma.template.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const mergedLayout = data.layoutJson
      ? normalizeTemplateLayout(data.layoutJson)
      : normalizeTemplateLayout(existing.layoutJson);

    let nextSportId = existing.sportId;
    if (data.sportSlug) {
      const sport = await ensureSport(data.sportSlug);
      nextSportId = sport.id;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.template.updateMany({
          where: { sportId: nextSportId, id: { not: id } },
          data: { isDefault: false },
        });
      }

      return tx.template.update({
        where: { id },
        data: {
          ...(data.sportSlug ? { sportId: nextSportId } : {}),
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.themePreset !== undefined ? { themePreset: data.themePreset } : {}),
          ...(data.layoutJson !== undefined
            ? { layoutJson: mergedLayout as unknown as object }
            : {}),
          ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        },
        include: {
          sport: { select: { id: true, slug: true, name: true } },
        },
      });
    });

    // Live-push updated template to all connected overlays using it
    await realtimeHub.broadcastTemplateRefresh(id);

    return NextResponse.json({
      template: { ...updated, layoutJson: mergedLayout },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("PATCH /api/templates/[templateId] error:", err);
    return NextResponse.json({ error: "Failed to update template" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params;
    const id = Number(templateId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
    }

    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/templates/[templateId] error:", err);
    return NextResponse.json({ error: "Failed to delete template" }, { status: 500 });
  }
}
