import type {
  MatchEventTypeValue,
  MatchPhaseType,
  PenaltyKickResultType,
} from "@/lib/types";

export interface SportPhaseMeta {
  phase: MatchPhaseType;
  label: string;
  shortLabel: string;
  clockActive: boolean;
  startClockSeconds: (halfDurationMin: number, extraTimeMin: number) => number;
  regulationEndMinute?: (halfDurationMin: number, extraTimeMin: number) => number;
}

export interface ClockStateInput {
  clockSeconds: number;
  clockRunning: boolean;
  clockStartedAt: Date | string | null;
  phase: MatchPhaseType;
  halfDurationMinutes: number;
  extraTimeDurationMinutes: number;
  stoppageMinutes: number;
}

export interface FormattedMatchTime {
  totalSeconds: number;
  displayClock: string;
  minute: number;
  stoppageMinute: number;
  stoppageBadge: string | null;
  phaseShortLabel: string;
  eventMinuteLabel: string;
}

export interface ScoreCalculationInput {
  homeTeamId: number;
  awayTeamId: number;
  events: Array<{
    teamId: number | null;
    eventType: MatchEventTypeValue;
    isUndone: boolean;
    notes: string | null;
  }>;
  penaltyKicks: Array<{
    teamId: number;
    result: PenaltyKickResultType;
  }>;
}

export interface ScoreCalculationResult {
  homeScore: number;
  awayScore: number;
  homePenalties: number;
  awayPenalties: number;
}

export interface SportDefinition {
  slug: string;
  name: string;
  defaultHalfDurationMinutes: number;
  defaultExtraTimeDurationMinutes: number;
  maxStarters: number;
  positions: string[];
  phases: SportPhaseMeta[];
  getPhaseMeta(phase: MatchPhaseType): SportPhaseMeta;
  getNextPhase(
    currentPhase: MatchPhaseType,
    isTied: boolean,
    allowExtraTime?: boolean
  ): MatchPhaseType;
  computeElapsedSeconds(input: ClockStateInput, nowMs?: number): number;
  formatClock(input: ClockStateInput, nowMs?: number): FormattedMatchTime;
  formatEventMinute(
    minute: number,
    stoppageMinute: number,
    period: string,
    halfDurationMinutes?: number,
    extraTimeDurationMinutes?: number
  ): string;
  recalculateScores(input: ScoreCalculationInput): ScoreCalculationResult;
}
