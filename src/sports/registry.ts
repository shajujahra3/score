import { soccerSport } from "./soccer";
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

export const MULTI_SPORT_SEED_CONFIGS = [
  {
    slug: "soccer",
    name: "Soccer (Football)",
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
    slug: "futsal",
    name: "Futsal",
    configJson: {
      periods: 2,
      halfDurationMinutes: 20,
      extraTimeDurationMinutes: 5,
      maxStarters: 5,
      supportsStoppageTime: false,
      supportsPenalties: true,
      positions: ["GK", "FIX", "ALA", "PIV"],
    },
  },
  {
    slug: "basketball",
    name: "Basketball",
    configJson: {
      periods: 4,
      quarterDurationMinutes: 10,
      overtimeDurationMinutes: 5,
      maxStarters: 5,
      clockDirection: "DOWN",
      positions: ["PG", "SG", "SF", "PF", "C"],
    },
  },
] as const;
