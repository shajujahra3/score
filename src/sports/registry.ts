import { soccerSport } from "./soccer";
import {
  applyCricketAction,
  createDefaultCricketState,
  normalizeCricketState,
} from "./cricket";
import {
  applyPadelAction,
  createDefaultPadelState,
  normalizePadelState,
} from "./padel";
import {
  applyBadmintonAction,
  createDefaultBadmintonState,
  normalizeBadmintonState,
} from "./badminton";
import {
  applyVolleyballAction,
  createDefaultVolleyballState,
  normalizeVolleyballState,
} from "./volleyball";
import {
  applyBasketballAction,
  createDefaultBasketballState,
  normalizeBasketballState,
} from "./basketball";
import type { ActiveBanner, MatchPhaseType } from "@/lib/types";
import type { SportDefinition } from "./types";

const sportRegistry: Record<string, SportDefinition> = {
  soccer: soccerSport,
};

export function getSportDefinition(slug: string = "soccer"): SportDefinition {
  return sportRegistry[slug.toLowerCase()] ?? soccerSport;
}

export function listRegisteredSports(): SportDefinition[] {
  return Object.values(sportRegistry);
}

export const SPORT_CATALOG = [
  {
    slug: "soccer",
    name: "Soccer (Football)",
    shortLabel: "Football",
    maxStarters: 11,
    positions: ["GK", "DEF", "MID", "FWD"],
    configJson: {
      periods: 2,
      halfDurationMinutes: 45,
      extraTimeDurationMinutes: 15,
      maxStarters: 11,
      supportsStoppageTime: true,
      supportsPenalties: true,
      positions: ["GK", "DEF", "MID", "FWD"],
    },
  },
  {
    slug: "cricket",
    name: "Cricket",
    shortLabel: "Cricket",
    maxStarters: 11,
    positions: ["BAT", "BOWL", "AR", "WK"],
    configJson: {
      innings: 2,
      oversPerInnings: 20,
      maxStarters: 11,
      positions: ["BAT", "BOWL", "AR", "WK"],
    },
  },
  {
    slug: "padel",
    name: "Padel",
    shortLabel: "Padel",
    maxStarters: 2,
    positions: ["RIGHT", "LEFT", "DBL", "SGL"],
    configJson: {
      bestOfSets: 3,
      goldenPoint: true,
      maxStarters: 2,
      positions: ["RIGHT", "LEFT", "DBL", "SGL"],
    },
  },
  {
    slug: "badminton",
    name: "Badminton",
    shortLabel: "Badminton",
    maxStarters: 2,
    positions: ["SGL", "DBL", "FRONT", "BACK"],
    configJson: {
      bestOfSets: 3,
      targetPoints: 21,
      maxPointsCap: 30,
      maxStarters: 2,
      positions: ["SGL", "DBL", "FRONT", "BACK"],
    },
  },
  {
    slug: "volleyball",
    name: "Volleyball",
    shortLabel: "Volleyball",
    maxStarters: 6,
    positions: ["SET", "OH", "MB", "OPP", "LIB"],
    configJson: {
      bestOfSets: 5,
      setTargetPoints: 25,
      decidingSetTargetPoints: 15,
      maxStarters: 6,
      positions: ["SET", "OH", "MB", "OPP", "LIB"],
    },
  },
  {
    slug: "basketball",
    name: "Basketball",
    shortLabel: "Basketball",
    maxStarters: 5,
    positions: ["PG", "SG", "SF", "PF", "C"],
    configJson: {
      periods: 4,
      quarterDurationMinutes: 10,
      overtimeDurationMinutes: 5,
      shotClockSeconds: 24,
      maxStarters: 5,
      clockDirection: "DOWN",
      positions: ["PG", "SG", "SF", "PF", "C"],
    },
  },
] as const;

export const MULTI_SPORT_SEED_CONFIGS = SPORT_CATALOG;

export function getSportCatalogMeta(slug: string = "soccer") {
  const lower = slug.toLowerCase();
  return (
    SPORT_CATALOG.find((s) => s.slug === lower) ?? SPORT_CATALOG[0]
  );
}

export function createInitialSportState(
  slug: string,
  config?: Record<string, unknown>
): Record<string, unknown> | null {
  switch (slug.toLowerCase()) {
    case "cricket":
      return createDefaultCricketState(config) as unknown as Record<string, unknown>;
    case "padel":
      return createDefaultPadelState(config) as unknown as Record<string, unknown>;
    case "badminton":
      return createDefaultBadmintonState(config) as unknown as Record<string, unknown>;
    case "volleyball":
      return createDefaultVolleyballState(config) as unknown as Record<string, unknown>;
    case "basketball":
      return createDefaultBasketballState(config) as unknown as Record<string, unknown>;
    default:
      return null;
  }
}

export function normalizeSportState(
  slug: string,
  raw: unknown
): Record<string, unknown> | null {
  switch (slug.toLowerCase()) {
    case "cricket":
      return normalizeCricketState(raw) as unknown as Record<string, unknown>;
    case "padel":
      return normalizePadelState(raw) as unknown as Record<string, unknown>;
    case "badminton":
      return normalizeBadmintonState(raw) as unknown as Record<string, unknown>;
    case "volleyball":
      return normalizeVolleyballState(raw) as unknown as Record<string, unknown>;
    case "basketball":
      return normalizeBasketballState(raw) as unknown as Record<string, unknown>;
    default:
      return null;
  }
}

export function applyMultiSportAction(
  slug: string,
  rawState: unknown,
  action: Record<string, unknown>,
  ctx: {
    homeName: string;
    awayName: string;
    homeShort: string;
    awayShort: string;
    homeColor: string;
    awayColor: string;
  }
): {
  state: Record<string, unknown>;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
} | null {
  switch (slug.toLowerCase()) {
    case "cricket": {
      const res = applyCricketAction(rawState, action, ctx);
      return { ...res, state: res.state as unknown as Record<string, unknown> };
    }
    case "padel": {
      const res = applyPadelAction(rawState, action, ctx);
      return { ...res, state: res.state as unknown as Record<string, unknown> };
    }
    case "badminton": {
      const res = applyBadmintonAction(rawState, action, ctx);
      return { ...res, state: res.state as unknown as Record<string, unknown> };
    }
    case "volleyball": {
      const res = applyVolleyballAction(rawState, action, ctx);
      return { ...res, state: res.state as unknown as Record<string, unknown> };
    }
    case "basketball": {
      const res = applyBasketballAction(rawState, action, ctx);
      return { ...res, state: res.state as unknown as Record<string, unknown> };
    }
    default:
      return null;
  }
}
