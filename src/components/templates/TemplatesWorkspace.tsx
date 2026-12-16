"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  Save,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_OVERLAY_STATE,
  DEFAULT_TEMPLATE_LAYOUT,
  normalizeTemplateLayout,
  type ActiveBanner,
  type AnimationStyle,
  type BackgroundMode,
  type HydratedMatch,
  type LineupOverlayMode,
  type OverlayCornerPosition,
  type ScorebugPosition,
  type SponsorDTO,
  type SponsorPlacementType,
  type StatusSlateMode,
  type TemplateDTO,
  type TemplateLayout,
  type ThemePresetType,
} from "@/lib/types";
import { BroadcastCanvas } from "@/components/overlay/BroadcastCanvas";
import { CustomSceneDesigner } from "./CustomSceneDesigner";
import { SPORT_CATALOG } from "@/sports/registry";

const PRESET_DEFAULTS: Record<ThemePresetType, Partial<TemplateLayout>> = {
  FIFA_MODERN: {
    accentColor: "#38BDF8",
    surfaceColor: "#0B1120",
    textColor: "#F8FAFC",
    clockColor: "#FACC15",
    stoppageColor: "#EF4444",
    scoreBoxBgColor: "#1E293B",
    scoreBoxTextColor: "#FFFFFF",
    borderColor: "#38BDF8",
    cornerRadius: 10,
    lowerThird: {
      bgColor: "#0B1120",
      bgSecondaryColor: "#111D38",
      textColor: "#FFFFFF",
      subtitleColor: "#CBD5E1",
      badgeBgColor: "#FACC15",
      badgeTextColor: "#090D16",
      borderColor: "#38BDF8",
    },
  },
  CHAMPIONS_DARK: {
    accentColor: "#6366F1",
    surfaceColor: "#070B1E",
    textColor: "#F8FAFC",
    clockColor: "#A5B4FC",
    stoppageColor: "#F43F5E",
    scoreBoxBgColor: "#1E1B4B",
    scoreBoxTextColor: "#FFFFFF",
    borderColor: "#818CF8",
    cornerRadius: 14,
    lowerThird: {
      bgColor: "#05081A",
      bgSecondaryColor: "#1E1B4B",
      textColor: "#F8FAFC",
      subtitleColor: "#C7D2FE",
      badgeBgColor: "#6366F1",
      badgeTextColor: "#FFFFFF",
      borderColor: "#818CF8",
    },
  },
  CLEAN_MINIMAL: {
    accentColor: "#10B981",
    surfaceColor: "#111827",
    textColor: "#FFFFFF",
    clockColor: "#FFFFFF",
    stoppageColor: "#DC2626",
    scoreBoxBgColor: "#030712",
    scoreBoxTextColor: "#FFFFFF",
    borderColor: "#374151",
    cornerRadius: 6,
    lowerThird: {
      bgColor: "#111827",
      bgSecondaryColor: "#1F2937",
      textColor: "#FFFFFF",
      subtitleColor: "#D1D5DB",
      badgeBgColor: "#10B981",
      badgeTextColor: "#052E16",
      borderColor: "#10B981",
    },
  },
  BROADCAST_BOLD: {
    accentColor: "#F59E0B",
    surfaceColor: "#09090B",
    textColor: "#FFFFFF",
    clockColor: "#FDE047",
    stoppageColor: "#EF4444",
    scoreBoxBgColor: "#18181B",
    scoreBoxTextColor: "#FDE047",
    borderColor: "#F59E0B",
    cornerRadius: 4,
    lowerThird: {
      bgColor: "#09090B",
      bgSecondaryColor: "#27272A",
      textColor: "#FFFFFF",
      subtitleColor: "#FDE68A",
      badgeBgColor: "#F59E0B",
      badgeTextColor: "#09090B",
      borderColor: "#F59E0B",
    },
  },
};

const QUICK_COLOR_PALETTES: Array<{
  name: string;
  swatch: string;
  patch: Partial<TemplateLayout>;
}> = [
  {
    name: "World Cup Gold",
    swatch: "#D97706",
    patch: {
      surfaceColor: "#2A0815",
      accentColor: "#F59E0B",
      clockColor: "#FDE047",
      scoreBoxBgColor: "#4C0D24",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#F59E0B",
      textColor: "#FFFFFF",
      lowerThird: {
        bgColor: "#2A0815",
        bgSecondaryColor: "#581129",
        textColor: "#FFFFFF",
        subtitleColor: "#FDE68A",
        badgeBgColor: "#F59E0B",
        badgeTextColor: "#1C070E",
        borderColor: "#F59E0B",
      },
    },
  },
  {
    name: "Saudi Emerald",
    swatch: "#10B981",
    patch: {
      surfaceColor: "#052E1E",
      accentColor: "#10B981",
      clockColor: "#6EE7B7",
      scoreBoxBgColor: "#064E3B",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#34D399",
      textColor: "#FFFFFF",
      lowerThird: {
        bgColor: "#042318",
        bgSecondaryColor: "#064E3B",
        textColor: "#FFFFFF",
        subtitleColor: "#A7F3D0",
        badgeBgColor: "#10B981",
        badgeTextColor: "#022C22",
        borderColor: "#34D399",
      },
    },
  },
  {
    name: "Premier Purple",
    swatch: "#A855F7",
    patch: {
      surfaceColor: "#1E0536",
      accentColor: "#EC4899",
      clockColor: "#00FF85",
      scoreBoxBgColor: "#3B0764",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#E879F9",
      textColor: "#FFFFFF",
      lowerThird: {
        bgColor: "#1E0536",
        bgSecondaryColor: "#3B0764",
        textColor: "#FFFFFF",
        subtitleColor: "#F5D0FE",
        badgeBgColor: "#00FF85",
        badgeTextColor: "#1E0536",
        borderColor: "#EC4899",
      },
    },
  },
  {
    name: "Al-Kass Crimson",
    swatch: "#DC2626",
    patch: {
      surfaceColor: "#1A070A",
      accentColor: "#EF4444",
      clockColor: "#FACC15",
      scoreBoxBgColor: "#7F1D1D",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#F87171",
      textColor: "#FFFFFF",
      lowerThird: {
        bgColor: "#1C0609",
        bgSecondaryColor: "#450A0A",
        textColor: "#FFFFFF",
        subtitleColor: "#FECACA",
        badgeBgColor: "#EF4444",
        badgeTextColor: "#FFFFFF",
        borderColor: "#F87171",
      },
    },
  },
  {
    name: "Champions Navy",
    swatch: "#3B82F6",
    patch: {
      surfaceColor: "#06102B",
      accentColor: "#38BDF8",
      clockColor: "#E0F2FE",
      scoreBoxBgColor: "#1D4ED8",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#60A5FA",
      textColor: "#FFFFFF",
      lowerThird: {
        bgColor: "#06102B",
        bgSecondaryColor: "#172554",
        textColor: "#FFFFFF",
        subtitleColor: "#BAE6FD",
        badgeBgColor: "#38BDF8",
        badgeTextColor: "#06102B",
        borderColor: "#60A5FA",
      },
    },
  },
  {
    name: "Clean White TV",
    swatch: "#E2E8F0",
    patch: {
      surfaceColor: "#F8FAFC",
      accentColor: "#0284C7",
      clockColor: "#0F172A",
      scoreBoxBgColor: "#0F172A",
      scoreBoxTextColor: "#FFFFFF",
      borderColor: "#0284C7",
      textColor: "#0F172A",
      lowerThird: {
        bgColor: "#FFFFFF",
        bgSecondaryColor: "#E2E8F0",
        textColor: "#0F172A",
        subtitleColor: "#334155",
        badgeBgColor: "#0284C7",
        badgeTextColor: "#FFFFFF",
        borderColor: "#0284C7",
      },
    },
  },
];

function buildPreviewMatch(
  sportSlug: string,
  sponsors: SponsorDTO[],
  lineupMode: LineupOverlayMode,
  statusSlate: StatusSlateMode,
  showPenalties: boolean
): HydratedMatch {
  const baseSoccer: HydratedMatch = {
    id: 0,
    sportId: 1,
    sportSlug: "soccer",
    sportName: "Soccer (Football)",
    templateId: 0,
    title: "CHAMPIONS CUP FINAL · LIVE PREVIEW",
    venue: "Jaber Al-Ahmad International Stadium",
    homeTeamId: 1,
    awayTeamId: 2,
    homeScore: 2,
    awayScore: 1,
    homePenalties: showPenalties ? 4 : 0,
    awayPenalties: showPenalties ? 3 : 0,
    status: "LIVE",
    phase: showPenalties ? "PENALTIES" : "SECOND_HALF",
    halfDurationMinutes: 45,
    extraTimeDurationMinutes: 15,
    clockSeconds: 67 * 60 + 24,
    stoppageMinutes: 3,
    clockRunning: false,
    clockStartedAt: null,
    overlayState: {
      ...DEFAULT_OVERLAY_STATE,
      lineupMode,
      statusSlate,
      showPenaltyTracker: showPenalties,
    },
    homeTeam: {
      id: 1,
      sportId: 1,
      name: "Kuwait SC",
      shortName: "KUW",
      logoUrl: "/uploads/teams/default-kuw.svg",
      primaryColor: "#1D4ED8",
      secondaryColor: "#0EA5E9",
      textColor: "#FFFFFF",
    },
    awayTeam: {
      id: 2,
      sportId: 1,
      name: "FC Barcelona",
      shortName: "FCB",
      logoUrl: "/uploads/teams/default-fcb.svg",
      primaryColor: "#B91C1C",
      secondaryColor: "#1E3A8A",
      textColor: "#FFFFFF",
    },
    template: null,
    lineups: [
      {
        id: 1,
        matchId: 0,
        teamId: 1,
        playerId: 1,
        jerseyNumber: 1,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 0,
        redCard: false,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 1,
          teamId: 1,
          jerseyNumber: 1,
          name: "Sulaiman Abdulghafoor",
          displayName: "Abdulghafoor",
          position: "GK",
          photoUrl: null,
          isActive: true,
        },
      },
      {
        id: 2,
        matchId: 0,
        teamId: 1,
        playerId: 2,
        jerseyNumber: 9,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 1,
        redCard: false,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 2,
          teamId: 1,
          jerseyNumber: 9,
          name: "Yousef Nasser",
          displayName: "Y. Nasser",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
      },
      {
        id: 3,
        matchId: 0,
        teamId: 1,
        playerId: 3,
        jerseyNumber: 10,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 0,
        redCard: false,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 3,
          teamId: 1,
          jerseyNumber: 10,
          name: "Faisal Zayed",
          displayName: "F. Zayed",
          position: "MID",
          photoUrl: null,
          isActive: true,
        },
      },
      {
        id: 4,
        matchId: 0,
        teamId: 2,
        playerId: 4,
        jerseyNumber: 1,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 0,
        redCard: false,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 4,
          teamId: 2,
          jerseyNumber: 1,
          name: "Marc-Andre ter Stegen",
          displayName: "ter Stegen",
          position: "GK",
          photoUrl: null,
          isActive: true,
        },
      },
      {
        id: 5,
        matchId: 0,
        teamId: 2,
        playerId: 5,
        jerseyNumber: 19,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 0,
        redCard: false,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 5,
          teamId: 2,
          jerseyNumber: 19,
          name: "Lamine Yamal",
          displayName: "Lamine Yamal",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
      },
      {
        id: 6,
        matchId: 0,
        teamId: 2,
        playerId: 6,
        jerseyNumber: 9,
        isStarter: true,
        isOnPitch: true,
        formationX: null,
        formationY: null,
        yellowCards: 0,
        redCard: true,
        subbedInMinute: null,
        subbedOutMinute: null,
        player: {
          id: 6,
          teamId: 2,
          jerseyNumber: 9,
          name: "Robert Lewandowski",
          displayName: "Lewandowski",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
      },
    ],
    events: [
      {
        id: 901,
        matchId: 0,
        teamId: 1,
        playerId: 2,
        secondaryPlayerId: 3,
        eventType: "GOAL",
        minute: 23,
        stoppageMinute: 0,
        period: "FIRST_HALF",
        notes: null,
        isUndone: false,
        createdAt: new Date().toISOString(),
        player: {
          id: 2,
          teamId: 1,
          jerseyNumber: 9,
          name: "Yousef Nasser",
          displayName: "Y. Nasser",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
        secondaryPlayer: null,
      },
      {
        id: 902,
        matchId: 0,
        teamId: 1,
        playerId: 2,
        secondaryPlayerId: null,
        eventType: "PENALTY_GOAL",
        minute: 67,
        stoppageMinute: 0,
        period: "SECOND_HALF",
        notes: null,
        isUndone: false,
        createdAt: new Date().toISOString(),
        player: {
          id: 2,
          teamId: 1,
          jerseyNumber: 9,
          name: "Yousef Nasser",
          displayName: "Y. Nasser",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
        secondaryPlayer: null,
      },
      {
        id: 903,
        matchId: 0,
        teamId: 2,
        playerId: 5,
        secondaryPlayerId: null,
        eventType: "GOAL",
        minute: 45,
        stoppageMinute: 2,
        period: "FIRST_HALF",
        notes: null,
        isUndone: false,
        createdAt: new Date().toISOString(),
        player: {
          id: 5,
          teamId: 2,
          jerseyNumber: 19,
          name: "Lamine Yamal",
          displayName: "Lamine Yamal",
          position: "FWD",
          photoUrl: null,
          isActive: true,
        },
        secondaryPlayer: null,
      },
    ],
    penaltyKicks: showPenalties
      ? [
          { id: 1, matchId: 0, teamId: 1, playerId: null, roundNumber: 1, kickOrder: 1, result: "SCORED", createdAt: "" },
          { id: 2, matchId: 0, teamId: 2, playerId: null, roundNumber: 1, kickOrder: 2, result: "SCORED", createdAt: "" },
          { id: 3, matchId: 0, teamId: 1, playerId: null, roundNumber: 2, kickOrder: 3, result: "SCORED", createdAt: "" },
          { id: 4, matchId: 0, teamId: 2, playerId: null, roundNumber: 2, kickOrder: 4, result: "SAVED", createdAt: "" },
          { id: 5, matchId: 0, teamId: 1, playerId: null, roundNumber: 3, kickOrder: 5, result: "MISSED", createdAt: "" },
          { id: 6, matchId: 0, teamId: 2, playerId: null, roundNumber: 3, kickOrder: 6, result: "SCORED", createdAt: "" },
          { id: 7, matchId: 0, teamId: 1, playerId: null, roundNumber: 4, kickOrder: 7, result: "SCORED", createdAt: "" },
          { id: 8, matchId: 0, teamId: 2, playerId: null, roundNumber: 4, kickOrder: 8, result: "SCORED", createdAt: "" },
          { id: 9, matchId: 0, teamId: 1, playerId: null, roundNumber: 5, kickOrder: 9, result: "SCORED", createdAt: "" },
        ]
      : [],
    sponsors,
    homeRedCards: 0,
    awayRedCards: 1,
    serverTime: new Date().toISOString(),
  };

  if (sportSlug === "cricket") {
    return {
      ...baseSoccer,
      sportSlug: "cricket",
      sportName: "Cricket",
      title: "T20 CHAMPIONSHIP · LIVE PREVIEW",
      venue: "Wankhede Broadcast Arena",
      homeScore: 148,
      awayScore: 164,
      homeTeam: {
        ...baseSoccer.homeTeam,
        name: "Mumbai Strikers",
        shortName: "MUM",
        primaryColor: "#1D4ED8",
        secondaryColor: "#F59E0B",
      },
      awayTeam: {
        ...baseSoccer.awayTeam,
        name: "Lahore Falcons",
        shortName: "LHR",
        primaryColor: "#047857",
        secondaryColor: "#10B981",
      },
      sportState: {
        oversPerInnings: 20,
        innings: 2,
        battingSide: "home",
        runs: 148,
        wickets: 4,
        legalBalls: 99, // 16.3 overs
        target: 165,
        firstInningsSummary: { side: "away", runs: 164, wickets: 7, legalBalls: 120 },
        striker: { name: "R. Sharma", runs: 64, balls: 41, fours: 6, sixes: 3 },
        nonStriker: { name: "S. Yadav", runs: 28, balls: 17, fours: 3, sixes: 1 },
        bowler: { name: "S. Afridi", legalBalls: 21, runs: 24, wickets: 2, maidens: 0 },
        currentOverBalls: ["1", "4", "W", "0", "6"],
        partnershipRuns: 42,
        partnershipBalls: 26,
        extras: { wd: 4, nb: 1, b: 2, lb: 1 },
        freeHit: false,
      },
    };
  }

  if (sportSlug === "padel") {
    return {
      ...baseSoccer,
      sportSlug: "padel",
      sportName: "Padel",
      title: "PREMIER PADEL · CENTER COURT",
      venue: "Center Court 1",
      homeScore: 1,
      awayScore: 1,
      homeTeam: {
        ...baseSoccer.homeTeam,
        name: "Coello / Tapia",
        shortName: "C/T",
        primaryColor: "#0284C7",
        secondaryColor: "#38BDF8",
      },
      awayTeam: {
        ...baseSoccer.awayTeam,
        name: "Galan / Chingotto",
        shortName: "G/C",
        primaryColor: "#DC2626",
        secondaryColor: "#F97316",
      },
      sportState: {
        bestOfSets: 3,
        goldenPoint: true,
        setsHome: 1,
        setsAway: 1,
        gamesHome: 5,
        gamesAway: 4,
        pointsHome: 3, // 40
        pointsAway: 3, // 40 -> GOLDEN POINT!
        inTiebreak: false,
        tiebreakTarget: 7,
        server: "home",
        setHistory: [
          { home: 6, away: 4 },
          { home: 3, away: 6 },
        ],
        homePairLabel: "Coello / Tapia",
        awayPairLabel: "Galan / Chingotto",
        winner: null,
      },
    };
  }

  if (sportSlug === "badminton") {
    return {
      ...baseSoccer,
      sportSlug: "badminton",
      sportName: "Badminton",
      title: "BWF SUPER 1000 · COURT 1",
      venue: "Main Arena Court 1",
      homeScore: 1,
      awayScore: 1,
      homeTeam: {
        ...baseSoccer.homeTeam,
        name: "Viktor Axelsen",
        shortName: "AXE",
        primaryColor: "#B91C1C",
        secondaryColor: "#F87171",
      },
      awayTeam: {
        ...baseSoccer.awayTeam,
        name: "Shi Yuqi",
        shortName: "SHI",
        primaryColor: "#D97706",
        secondaryColor: "#FBBF24",
      },
      sportState: {
        bestOfSets: 3,
        pointsToWin: 21,
        maxCap: 30,
        setsHome: 1,
        setsAway: 1,
        pointsHome: 20,
        pointsAway: 18,
        server: "home",
        setHistory: [
          { home: 21, away: 17 },
          { home: 18, away: 21 },
        ],
        winner: null,
      },
    };
  }

  if (sportSlug === "volleyball") {
    return {
      ...baseSoccer,
      sportSlug: "volleyball",
      sportName: "Volleyball",
      title: "CHAMPIONS VOLLEYBALL · FINAL",
      venue: "PalaPanini Arena",
      homeScore: 2,
      awayScore: 1,
      homeTeam: {
        ...baseSoccer.homeTeam,
        name: "Modena Volley",
        shortName: "MOD",
        primaryColor: "#EAB308",
        secondaryColor: "#1D4ED8",
      },
      awayTeam: {
        ...baseSoccer.awayTeam,
        name: "Perugia Block",
        shortName: "PER",
        primaryColor: "#7C3AED",
        secondaryColor: "#A855F7",
      },
      sportState: {
        bestOfSets: 5,
        regularSetPoints: 25,
        decidingSetPoints: 15,
        setsHome: 2,
        setsAway: 1,
        pointsHome: 24,
        pointsAway: 22,
        server: "home",
        timeoutsHome: 1,
        timeoutsAway: 2,
        maxTimeoutsPerSet: 2,
        setHistory: [
          { home: 25, away: 21 },
          { home: 23, away: 25 },
          { home: 25, away: 19 },
        ],
        winner: null,
      },
    };
  }

  if (sportSlug === "basketball") {
    return {
      ...baseSoccer,
      sportSlug: "basketball",
      sportName: "Basketball",
      title: "ARENA BASKETBALL FINALS · GAME 7",
      venue: "Crypto Broadcast Arena",
      homeScore: 98,
      awayScore: 96,
      homeTeam: {
        ...baseSoccer.homeTeam,
        name: "LA Gold",
        shortName: "LAL",
        primaryColor: "#7E22CE",
        secondaryColor: "#FACC15",
      },
      awayTeam: {
        ...baseSoccer.awayTeam,
        name: "Boston Greens",
        shortName: "BOS",
        primaryColor: "#15803D",
        secondaryColor: "#22C55E",
      },
      sportState: {
        quarterDurationSec: 600,
        overtimeDurationSec: 300,
        shotClockSec: 24,
        quarter: 4,
        isOvertime: false,
        gameClockTenths: 425, // 00:42.5
        gameClockRunning: false,
        gameClockStartedAt: null,
        shotClockTenths: 140, // 14
        shotClockRunning: false,
        shotClockStartedAt: null,
        foulsHome: 5,
        foulsAway: 3,
        bonusThreshold: 5,
        timeoutsHome: 2,
        timeoutsAway: 3,
        maxTimeouts: 5,
        possession: "home",
        quarterScores: [
          { q: "Q1", home: 26, away: 24 },
          { q: "Q2", home: 24, away: 25 },
          { q: "Q3", home: 25, away: 23 },
          { q: "Q4", home: 23, away: 24 },
        ],
      },
    };
  }

  return baseSoccer;
}

export function TemplatesWorkspace() {
  const [workspaceMode, setWorkspaceMode] = useState<"theme" | "designer">(
    "theme"
  );
  const [editorTab, setEditorTab] = useState<"style" | "branding" | "visibility">(
    "style"
  );
  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [sponsors, setSponsors] = useState<SponsorDTO[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState("FIFA Modern Broadcast");
  const [themePreset, setThemePreset] = useState<ThemePresetType>("FIFA_MODERN");
  const [layout, setLayout] = useState<TemplateLayout>(DEFAULT_TEMPLATE_LAYOUT);
  const [isDefault, setIsDefault] = useState(false);

  // Live Preview test states
  const [previewSport, setPreviewSport] = useState<string>("soccer");
  const [previewBanner, setPreviewBanner] = useState<ActiveBanner | null>(null);
  const [previewLineup, setPreviewLineup] = useState<LineupOverlayMode>("NONE");
  const [previewSlate, setPreviewSlate] = useState<StatusSlateMode>("NONE");
  const [previewPenalties, setPreviewPenalties] = useState(false);

  // Sponsor form
  const [newSponsorName, setNewSponsorName] = useState("");
  const [newSponsorPlacement, setNewSponsorPlacement] =
    useState<SponsorPlacementType>("LOWER_THIRD");
  const [newSponsorDuration, setNewSponsorDuration] = useState("10");
  const [newSponsorLogoUrl, setNewSponsorLogoUrl] = useState("");

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [tRes, sRes] = await Promise.all([
        fetch("/api/templates", { cache: "no-store" }),
        fetch("/api/sponsors", { cache: "no-store" }),
      ]);
      const tData = await tRes.json();
      const sData = await sRes.json();
      const tList: TemplateDTO[] = Array.isArray(tData.templates)
        ? tData.templates
        : [];
      const sList: SponsorDTO[] = Array.isArray(sData.sponsors)
        ? sData.sponsors
        : [];
      setTemplates(tList);
      setSponsors(sList);

      if (tList.length > 0 && selectedId === null) {
        const first = tList.find((t) => t.isDefault) ?? tList[0];
        setSelectedId(first.id);
        setName(first.name);
        setThemePreset(first.themePreset);
        setLayout(normalizeTemplateLayout(first.layoutJson));
        setIsDefault(first.isDefault);
        if (first.sport?.slug) setPreviewSport(first.sport.slug);
      }
    } catch {
      setStatusMsg("Unable to load templates/sponsors. Ensure MySQL is running.");
    }
  }, [selectedId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const selectTemplate = (tpl: TemplateDTO) => {
    setSelectedId(tpl.id);
    setName(tpl.name);
    setThemePreset(tpl.themePreset);
    setLayout(normalizeTemplateLayout(tpl.layoutJson));
    setIsDefault(tpl.isDefault);
    if (tpl.sport?.slug) setPreviewSport(tpl.sport.slug);
  };

  const applyPreset = (preset: ThemePresetType) => {
    setThemePreset(preset);
    const patch = PRESET_DEFAULTS[preset];
    setLayout((prev) => ({
      ...prev,
      ...patch,
      lowerThird: {
        ...prev.lowerThird,
        ...(patch.lowerThird ?? {}),
      },
    }));
  };

  const applyPalette = (patch: Partial<TemplateLayout>) => {
    setLayout((prev) => ({
      ...prev,
      ...patch,
      lowerThird: {
        ...prev.lowerThird,
        ...(patch.lowerThird ?? {}),
      },
    }));
  };

  const uploadAsset = async (
    file: File,
    category: "branding" | "backgrounds" | "sponsors"
  ): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", category);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) {
      setStatusMsg("Upload failed (check file type / 12MB max).");
      return null;
    }
    const data = await res.json();
    return data.url || null;
  };

  const saveTemplate = async (asNew: boolean = false) => {
    setBusy(true);
    try {
      const payload = {
        sportSlug: previewSport,
        name: name.trim() || "Custom Template",
        themePreset,
        layoutJson: layout,
        isDefault,
      };
      const res =
        !asNew && selectedId
          ? await fetch(`/api/templates/${selectedId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/templates", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });

      if (!res.ok) {
        setStatusMsg("Failed to save template.");
        return;
      }
      const data = await res.json();
      if (data.template?.id) {
        setSelectedId(data.template.id);
      }
      await loadAll();
      setStatusMsg(
        asNew
          ? "Saved as new template!"
          : "Template saved & pushed live to connected overlays!"
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteSelectedTemplate = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await fetch(`/api/templates/${selectedId}`, { method: "DELETE" });
      setSelectedId(null);
      await loadAll();
      setStatusMsg("Template deleted.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSponsorName.trim() || !newSponsorLogoUrl) return;
    setBusy(true);
    try {
      const res = await fetch("/api/sponsors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newSponsorName.trim(),
          logoUrl: newSponsorLogoUrl,
          placement: newSponsorPlacement,
          displayDurationSec: Number(newSponsorDuration) || 10,
          isActive: true,
        }),
      });
      if (res.ok) {
        setNewSponsorName("");
        setNewSponsorLogoUrl("");
        await loadAll();
        setStatusMsg("Sponsor artwork uploaded & activated.");
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleSponsorActive = async (sponsor: SponsorDTO) => {
    await fetch(`/api/sponsors/${sponsor.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !sponsor.isActive }),
    });
    await loadAll();
  };

  const deleteSponsor = async (id: number) => {
    await fetch(`/api/sponsors/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const toggleSponsorAssignment = (sponsorId: number) => {
    const current = layout.sponsorSettings.assignedSponsorIds;
    const next = current.includes(sponsorId)
      ? current.filter((id) => id !== sponsorId)
      : [...current, sponsorId];
    setLayout({
      ...layout,
      sponsorSettings: {
        ...layout.sponsorSettings,
        assignedSponsorIds: next,
      },
    });
  };

  // Preview Test Triggers
  const triggerTest = (kind: string) => {
    setPreviewLineup("NONE");
    setPreviewSlate("NONE");
    if (kind === "CLEAR") {
      setPreviewBanner(null);
      setPreviewPenalties(false);
      return;
    }
    if (kind === "GOAL") {
      setPreviewBanner({
        type: "GOAL",
        id: `test-goal-${Date.now()}`,
        teamId: 1,
        teamName: "Kuwait SC",
        teamShortName: "KUW",
        teamLogoUrl: "/uploads/teams/default-kuw.svg",
        teamPrimaryColor: "#1D4ED8",
        teamSecondaryColor: "#0EA5E9",
        scorerName: "Yousef Nasser",
        jerseyNumber: 9,
        assistName: "Faisal Zayed",
        minuteLabel: "67'",
        goalVariant: "GOAL",
        homeScore: 2,
        awayScore: 1,
        triggeredAt: new Date().toISOString(),
        durationMs: 12000,
      });
    } else if (kind === "YELLOW") {
      setPreviewBanner({
        type: "CARD",
        id: `test-yc-${Date.now()}`,
        teamId: 2,
        teamName: "FC Barcelona",
        teamShortName: "FCB",
        teamLogoUrl: "/uploads/teams/default-fcb.svg",
        teamPrimaryColor: "#B91C1C",
        playerName: "Pedri Gonzalez",
        jerseyNumber: 8,
        cardType: "YELLOW_CARD",
        minuteLabel: "71'",
        triggeredAt: new Date().toISOString(),
        durationMs: 12000,
      });
    } else if (kind === "RED") {
      setPreviewBanner({
        type: "CARD",
        id: `test-rc-${Date.now()}`,
        teamId: 2,
        teamName: "FC Barcelona",
        teamShortName: "FCB",
        teamLogoUrl: "/uploads/teams/default-fcb.svg",
        teamPrimaryColor: "#B91C1C",
        playerName: "Robert Lewandowski",
        jerseyNumber: 9,
        cardType: "SECOND_YELLOW_RED",
        minuteLabel: "84'",
        triggeredAt: new Date().toISOString(),
        durationMs: 12000,
      });
    } else if (kind === "SUB") {
      setPreviewBanner({
        type: "SUBSTITUTION",
        id: `test-sub-${Date.now()}`,
        teamId: 1,
        teamName: "Kuwait SC",
        teamShortName: "KUW",
        teamLogoUrl: "/uploads/teams/default-kuw.svg",
        teamPrimaryColor: "#1D4ED8",
        playerInName: "Shabib Al-Khaldi",
        playerInNumber: 19,
        playerOutName: "Eid Al-Rashidi",
        playerOutNumber: 11,
        minuteLabel: "78'",
        triggeredAt: new Date().toISOString(),
        durationMs: 12000,
      });
    } else if (kind === "PENALTIES") {
      setPreviewBanner(null);
      setPreviewPenalties((v) => !v);
    } else if (kind === "LINEUP") {
      setPreviewBanner(null);
      setPreviewLineup("BOTH");
    } else if (kind === "SLATE") {
      setPreviewBanner(null);
      setPreviewSlate("HALF_TIME");
    } else if (kind === "STADIUM") {
      setPreviewBanner({
        type: "CUSTOM",
        id: `test-stadium-${Date.now()}`,
        kind: "STADIUM",
        badge: "LIVE VENUE",
        title: "Jaber Al-Ahmad International Stadium",
        subtitle: "Kuwait City · Attendance 48,200 · 24°C",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      });
    } else if (kind === "ARABIC_STADIUM") {
      setPreviewBanner({
        type: "CUSTOM",
        id: `test-ar-${Date.now()}`,
        kind: "STADIUM",
        badge: "ملعب المباراة",
        title: "استاد جابر الأحمد الدولي",
        subtitle: "دولة الكويت · الحضور الجماهيري ٤٨,٢٠٠ متفرج",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      });
    } else if (kind === "COMMENTATOR") {
      setPreviewBanner({
        type: "CUSTOM",
        id: `test-comm-${Date.now()}`,
        kind: "COMMENTATOR",
        badge: "المعلق الرياضي",
        title: "فهد العتيبي",
        subtitle: "التعليق الصوتي المباشر · كابينة البث الرئيسية",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      });
    } else if (kind === "LIVESTREAM") {
      setPreviewBanner({
        type: "CUSTOM",
        id: `test-live-${Date.now()}`,
        kind: "LIVESTREAM",
        badge: "WATCH LIVESTREAM",
        title: "Watch Live in 4K on YouTube & Twitch",
        subtitle: "youtube.com/@ScoreBroadcastLive · #MatchdayLive",
        accentColor: "#EF4444",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      });
    } else if (kind === "SPONSOR_BANNER") {
      const sample = sponsors[0];
      setPreviewBanner({
        type: "SPONSOR_BANNER",
        id: `test-sponsor-${Date.now()}`,
        sponsorName: sample?.name || "Apex Sports Broadcast",
        logoUrl: sample?.logoUrl || "/uploads/sponsors/default-sponsor-2.svg",
        badge: "OFFICIAL BROADCAST PARTNER",
        tagline: "Powering Live Championship Football Across the Region",
        bannerMode: "CARD",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      });
    }
  };

  const previewMatch = useMemo(
    () =>
      buildPreviewMatch(
        previewSport,
        sponsors,
        previewLineup,
        previewSlate,
        previewPenalties
      ),
    [previewSport, sponsors, previewLineup, previewSlate, previewPenalties]
  );

  return (
    <div className="max-w-[1680px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase tracking-wide text-white flex items-center gap-2.5">
            <Palette className="w-7 h-7 text-amber-400" />
            <span>Broadcast Template Studio, Branding &amp; Sponsors</span>
          </h1>
          <p className="text-sm text-slate-400">
            Customize colors for Scorebug &amp; Lower-Thirds, upload Tournament PNG backgrounds, Channel/Tournament logos, and Sponsor banners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher: Theme Preview vs Drag & Drop Layer Builder */}
          <div className="flex items-center rounded-xl bg-slate-900 border border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setWorkspaceMode("theme")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                workspaceMode === "theme"
                  ? "bg-sky-500/20 text-sky-200 border border-sky-400/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Theme &amp; Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode("designer")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                workspaceMode === "designer"
                  ? "bg-amber-500 text-slate-950"
                  : "text-amber-300 hover:text-amber-200"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Drag &amp; Drop Layer Builder</span>
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => saveTemplate(false)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
          >
            <Save className="w-4 h-4" />
            <span>Save Template</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveTemplate(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Save As New</span>
          </button>
          {selectedId && (
            <button
              type="button"
              disabled={busy}
              onClick={deleteSelectedTemplate}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300"
              title="Delete selected template"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)}>
            Dismiss
          </button>
        </div>
      )}

      {workspaceMode === "designer" ? (
        <div className="space-y-4">
          {/* Quick Template Switcher Bar inside Designer Mode */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Editing Template:
              </span>
              {templates.map((tpl) => {
                const spTag =
                  SPORT_CATALOG.find((s) => s.slug === tpl.sport?.slug)?.shortLabel ||
                  "ALL";
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                      selectedId === tpl.id
                        ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {tpl.isDefault && (
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    )}
                    <span>{tpl.name}</span>
                    <span className="px-1 py-0.5 rounded bg-slate-800 text-[9px] font-black uppercase text-amber-300">
                      {spTag}
                    </span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              dir="auto"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white w-56"
              placeholder="Template Name"
            />
          </div>

          <CustomSceneDesigner
            layout={layout}
            match={previewMatch}
            sportSlug={previewSport}
            onChangeSportSlug={setPreviewSport}
            onChangeLayout={setLayout}
            onUploadAsset={uploadAsset}
          />
        </div>
      ) : (
      /* Split Screen */
      <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
          Target Sport &amp; Live Preview:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {SPORT_CATALOG.map((sp) => (
            <button
              key={sp.slug}
              type="button"
              onClick={() => setPreviewSport(sp.slug)}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                previewSport === sp.slug
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800"
              }`}
            >
              {sp.name}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[440px_1fr] gap-5 items-start">
        {/* Left Controls Sidebar */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/85 overflow-hidden flex flex-col max-h-[860px]">
          {/* Sidebar Section Tabs */}
          <div className="grid grid-cols-3 bg-slate-950 border-b border-slate-800 p-1.5 gap-1 shrink-0">
            {(
              [
                ["style", "Style & Colors", Palette],
                ["branding", "Logos & PNG", ImageIcon],
                ["visibility", "Visibility", Sliders],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setEditorTab(id)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold transition-colors ${
                  editorTab === id
                    ? "bg-sky-500/20 text-sky-200 border border-sky-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="p-5 space-y-5 overflow-y-auto studio-scroll">
            {/* Saved Templates Selector (Always visible at top) */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Saved Templates ({templates.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                      selectedId === tpl.id
                        ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {tpl.isDefault && (
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    )}
                    <span>{tpl.name}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  dir="auto"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  placeholder="Template Name"
                />
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  <span>Default</span>
                </label>
              </div>
            </div>

            {/* TAB 1: STYLE & COLORS */}
            {editorTab === "style" && (
              <>
                {/* Theme Preset */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Theme Preset (Applies to All Titles)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ["FIFA_MODERN", "FIFA Modern"],
                        ["CHAMPIONS_DARK", "Champions Dark"],
                        ["CLEAN_MINIMAL", "Clean Minimal"],
                        ["BROADCAST_BOLD", "Broadcast Bold"],
                      ] as Array<[ThemePresetType, string]>
                    ).map(([preset, label]) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors ${
                          themePreset === preset
                            ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Broadcast Animation Style */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Broadcast Animation Style
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ["broadcast", "TV Broadcast Wipe"],
                        ["cinematic", "Cinematic Sweep"],
                        ["snappy", "Snappy Sports Spring"],
                        ["minimal", "Clean Editorial Fade"],
                      ] as Array<[AnimationStyle, string]>
                    ).map(([style, label]) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() =>
                          setLayout({ ...layout, animationStyle: style })
                        }
                        className={`py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-colors ${
                          layout.animationStyle === style
                            ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1-Click Broadcast Color Palettes */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    1-Click Broadcast Color Palettes
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {QUICK_COLOR_PALETTES.map((pal) => (
                      <button
                        key={pal.name}
                        type="button"
                        onClick={() => applyPalette(pal.patch)}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 text-left"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
                          style={{ backgroundColor: pal.swatch }}
                        />
                        <span className="truncate">{pal.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scorebug & Global Template Colors */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-sky-300">
                    Scorebug &amp; Global Colors
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        ["surfaceColor", "Surface"],
                        ["accentColor", "Accent"],
                        ["borderColor", "Border"],
                        ["textColor", "Text"],
                        ["clockColor", "Clock"],
                        ["stoppageColor", "Stoppage"],
                        ["scoreBoxBgColor", "Score BG"],
                        ["scoreBoxTextColor", "Score Txt"],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field} className="text-center">
                        <input
                          type="color"
                          value={layout[field]}
                          onChange={(e) =>
                            setLayout({ ...layout, [field]: e.target.value })
                          }
                          className="w-full h-8 rounded-lg bg-slate-950 border border-slate-700 p-0.5 cursor-pointer"
                        />
                        <span className="text-[10px] font-bold text-slate-400">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Lower-Third Custom Colors */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-amber-300">
                    Lower-Third Banner Colors (Goals, Stadium, Guest, Sponsors)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        ["bgColor", "BG Primary"],
                        ["bgSecondaryColor", "BG Grad 2"],
                        ["textColor", "Title Txt"],
                        ["subtitleColor", "Subtitle"],
                        ["badgeBgColor", "Badge BG"],
                        ["badgeTextColor", "Badge Txt"],
                        ["borderColor", "Border/Bar"],
                      ] as Array<[keyof TemplateLayout["lowerThird"], string]>
                    ).map(([field, label]) => (
                      <div key={field} className="text-center">
                        <input
                          type="color"
                          value={layout.lowerThird[field]}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              lowerThird: {
                                ...layout.lowerThird,
                                [field]: e.target.value,
                              },
                            })
                          }
                          className="w-full h-8 rounded-lg bg-slate-950 border border-slate-700 p-0.5 cursor-pointer"
                        />
                        <span className="text-[10px] font-bold text-slate-400">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Position, Typography, Scale, Radius */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Scorebug Position
                    </label>
                    <select
                      value={layout.scorebugPosition}
                      onChange={(e) =>
                        setLayout({
                          ...layout,
                          scorebugPosition: e.target.value as ScorebugPosition,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="top-left">Top Left</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-center">Bottom Ticker</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Typography (Auto Arabic)
                    </label>
                    <select
                      value={layout.fontFamily}
                      onChange={(e) =>
                        setLayout({
                          ...layout,
                          fontFamily: e.target.value as TemplateLayout["fontFamily"],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    >
                      <option value="barlow">Barlow Broadcast</option>
                      <option value="cairo">Cairo (Arabic + EN)</option>
                      <option value="inter">Inter Clean Sans</option>
                      <option value="mono">JetBrains Mono</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Scale ({layout.scale.toFixed(2)}x)
                    </label>
                    <input
                      type="range"
                      min={0.7}
                      max={1.35}
                      step={0.05}
                      value={layout.scale}
                      onChange={(e) =>
                        setLayout({ ...layout, scale: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Radius ({layout.cornerRadius}px)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={layout.cornerRadius}
                      onChange={(e) =>
                        setLayout({
                          ...layout,
                          cornerRadius: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                {/* Canvas Background Mode */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Canvas Background Mode
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        ["transparent", "Alpha"],
                        ["green", "Green"],
                        ["black", "Black"],
                        ["solid", "Solid"],
                        ["gradient", "Grad"],
                      ] as Array<[BackgroundMode, string]>
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          setLayout({ ...layout, backgroundMode: mode })
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                          layout.backgroundMode === mode
                            ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                            : "bg-slate-950 border-slate-800 text-slate-400"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: CUSTOM PNG THEME BACKGROUND, CHANNEL LOGO & TOURNAMENT LOGO */}
            {editorTab === "branding" && (
              <div className="space-y-5">
                {/* 1. Custom PNG Background / Tournament Theme Frame */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Tournament PNG Theme / Background</span>
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.backgroundImage.enabled}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            backgroundImage: {
                              ...layout.backgroundImage,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Show</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex-1 cursor-pointer flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {layout.backgroundImage.url
                          ? "Replace PNG Theme"
                          : "Upload 1080p PNG Theme"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadAsset(f, "backgrounds");
                          if (url) {
                            setLayout({
                              ...layout,
                              backgroundImage: {
                                ...layout.backgroundImage,
                                url,
                                enabled: true,
                              },
                            });
                          }
                        }}
                      />
                    </label>
                    {layout.backgroundImage.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setLayout({
                            ...layout,
                            backgroundImage: {
                              ...layout.backgroundImage,
                              url: null,
                              enabled: false,
                            },
                          })
                        }
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                        title="Remove background PNG"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Opacity ({Math.round(layout.backgroundImage.opacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={layout.backgroundImage.opacity}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            backgroundImage: {
                              ...layout.backgroundImage,
                              opacity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Image Fit
                      </label>
                      <select
                        value={layout.backgroundImage.fit}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            backgroundImage: {
                              ...layout.backgroundImage,
                              fit: e.target.value as "cover" | "contain" | "fill",
                            },
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="cover">Cover (16:9 Fill)</option>
                        <option value="contain">Contain</option>
                        <option value="fill">Stretch Exact</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. Channel Logo Overlay */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Channel Logo Watermark
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.channelLogo.enabled}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            channelLogo: {
                              ...layout.channelLogo,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Show</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    {layout.channelLogo.url && (
                      <img
                        src={layout.channelLogo.url}
                        alt="Channel Logo"
                        className="h-9 w-16 object-contain bg-slate-900 rounded p-1 border border-slate-800"
                      />
                    )}
                    <label className="flex-1 cursor-pointer flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {layout.channelLogo.url ? "Replace Channel PNG" : "Upload Channel Logo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadAsset(f, "branding");
                          if (url) {
                            setLayout({
                              ...layout,
                              channelLogo: {
                                ...layout.channelLogo,
                                url,
                                enabled: true,
                              },
                            });
                          }
                        }}
                      />
                    </label>
                    {layout.channelLogo.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setLayout({
                            ...layout,
                            channelLogo: {
                              ...layout.channelLogo,
                              url: null,
                              enabled: false,
                            },
                          })
                        }
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Position
                      </label>
                      <select
                        value={layout.channelLogo.position}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            channelLogo: {
                              ...layout.channelLogo,
                              position: e.target.value as OverlayCornerPosition,
                            },
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="top-right">Top Right</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-center">Top Center</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-left">Bottom Left</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Size ({layout.channelLogo.width}px)
                      </label>
                      <input
                        type="range"
                        min={48}
                        max={400}
                        step={4}
                        value={layout.channelLogo.width}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            channelLogo: {
                              ...layout.channelLogo,
                              width: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Opacity ({Math.round(layout.channelLogo.opacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={layout.channelLogo.opacity}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            channelLogo: {
                              ...layout.channelLogo,
                              opacity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          X ({layout.channelLogo.offsetX})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={layout.channelLogo.offsetX}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              channelLogo: {
                                ...layout.channelLogo,
                                offsetX: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          Y ({layout.channelLogo.offsetY})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={layout.channelLogo.offsetY}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              channelLogo: {
                                ...layout.channelLogo,
                                offsetY: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Tournament Logo Overlay */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Tournament Logo Overlay
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.tournamentLogo.enabled}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Show</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    {layout.tournamentLogo.url && (
                      <img
                        src={layout.tournamentLogo.url}
                        alt="Tournament Logo"
                        className="h-9 w-16 object-contain bg-slate-900 rounded p-1 border border-slate-800"
                      />
                    )}
                    <label className="flex-1 cursor-pointer flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {layout.tournamentLogo.url
                          ? "Replace Tournament PNG"
                          : "Upload Tournament Logo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadAsset(f, "branding");
                          if (url) {
                            setLayout({
                              ...layout,
                              tournamentLogo: {
                                ...layout.tournamentLogo,
                                url,
                                enabled: true,
                              },
                            });
                          }
                        }}
                      />
                    </label>
                    {layout.tournamentLogo.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              url: null,
                              enabled: false,
                            },
                          })
                        }
                        className="p-2 rounded-xl bg-rose-500/15 text-rose-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Corner Position
                      </label>
                      <select
                        value={layout.tournamentLogo.position}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              position: e.target.value as OverlayCornerPosition,
                            },
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="top-right">Top Right</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-center">Top Center</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Size ({layout.tournamentLogo.width}px)
                      </label>
                      <input
                        type="range"
                        min={48}
                        max={400}
                        step={4}
                        value={layout.tournamentLogo.width}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              width: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Opacity ({Math.round(layout.tournamentLogo.opacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={layout.tournamentLogo.opacity}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              opacity: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          X ({layout.tournamentLogo.offsetX})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={layout.tournamentLogo.offsetX}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              tournamentLogo: {
                                ...layout.tournamentLogo,
                                offsetX: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                          Y ({layout.tournamentLogo.offsetY})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          value={layout.tournamentLogo.offsetY}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              tournamentLogo: {
                                ...layout.tournamentLogo,
                                offsetY: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-800 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.tournamentLogo.showInlineScorebug}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              showInlineScorebug: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Embed Tournament Logo inside Scorebug bar</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.tournamentLogo.showInSlates}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            tournamentLogo: {
                              ...layout.tournamentLogo,
                              showInSlates: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Display Tournament Logo in Match Slates (HT/FT)</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ELEMENT VISIBILITY & SPONSORS */}
            {editorTab === "visibility" && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Element Visibility
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ["scorebug", "Main Scorebug"],
                        ["clock", "Match Clock"],
                        ["stoppage", "Stoppage Badge"],
                        ["teamLogos", "Team Crests"],
                        ["redCards", "Red Card Pips"],
                        ["penalties", "Penalty Score"],
                        ["sponsorBug", "Corner Sponsor"],
                        ["sponsorStrip", "Sponsor Strip"],
                        ["matchTitle", "Match Sub-Title"],
                      ] as Array<[keyof TemplateLayout["visibility"], string]>
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={layout.visibility[key]}
                          onChange={(e) =>
                            setLayout({
                              ...layout,
                              visibility: {
                                ...layout.visibility,
                                [key]: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Template Sponsor Display
                  </label>
                  <div className="flex flex-col gap-2 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.sponsorSettings.showCornerBug}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            sponsorSettings: {
                              ...layout.sponsorSettings,
                              showCornerBug: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Show Scorebug Corner Sponsor Logo</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.sponsorSettings.showRotatingStrip}
                        onChange={(e) =>
                          setLayout({
                            ...layout,
                            sponsorSettings: {
                              ...layout.sponsorSettings,
                              showRotatingStrip: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Show Rotating Partner Strip (Bottom Right)</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Live Interactive Preview + Sponsor Library */}
        <div className="space-y-5">
          {/* Live Preview Stage */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-300">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Live 1920×1080 Broadcast Preview</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["GOAL", "Goal"],
                    ["YELLOW", "Yellow"],
                    ["RED", "2Y→Red"],
                    ["SUB", "Sub"],
                    ["STADIUM", "Stadium EN"],
                    ["ARABIC_STADIUM", "ملعب (RTL)"],
                    ["COMMENTATOR", "معلق (RTL)"],
                    ["LIVESTREAM", "Watch Live"],
                    ["SPONSOR_BANNER", "Sponsor"],
                    ["PENALTIES", "Penalties"],
                    ["LINEUP", "Lineup XI"],
                    ["SLATE", "Half Time"],
                    ["CLEAR", "Clear"],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => triggerTest(kind)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      kind === "CLEAR"
                        ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                        : "bg-slate-800 hover:bg-sky-500/25 text-slate-200 hover:text-sky-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-700"
              style={{
                backgroundImage:
                  layout.backgroundMode === "transparent"
                    ? "linear-gradient(45deg, #111827 25%, #1f2937 25%, #1f2937 50%, #111827 50%, #111827 75%, #1f2937 75%, #1f2937 100%)"
                    : undefined,
                backgroundSize: "28px 28px",
              }}
            >
              <BroadcastCanvas
                match={previewMatch}
                layoutOverride={layout}
                themePresetOverride={themePreset}
                bannerOverride={previewBanner}
                persistBanners
                contained
              />
            </div>
          </div>

          {/* Sponsor Logos & Banners Library */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-300">
              Sponsor Logos &amp; Lower-Third Banners Manager
            </h2>

            <form
              onSubmit={handleCreateSponsor}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end p-3.5 rounded-xl bg-slate-950 border border-slate-800"
            >
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Sponsor Name
                </label>
                <input
                  type="text"
                  dir="auto"
                  required
                  value={newSponsorName}
                  onChange={(e) => setNewSponsorName(e.target.value)}
                  placeholder="e.g. Zain Sports / زين"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Placement / Type
                </label>
                <select
                  value={newSponsorPlacement}
                  onChange={(e) =>
                    setNewSponsorPlacement(
                      e.target.value as SponsorPlacementType
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="LOWER_THIRD">Sponsor Banner (Lower-Third)</option>
                  <option value="SCOREBUG_CORNER">Scorebug Corner Logo</option>
                  <option value="ROTATING_STRIP">Rotating Strip Logo</option>
                  <option value="LINEUP_FOOTER">Lineup Footer Logo</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Duration (sec)
                </label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={newSponsorDuration}
                  onChange={(e) => setNewSponsorDuration(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Logo / Banner PNG
                </label>
                <label className="cursor-pointer flex items-center justify-center gap-1.5 h-[32px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{newSponsorLogoUrl ? "Ready ✓" : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadAsset(f, "sponsors");
                      if (url) setNewSponsorLogoUrl(url);
                    }}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy || !newSponsorName || !newSponsorLogoUrl}
                className="h-[32px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
              >
                Add Sponsor
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sponsors.map((s) => {
                const assigned =
                  layout.sponsorSettings.assignedSponsorIds.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={s.logoUrl}
                        alt={s.name}
                        className="h-9 w-20 object-contain bg-slate-900 rounded p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {s.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {s.placement} · {s.displayDurationSec}s
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSponsorAssignment(s.id)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border ${
                          assigned
                            ? "bg-sky-500/20 border-sky-400/50 text-sky-300"
                            : "bg-slate-800 border-slate-700 text-slate-400"
                        }`}
                        title="Assign sponsor to current template"
                      >
                        {assigned ? <Check className="w-3 h-3" /> : "Use"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSponsorActive(s)}
                        className={`px-2 py-1 rounded text-[10px] font-bold ${
                          s.isActive
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-800 text-slate-500"
                        }`}
                      >
                        {s.isActive ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSponsor(s.id)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
