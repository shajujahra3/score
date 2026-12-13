import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkControlAccess } from "@/lib/auth";
import { realtimeHub } from "@/lib/realtime";
import { normalizeOverlayState, type ActiveBanner } from "@/lib/types";

const overlayActionSchema = z.object({
  lineupMode: z.enum(["NONE", "HOME", "AWAY", "BOTH"]).optional(),
  statusSlate: z
    .enum(["NONE", "KICK_OFF", "HALF_TIME", "EXTRA_TIME", "PENALTIES", "FULL_TIME"])
    .optional(),
  showPenaltyTracker: z.boolean().optional(),
  showScorebugOverride: z.boolean().nullable().optional(),
  showSponsorBugOverride: z.boolean().nullable().optional(),
  showSponsorStripOverride: z.boolean().nullable().optional(),
  clearBanner: z.boolean().optional(),
  customBanner: z
    .object({
      kind: z
        .enum([
          "STADIUM",
          "COMMENTATOR",
          "GUEST",
          "NEXT_MATCH",
          "LIVESTREAM",
          "ANNOUNCEMENT",
        ])
        .optional(),
      badge: z.string().max(64).optional(),
      title: z.string().min(1).max(160),
      subtitle: z.string().max(220).optional(),
      accentColor: z.string().max(32).optional(),
      pinned: z.boolean().optional(),
      durationMs: z.number().int().min(0).max(60000).default(9000),
    })
    .optional(),
  sponsorBanner: z
    .object({
      sponsorId: z.number().int().positive().optional(),
      sponsorName: z.string().min(1).max(120),
      logoUrl: z.string().min(1).max(512),
      badge: z.string().max(64).optional(),
      tagline: z.string().max(180).optional(),
      bannerMode: z.enum(["CARD", "FULL_IMAGE"]).default("CARD"),
      accentColor: z.string().max(32).optional(),
      pinned: z.boolean().optional(),
      durationMs: z.number().int().min(0).max(60000).default(10000),
    })
    .optional(),
  backgroundOverride: z
    .object({
      mode: z.enum(["transparent", "green", "black", "solid", "gradient"]),
      color: z.string().optional(),
      gradient: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await context.params;
    const id = Number(matchId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid match ID" }, { status: 400 });
    }

    const access = await checkControlAccess(request, id);
    if (!access.authorized) {
      return NextResponse.json(
        { error: access.error || "Unauthorized", accessDenied: true },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = overlayActionSchema.parse(body);

    const existing = await prisma.match.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const current = normalizeOverlayState(existing.activeOverlayBannerJson);
    const next = { ...current };

    if (data.lineupMode !== undefined) {
      next.lineupMode = data.lineupMode;
      if (data.lineupMode !== "NONE") {
        next.statusSlate = "NONE";
      }
    }
    if (data.statusSlate !== undefined) {
      next.statusSlate = data.statusSlate;
      if (data.statusSlate !== "NONE") {
        next.lineupMode = "NONE";
      }
    }
    if (data.showPenaltyTracker !== undefined) {
      next.showPenaltyTracker = data.showPenaltyTracker;
    }
    if (data.showScorebugOverride !== undefined) {
      next.showScorebugOverride = data.showScorebugOverride;
    }
    if (data.showSponsorBugOverride !== undefined) {
      next.showSponsorBugOverride = data.showSponsorBugOverride;
    }
    if (data.showSponsorStripOverride !== undefined) {
      next.showSponsorStripOverride = data.showSponsorStripOverride;
    }
    if (data.clearBanner) {
      next.activeBanner = null;
    }
    if (data.customBanner) {
      const banner: ActiveBanner = {
        type: "CUSTOM",
        id: `custom-${Date.now()}`,
        kind: data.customBanner.kind ?? "ANNOUNCEMENT",
        badge: data.customBanner.badge,
        title: data.customBanner.title,
        subtitle: data.customBanner.subtitle,
        accentColor: data.customBanner.accentColor,
        pinned: data.customBanner.pinned ?? data.customBanner.durationMs === 0,
        triggeredAt: new Date().toISOString(),
        durationMs: data.customBanner.pinned ? 0 : data.customBanner.durationMs,
      };
      next.activeBanner = banner;
    }
    if (data.sponsorBanner) {
      const banner: ActiveBanner = {
        type: "SPONSOR_BANNER",
        id: `sponsor-${Date.now()}`,
        sponsorId: data.sponsorBanner.sponsorId,
        sponsorName: data.sponsorBanner.sponsorName,
        logoUrl: data.sponsorBanner.logoUrl,
        badge: data.sponsorBanner.badge,
        tagline: data.sponsorBanner.tagline,
        bannerMode: data.sponsorBanner.bannerMode,
        accentColor: data.sponsorBanner.accentColor,
        pinned: data.sponsorBanner.pinned ?? data.sponsorBanner.durationMs === 0,
        triggeredAt: new Date().toISOString(),
        durationMs: data.sponsorBanner.pinned ? 0 : data.sponsorBanner.durationMs,
      };
      next.activeBanner = banner;
    }
    if (data.backgroundOverride !== undefined) {
      next.backgroundOverride = data.backgroundOverride;
    }

    await prisma.match.update({
      where: { id },
      data: {
        activeOverlayBannerJson: next as unknown as object,
      },
    });

    const match = await realtimeHub.broadcastMatchUpdate(id);
    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId]/overlay error:", err);
    return NextResponse.json({ error: "Failed to update overlay state" }, { status: 500 });
  }
}
