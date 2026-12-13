import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeTemplateLayout } from "@/lib/types";
import { ensureSport, formatApiError } from "@/lib/ensure-sport";

const createTemplateSchema = z.object({
  sportSlug: z.string().default("soccer"),
  name: z.string().min(1).max(120),
  themePreset: z
    .enum(["FIFA_MODERN", "CHAMPIONS_DARK", "CLEAN_MINIMAL", "BROADCAST_BOLD"])
    .default("FIFA_MODERN"),
  layoutJson: z.record(z.unknown()).default({}),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      include: { sport: { select: { id: true, slug: true, name: true } } },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json({
      templates: templates.map((t) => ({
        ...t,
        layoutJson: normalizeTemplateLayout(t.layoutJson),
      })),
    });
  } catch (err) {
    console.error("GET /api/templates error:", err);
    return NextResponse.json({ error: "Failed to load templates" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = createTemplateSchema.parse(body);

    const sport = await ensureSport(data.sportSlug);

    const layout = normalizeTemplateLayout(data.layoutJson);

    const template = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.template.updateMany({
          where: { sportId: sport.id },
          data: { isDefault: false },
        });
      }

      return tx.template.create({
        data: {
          sportId: sport.id,
          name: data.name,
          themePreset: data.themePreset,
          layoutJson: layout as unknown as object,
          isDefault: data.isDefault,
        },
      });
    });

    return NextResponse.json(
      { template: { ...template, layoutJson: layout } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/templates error:", err);
    return NextResponse.json(
      { error: formatApiError(err, "Failed to create template") },
      { status: 500 }
    );
  }
}
