import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isSportAllowed } from "@/lib/auth";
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
  isGlobal: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const sportSlug = searchParams.get("sport") || undefined;

    const where: Record<string, unknown> = {};
    if (sportSlug && sportSlug !== "all") {
      where.sport = { slug: sportSlug };
    }
    if (user && user.role !== "SUPER_ADMIN") {
      where.OR = [{ ownerId: user.id }, { isGlobal: true }];
    }

    const templates = await prisma.template.findMany({
      where,
      include: {
        sport: { select: { id: true, slug: true, name: true } },
        owner: { select: { id: true, username: true, displayName: true } },
      },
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
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const data = createTemplateSchema.parse(body);

    if (!isSportAllowed(user, data.sportSlug)) {
      return NextResponse.json(
        { error: `Your account does not have access to sport "${data.sportSlug}".` },
        { status: 403 }
      );
    }

    const sport = await ensureSport(data.sportSlug);
    const layout = normalizeTemplateLayout(data.layoutJson);
    const isGlobal =
      user.role === "SUPER_ADMIN" ? (data.isGlobal ?? true) : false;

    const template = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.template.updateMany({
          where: {
            sportId: sport.id,
            ...(user.role === "SUPER_ADMIN" ? {} : { ownerId: user.id }),
          },
          data: { isDefault: false },
        });
      }

      return tx.template.create({
        data: {
          sportId: sport.id,
          ownerId: user.id,
          isGlobal,
          name: data.name,
          themePreset: data.themePreset,
          layoutJson: layout as unknown as object,
          isDefault: data.isDefault,
        },
        include: {
          sport: { select: { id: true, slug: true, name: true } },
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
