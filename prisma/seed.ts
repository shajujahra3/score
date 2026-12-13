import crypto from "crypto";
import { Prisma, PrismaClient, SponsorPlacement, ThemePreset } from "@prisma/client";
import { DEFAULT_OVERLAY_STATE, DEFAULT_TEMPLATE_LAYOUT } from "../src/lib/types";
import { MULTI_SPORT_SEED_CONFIGS } from "../src/sports/registry";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SCORE Broadcast Studio database...");

  // 1. Seed sports (multi-sport ready)
  for (const sportCfg of MULTI_SPORT_SEED_CONFIGS) {
    await prisma.sport.upsert({
      where: { slug: sportCfg.slug },
      update: {
        name: sportCfg.name,
        configJson: sportCfg.configJson,
      },
      create: {
        slug: sportCfg.slug,
        name: sportCfg.name,
        configJson: sportCfg.configJson,
      },
    });
  }

  const soccer = await prisma.sport.findUniqueOrThrow({
    where: { slug: "soccer" },
  });

  // 2. Seed sponsors
  const existingSponsors = await prisma.sponsor.findMany();
  let sponsor1Id: number;
  let sponsor2Id: number;

  if (existingSponsors.length === 0) {
    const s1 = await prisma.sponsor.create({
      data: {
        name: "AeroPlay Broadcast",
        logoUrl: "/uploads/sponsors/default-sponsor-1.svg",
        placement: SponsorPlacement.SCOREBUG_CORNER,
        displayDurationSec: 10,
        isActive: false,
      },
    });
    const s2 = await prisma.sponsor.create({
      data: {
        name: "Apex Sports",
        logoUrl: "/uploads/sponsors/default-sponsor-2.svg",
        placement: SponsorPlacement.ROTATING_STRIP,
        displayDurationSec: 8,
        isActive: false,
      },
    });
    sponsor1Id = s1.id;
    sponsor2Id = s2.id;
  } else {
    sponsor1Id = existingSponsors[0].id;
    sponsor2Id = existingSponsors[1]?.id ?? existingSponsors[0].id;
  }

  // 3. Seed 4 broadcast templates
  const existingTemplates = await prisma.template.findMany({
    where: { sportId: soccer.id },
  });

  let defaultTemplateId: number;

  if (existingTemplates.length === 0) {
    const presets: Array<{
      name: string;
      themePreset: ThemePreset;
      isDefault: boolean;
      overrides: Record<string, unknown>;
    }> = [
      {
        name: "FIFA Modern Broadcast",
        themePreset: ThemePreset.FIFA_MODERN,
        isDefault: true,
        overrides: {
          scorebugPosition: "top-left",
          accentColor: "#38BDF8",
          surfaceColor: "#0B1120",
          clockColor: "#FACC15",
          cornerRadius: 10,
        },
      },
      {
        name: "Champions Night Dark",
        themePreset: ThemePreset.CHAMPIONS_DARK,
        isDefault: false,
        overrides: {
          scorebugPosition: "top-left",
          accentColor: "#6366F1",
          surfaceColor: "#070B1E",
          clockColor: "#A5B4FC",
          cornerRadius: 14,
        },
      },
      {
        name: "Clean Minimal HD",
        themePreset: ThemePreset.CLEAN_MINIMAL,
        isDefault: false,
        overrides: {
          scorebugPosition: "top-center",
          accentColor: "#10B981",
          surfaceColor: "#111827",
          clockColor: "#FFFFFF",
          cornerRadius: 6,
        },
      },
      {
        name: "Broadcast Bold Arena",
        themePreset: ThemePreset.BROADCAST_BOLD,
        isDefault: false,
        overrides: {
          scorebugPosition: "top-left",
          accentColor: "#F59E0B",
          surfaceColor: "#09090B",
          clockColor: "#FDE047",
          cornerRadius: 4,
        },
      },
    ];

    const createdTemplates = [];
    for (const preset of presets) {
      const tpl = await prisma.template.create({
        data: {
          sportId: soccer.id,
          name: preset.name,
          themePreset: preset.themePreset,
          isDefault: preset.isDefault,
          layoutJson: {
            ...DEFAULT_TEMPLATE_LAYOUT,
            ...preset.overrides,
            sponsorSettings: {
              ...DEFAULT_TEMPLATE_LAYOUT.sponsorSettings,
              assignedSponsorIds: [sponsor1Id, sponsor2Id],
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });
      createdTemplates.push(tpl);
    }
    defaultTemplateId = createdTemplates[0].id;
  } else {
    defaultTemplateId =
      existingTemplates.find((t) => t.isDefault)?.id ?? existingTemplates[0].id;
  }

  // 4. Seed 2 showcase teams with 18-player squads
  const existingTeams = await prisma.team.findMany({
    where: { sportId: soccer.id },
    include: { players: true },
  });

  let homeTeamId: number;
  let awayTeamId: number;

  if (existingTeams.length < 2) {
    const kuw = await prisma.team.create({
      data: {
        sportId: soccer.id,
        name: "Kuwait SC",
        shortName: "KUW",
        logoUrl: "/uploads/teams/default-kuw.svg",
        primaryColor: "#1D4ED8",
        secondaryColor: "#0EA5E9",
        textColor: "#FFFFFF",
        players: {
          create: [
            { jerseyNumber: 1, name: "Sulaiman Abdulghafoor", displayName: "Abdulghafoor", position: "GK" },
            { jerseyNumber: 2, name: "Sami Al-Sanea", displayName: "Al-Sanea", position: "DEF" },
            { jerseyNumber: 4, name: "Fahad Al-Hajeri", displayName: "Al-Hajeri", position: "DEF" },
            { jerseyNumber: 5, name: "Khaled Ibrahim", displayName: "K. Ibrahim", position: "DEF" },
            { jerseyNumber: 3, name: "Meshari Ghanam", displayName: "Ghanam", position: "DEF" },
            { jerseyNumber: 6, name: "Sultan Al-Enezi", displayName: "Al-Enezi", position: "MID" },
            { jerseyNumber: 8, name: "Reda Hani", displayName: "R. Hani", position: "MID" },
            { jerseyNumber: 10, name: "Faisal Zayed", displayName: "F. Zayed", position: "MID" },
            { jerseyNumber: 7, name: "Mohammad Daham", displayName: "M. Daham", position: "FWD" },
            { jerseyNumber: 9, name: "Yousef Nasser", displayName: "Y. Nasser", position: "FWD" },
            { jerseyNumber: 11, name: "Eid Al-Rashidi", displayName: "Al-Rashidi", position: "FWD" },
            // Bench
            { jerseyNumber: 22, name: "Saud Al-Hoshan", displayName: "Al-Hoshan", position: "GK" },
            { jerseyNumber: 13, name: "Hamad Al-Qallaf", displayName: "Al-Qallaf", position: "DEF" },
            { jerseyNumber: 14, name: "Talal Al-Fadhel", displayName: "Al-Fadhel", position: "MID" },
            { jerseyNumber: 17, name: "Ahmed Al-Dhefiri", displayName: "Al-Dhefiri", position: "MID" },
            { jerseyNumber: 19, name: "Shabib Al-Khaldi", displayName: "Al-Khaldi", position: "FWD" },
            { jerseyNumber: 20, name: "Taha Yassine Khenissi", displayName: "Khenissi", position: "FWD" },
            { jerseyNumber: 23, name: "Ali Pourdara", displayName: "Pourdara", position: "MID" },
          ],
        },
      },
    });

    const fcb = await prisma.team.create({
      data: {
        sportId: soccer.id,
        name: "FC Barcelona",
        shortName: "FCB",
        logoUrl: "/uploads/teams/default-fcb.svg",
        primaryColor: "#B91C1C",
        secondaryColor: "#1E3A8A",
        textColor: "#FFFFFF",
        players: {
          create: [
            { jerseyNumber: 1, name: "Marc-Andre ter Stegen", displayName: "ter Stegen", position: "GK" },
            { jerseyNumber: 23, name: "Jules Kounde", displayName: "Kounde", position: "DEF" },
            { jerseyNumber: 4, name: "Ronald Araujo", displayName: "Araujo", position: "DEF" },
            { jerseyNumber: 2, name: "Pau Cubarsi", displayName: "Cubarsi", position: "DEF" },
            { jerseyNumber: 3, name: "Alejandro Balde", displayName: "Balde", position: "DEF" },
            { jerseyNumber: 21, name: "Frenkie de Jong", displayName: "de Jong", position: "MID" },
            { jerseyNumber: 8, name: "Pedri Gonzalez", displayName: "Pedri", position: "MID" },
            { jerseyNumber: 20, name: "Dani Olmo", displayName: "Dani Olmo", position: "MID" },
            { jerseyNumber: 19, name: "Lamine Yamal", displayName: "Lamine Yamal", position: "FWD" },
            { jerseyNumber: 9, name: "Robert Lewandowski", displayName: "Lewandowski", position: "FWD" },
            { jerseyNumber: 11, name: "Raphinha Dias", displayName: "Raphinha", position: "FWD" },
            // Bench
            { jerseyNumber: 13, name: "Inaki Pena", displayName: "Inaki Pena", position: "GK" },
            { jerseyNumber: 5, name: "Inigo Martinez", displayName: "I. Martinez", position: "DEF" },
            { jerseyNumber: 6, name: "Pablo Gavi", displayName: "Gavi", position: "MID" },
            { jerseyNumber: 16, name: "Fermin Lopez", displayName: "Fermin", position: "MID" },
            { jerseyNumber: 17, name: "Marc Casado", displayName: "Casado", position: "MID" },
            { jerseyNumber: 7, name: "Ferran Torres", displayName: "Ferran", position: "FWD" },
            { jerseyNumber: 10, name: "Ansu Fati", displayName: "Ansu Fati", position: "FWD" },
          ],
        },
      },
    });

    homeTeamId = kuw.id;
    awayTeamId = fcb.id;
  } else {
    homeTeamId = existingTeams[0].id;
    awayTeamId = existingTeams[1].id;
  }

  // 5. Seed a ready-to-broadcast match if none exist
  const matchCount = await prisma.match.count();
  if (matchCount === 0) {
    const homePlayers = await prisma.player.findMany({
      where: { teamId: homeTeamId },
      orderBy: { id: "asc" },
    });
    const awayPlayers = await prisma.player.findMany({
      where: { teamId: awayTeamId },
      orderBy: { id: "asc" },
    });

    const match = await prisma.match.create({
      data: {
        sportId: soccer.id,
        templateId: defaultTemplateId,
        title: "Champions Friendly Cup - Final",
        venue: "Jaber Al-Ahmad International Stadium",
        homeTeamId,
        awayTeamId,
        homeScore: 0,
        awayScore: 0,
        homePenalties: 0,
        awayPenalties: 0,
        status: "LIVE",
        phase: "FIRST_HALF",
        halfDurationMinutes: 45,
        extraTimeDurationMinutes: 15,
        clockSeconds: 0,
        stoppageMinutes: 0,
        clockRunning: false,
        clockStartedAt: null,
        activeOverlayBannerJson: DEFAULT_OVERLAY_STATE as unknown as object,
      },
    });

    const lineupRows = [
      ...homePlayers.map((p, idx) => ({
        matchId: match.id,
        teamId: homeTeamId,
        playerId: p.id,
        jerseyNumber: p.jerseyNumber,
        isStarter: idx < 11,
        isOnPitch: idx < 11,
      })),
      ...awayPlayers.map((p, idx) => ({
        matchId: match.id,
        teamId: awayTeamId,
        playerId: p.id,
        jerseyNumber: p.jerseyNumber,
        isStarter: idx < 11,
        isOnPitch: idx < 11,
      })),
    ];

    await prisma.matchLineup.createMany({ data: lineupRows });
    console.log(`Created sample match #${match.id} with ${lineupRows.length} lineup entries.`);
  }

  // 6. Ensure default Main Admin user exists
  const adminCount = await prisma.adminUser.count();
  if (adminCount === 0) {
    const username = (process.env.ADMIN_USERNAME || "admin").trim();
    const password = process.env.ADMIN_PASSWORD || "score1234";
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    await prisma.adminUser.create({
      data: {
        username,
        passwordHash: `${salt}:${hash}`,
        displayName: "Main Broadcast Admin",
      },
    });
    console.log(`Created default Main Admin user: ${username}`);
  }

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
