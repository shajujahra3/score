import type { MatchPhaseType } from "@/lib/types";
import type {
  ClockStateInput,
  FormattedMatchTime,
  ScoreCalculationInput,
  ScoreCalculationResult,
  SportDefinition,
  SportPhaseMeta,
} from "./types";

const SOCCER_PHASES: SportPhaseMeta[] = [
  {
    phase: "PRE_MATCH",
    label: "Pre-Match",
    shortLabel: "PRE",
    clockActive: false,
    startClockSeconds: () => 0,
  },
  {
    phase: "FIRST_HALF",
    label: "1st Half",
    shortLabel: "1H",
    clockActive: true,
    startClockSeconds: () => 0,
    regulationEndMinute: (half) => half,
  },
  {
    phase: "HALF_TIME",
    label: "Half Time",
    shortLabel: "HT",
    clockActive: false,
    startClockSeconds: (half) => half * 60,
  },
  {
    phase: "SECOND_HALF",
    label: "2nd Half",
    shortLabel: "2H",
    clockActive: true,
    startClockSeconds: (half) => half * 60,
    regulationEndMinute: (half) => half * 2,
  },
  {
    phase: "EXTRA_TIME_1",
    label: "Extra Time 1st",
    shortLabel: "ET1",
    clockActive: true,
    startClockSeconds: (half) => half * 2 * 60,
    regulationEndMinute: (half, et) => half * 2 + et,
  },
  {
    phase: "EXTRA_TIME_BREAK",
    label: "ET Half Time",
    shortLabel: "ET HT",
    clockActive: false,
    startClockSeconds: (half, et) => (half * 2 + et) * 60,
  },
  {
    phase: "EXTRA_TIME_2",
    label: "Extra Time 2nd",
    shortLabel: "ET2",
    clockActive: true,
    startClockSeconds: (half, et) => (half * 2 + et) * 60,
    regulationEndMinute: (half, et) => half * 2 + et * 2,
  },
  {
    phase: "PENALTIES",
    label: "Penalty Shootout",
    shortLabel: "PEN",
    clockActive: false,
    startClockSeconds: (half, et) => (half * 2 + et * 2) * 60,
  },
  {
    phase: "FULL_TIME",
    label: "Full Time",
    shortLabel: "FT",
    clockActive: false,
    startClockSeconds: (half) => half * 2 * 60,
  },
];

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function computeSoccerElapsedSeconds(
  input: Pick<ClockStateInput, "clockSeconds" | "clockRunning" | "clockStartedAt">,
  nowMs: number = Date.now()
): number {
  const base = Math.max(0, input.clockSeconds);
  if (!input.clockRunning || !input.clockStartedAt) {
    return base;
  }
  const startedMs =
    typeof input.clockStartedAt === "string"
      ? new Date(input.clockStartedAt).getTime()
      : input.clockStartedAt.getTime();
  if (Number.isNaN(startedMs)) return base;
  const deltaSec = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  return base + deltaSec;
}

export function formatSoccerEventMinute(
  minute: number,
  stoppageMinute: number,
  period: string,
  halfDurationMinutes: number = 45,
  extraTimeDurationMinutes: number = 15
): string {
  const isET = period === "EXTRA_TIME_1" || period === "EXTRA_TIME_2";
  const prefix = isET ? "ET " : "";

  if (stoppageMinute > 0) {
    return `${prefix}${minute}+${stoppageMinute}'`;
  }

  // If the stored minute exceeds regulation end for the period without explicit stoppageMinute
  if (period === "FIRST_HALF" && minute > halfDurationMinutes) {
    return `${halfDurationMinutes}+${minute - halfDurationMinutes}'`;
  }
  if (period === "SECOND_HALF" && minute > halfDurationMinutes * 2) {
    return `${halfDurationMinutes * 2}+${minute - halfDurationMinutes * 2}'`;
  }
  if (period === "EXTRA_TIME_1" && minute > halfDurationMinutes * 2 + extraTimeDurationMinutes) {
    const cap = halfDurationMinutes * 2 + extraTimeDurationMinutes;
    return `ET ${cap}+${minute - cap}'`;
  }
  if (
    period === "EXTRA_TIME_2" &&
    minute > halfDurationMinutes * 2 + extraTimeDurationMinutes * 2
  ) {
    const cap = halfDurationMinutes * 2 + extraTimeDurationMinutes * 2;
    return `ET ${cap}+${minute - cap}'`;
  }

  return `${prefix}${Math.max(1, minute)}'`;
}

export const soccerSport: SportDefinition = {
  slug: "soccer",
  name: "Soccer (Football)",
  defaultHalfDurationMinutes: 45,
  defaultExtraTimeDurationMinutes: 15,
  maxStarters: 11,
  positions: ["GK", "DEF", "MID", "FWD"],
  phases: SOCCER_PHASES,

  getPhaseMeta(phase: MatchPhaseType): SportPhaseMeta {
    return (
      SOCCER_PHASES.find((p) => p.phase === phase) ?? SOCCER_PHASES[0]
    );
  },

  getNextPhase(
    currentPhase: MatchPhaseType,
    isTied: boolean,
    allowExtraTime: boolean = false
  ): MatchPhaseType {
    switch (currentPhase) {
      case "PRE_MATCH":
        return "FIRST_HALF";
      case "FIRST_HALF":
        return "HALF_TIME";
      case "HALF_TIME":
        return "SECOND_HALF";
      case "SECOND_HALF":
        return isTied && allowExtraTime ? "EXTRA_TIME_1" : "FULL_TIME";
      case "EXTRA_TIME_1":
        return "EXTRA_TIME_BREAK";
      case "EXTRA_TIME_BREAK":
        return "EXTRA_TIME_2";
      case "EXTRA_TIME_2":
        return isTied ? "PENALTIES" : "FULL_TIME";
      case "PENALTIES":
        return "FULL_TIME";
      case "FULL_TIME":
      default:
        return "FULL_TIME";
    }
  },

  computeElapsedSeconds(input: ClockStateInput, nowMs: number = Date.now()): number {
    return computeSoccerElapsedSeconds(input, nowMs);
  },

  formatClock(input: ClockStateInput, nowMs: number = Date.now()): FormattedMatchTime {
    const totalSeconds = computeSoccerElapsedSeconds(input, nowMs);
    const meta = this.getPhaseMeta(input.phase);
    const half = input.halfDurationMinutes || 45;
    const et = input.extraTimeDurationMinutes || 15;
    const regEndMin = meta.regulationEndMinute?.(half, et);

    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    let displayClock = `${pad2(mins)}:${pad2(secs)}`;
    let minute = Math.max(1, mins + 1);
    let stoppageMinute = 0;

    if (!meta.clockActive) {
      if (input.phase === "PRE_MATCH") displayClock = "00:00";
      else if (input.phase === "HALF_TIME") displayClock = "HT";
      else if (input.phase === "EXTRA_TIME_BREAK") displayClock = "ET HT";
      else if (input.phase === "PENALTIES") displayClock = "PEN";
      else if (input.phase === "FULL_TIME") displayClock = "FT";
    } else if (regEndMin !== undefined && mins >= regEndMin) {
      const regEndSec = regEndMin * 60;
      const overtimeSec = totalSeconds - regEndSec;
      const overtimeMin = Math.floor(overtimeSec / 60);
      displayClock = `${pad2(regEndMin)}:00`;
      minute = regEndMin;
      stoppageMinute = Math.max(1, overtimeMin + 1);
    }

    const activeStoppage =
      input.stoppageMinutes > 0
        ? `+${input.stoppageMinutes}'`
        : stoppageMinute > 0
          ? `+${stoppageMinute}'`
          : null;

    const eventMinuteLabel = formatSoccerEventMinute(
      minute,
      stoppageMinute,
      input.phase,
      half,
      et
    );

    return {
      totalSeconds,
      displayClock,
      minute,
      stoppageMinute,
      stoppageBadge: activeStoppage,
      phaseShortLabel: meta.shortLabel,
      eventMinuteLabel,
    };
  },

  formatEventMinute: formatSoccerEventMinute,

  recalculateScores(input: ScoreCalculationInput): ScoreCalculationResult {
    let homeScore = 0;
    let awayScore = 0;

    for (const ev of input.events) {
      if (ev.isUndone) continue;

      if (ev.eventType === "SCORE_OVERRIDE" && ev.notes) {
        try {
          const parsed = JSON.parse(ev.notes) as {
            homeScore?: number;
            awayScore?: number;
          };
          if (typeof parsed.homeScore === "number") homeScore = Math.max(0, parsed.homeScore);
          if (typeof parsed.awayScore === "number") awayScore = Math.max(0, parsed.awayScore);
        } catch {
          // ignore malformed override notes
        }
        continue;
      }

      if (ev.eventType === "GOAL" || ev.eventType === "PENALTY_GOAL") {
        if (ev.teamId === input.homeTeamId) homeScore += 1;
        else if (ev.teamId === input.awayTeamId) awayScore += 1;
      } else if (ev.eventType === "OWN_GOAL") {
        // Own goal committed by teamId awards goal to opponent
        if (ev.teamId === input.homeTeamId) awayScore += 1;
        else if (ev.teamId === input.awayTeamId) homeScore += 1;
      }
    }

    let homePenalties = 0;
    let awayPenalties = 0;
    for (const kick of input.penaltyKicks) {
      if (kick.result !== "SCORED") continue;
      if (kick.teamId === input.homeTeamId) homePenalties += 1;
      else if (kick.teamId === input.awayTeamId) awayPenalties += 1;
    }

    return {
      homeScore,
      awayScore,
      homePenalties,
      awayPenalties,
    };
  },
};

export interface ShootoutRoundSummary {
  totalRounds: number;
  isSuddenDeath: boolean;
  homeKicks: Array<{
    id: number;
    roundNumber: number;
    result: "SCORED" | "MISSED" | "SAVED";
    playerName?: string;
  }>;
  awayKicks: Array<{
    id: number;
    roundNumber: number;
    result: "SCORED" | "MISSED" | "SAVED";
    playerName?: string;
  }>;
}

export function buildShootoutSummary(
  homeTeamId: number,
  awayTeamId: number,
  kicks: Array<{
    id: number;
    teamId: number;
    roundNumber: number;
    result: "SCORED" | "MISSED" | "SAVED";
    player?: { name: string; displayName: string | null } | null;
  }>
): ShootoutRoundSummary {
  const homeKicks = kicks
    .filter((k) => k.teamId === homeTeamId)
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map((k) => ({
      id: k.id,
      roundNumber: k.roundNumber,
      result: k.result,
      playerName: k.player?.displayName || k.player?.name,
    }));

  const awayKicks = kicks
    .filter((k) => k.teamId === awayTeamId)
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map((k) => ({
      id: k.id,
      roundNumber: k.roundNumber,
      result: k.result,
      playerName: k.player?.displayName || k.player?.name,
    }));

  const maxRound = Math.max(
    5,
    homeKicks.length,
    awayKicks.length,
    ...kicks.map((k) => k.roundNumber)
  );
  const isSuddenDeath = maxRound > 5;

  return {
    totalRounds: maxRound,
    isSuddenDeath,
    homeKicks,
    awayKicks,
  };
}
