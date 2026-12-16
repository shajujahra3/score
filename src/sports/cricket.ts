import type { ActiveBanner, MatchPhaseType } from "@/lib/types";

export interface CricketBatter {
  playerId?: number | null;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
}

export interface CricketBowler {
  playerId?: number | null;
  name: string;
  legalBalls: number;
  runs: number;
  wickets: number;
}

export interface CricketInningsSummary {
  battingSide: "home" | "away";
  runs: number;
  wickets: number;
  legalBalls: number;
}

export interface CricketState {
  oversPerInnings: number;
  innings: 1 | 2;
  battingSide: "home" | "away";
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: { wd: number; nb: number; b: number; lb: number };
  firstInnings: CricketInningsSummary | null;
  target: number | null;
  striker: CricketBatter;
  nonStriker: CricketBatter;
  bowler: CricketBowler;
  currentOverBalls: string[];
  partnershipRuns: number;
  partnershipBalls: number;
  lastEventText: string | null;
  matchResult: string | null;
}

export function createDefaultCricketState(
  config?: Record<string, unknown>
): CricketState {
  const oversPerInnings = Math.max(
    1,
    Math.min(90, Number(config?.oversPerInnings ?? 20) || 20)
  );
  return {
    oversPerInnings,
    innings: 1,
    battingSide: "home",
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wd: 0, nb: 0, b: 0, lb: 0 },
    firstInnings: null,
    target: null,
    striker: { name: "Batter 1", runs: 0, balls: 0, fours: 0, sixes: 0 },
    nonStriker: { name: "Batter 2", runs: 0, balls: 0, fours: 0, sixes: 0 },
    bowler: { name: "Bowler", legalBalls: 0, runs: 0, wickets: 0 },
    currentOverBalls: [],
    partnershipRuns: 0,
    partnershipBalls: 0,
    lastEventText: null,
    matchResult: null,
  };
}

export function normalizeCricketState(raw: unknown): CricketState {
  const base = createDefaultCricketState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<CricketState>;
  return {
    ...base,
    ...obj,
    extras: { ...base.extras, ...(obj.extras ?? {}) },
    striker: { ...base.striker, ...(obj.striker ?? {}) },
    nonStriker: { ...base.nonStriker, ...(obj.nonStriker ?? {}) },
    bowler: { ...base.bowler, ...(obj.bowler ?? {}) },
    currentOverBalls: Array.isArray(obj.currentOverBalls)
      ? obj.currentOverBalls
      : [],
  };
}

export function formatCricketOvers(legalBalls: number): string {
  const safe = Math.max(0, Math.floor(legalBalls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function computeCricketCRR(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return "0.00";
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function computeCricketRRR(
  runs: number,
  target: number | null,
  legalBalls: number,
  oversPerInnings: number
): string | null {
  if (!target) return null;
  const runsNeeded = Math.max(0, target - runs);
  const ballsLeft = Math.max(0, oversPerInnings * 6 - legalBalls);
  if (runsNeeded === 0) return "0.00";
  if (ballsLeft <= 0) return "∞";
  return ((runsNeeded / ballsLeft) * 6).toFixed(2);
}

export function getCricketTargetSummary(
  state: CricketState,
  battingTeamShort: string
): string | null {
  if (!state.target) return null;
  const runsNeeded = Math.max(0, state.target - state.runs);
  const ballsLeft = Math.max(0, state.oversPerInnings * 6 - state.legalBalls);
  if (runsNeeded === 0) return `${battingTeamShort} WON BY ${10 - state.wickets} WKTS`;
  if (ballsLeft === 0 || state.wickets >= 10) {
    if (state.runs === state.target - 1) return "MATCH TIED";
    return `NEEDED ${runsNeeded} · DEFENDED`;
  }
  return `${battingTeamShort} need ${runsNeeded} off ${ballsLeft} balls`;
}

export interface CricketActionResult {
  state: CricketState;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
}

function deriveScores(state: CricketState): { homeScore: number; awayScore: number } {
  const homeScore =
    state.battingSide === "home"
      ? state.runs
      : state.firstInnings?.battingSide === "home"
        ? state.firstInnings.runs
        : 0;
  const awayScore =
    state.battingSide === "away"
      ? state.runs
      : state.firstInnings?.battingSide === "away"
        ? state.firstInnings.runs
        : 0;
  return { homeScore, awayScore };
}

export function applyCricketAction(
  rawState: unknown,
  action: Record<string, unknown>,
  ctx: {
    homeName: string;
    homeShort: string;
    homeColor: string;
    awayName: string;
    awayShort: string;
    awayColor: string;
  }
): CricketActionResult {
  const prev = normalizeCricketState(rawState);
  const state: CricketState = JSON.parse(JSON.stringify(prev));
  const type = String(action.type || "");
  const battingShort = state.battingSide === "home" ? ctx.homeShort : ctx.awayShort;
  const battingColor = state.battingSide === "home" ? ctx.homeColor : ctx.awayColor;
  let summary = "Cricket update";
  let banner: ActiveBanner | null = null;
  let phase: MatchPhaseType = state.innings === 1 ? "FIRST_HALF" : "SECOND_HALF";

  if (type === "BALL") {
    const run = Math.max(0, Math.min(7, Number(action.run ?? 0) || 0));
    const extra = action.extra ? String(action.extra).toUpperCase() : null;
    const isWicket = Boolean(action.wicket);
    const dismissalType = String(action.dismissalType || "OUT");

    let ballLabel = String(run);
    let isLegalDelivery = true;
    let totalRunsAdded = run;
    let batterRunsAdded = run;
    let bowlerRunsAdded = run;

    if (extra === "WD") {
      isLegalDelivery = false;
      totalRunsAdded = 1 + run;
      batterRunsAdded = 0;
      bowlerRunsAdded = 1 + run;
      state.extras.wd += totalRunsAdded;
      ballLabel = run > 0 ? `${run}WD` : "WD";
    } else if (extra === "NB") {
      isLegalDelivery = false;
      totalRunsAdded = 1 + run;
      batterRunsAdded = run;
      bowlerRunsAdded = 1 + run;
      state.extras.nb += 1;
      ballLabel = run > 0 ? `${run}NB` : "NB";
    } else if (extra === "B") {
      batterRunsAdded = 0;
      bowlerRunsAdded = 0;
      state.extras.b += run;
      ballLabel = `${run}B`;
    } else if (extra === "LB") {
      batterRunsAdded = 0;
      bowlerRunsAdded = 0;
      state.extras.lb += run;
      ballLabel = `${run}LB`;
    }

    if (isWicket) {
      ballLabel = extra ? `${ballLabel}+W` : "W";
      state.wickets = Math.min(10, state.wickets + 1);
      if (dismissalType !== "RUN OUT") {
        state.bowler.wickets += 1;
      }
    }

    state.runs += totalRunsAdded;
    state.partnershipRuns += totalRunsAdded;
    state.bowler.runs += bowlerRunsAdded;

    // Reset currentOverBalls at start of a fresh over (after 6 legal balls completed previously)
    if (state.legalBalls > 0 && state.legalBalls % 6 === 0 && state.currentOverBalls.length >= 6) {
      state.currentOverBalls = [];
    }

    if (isLegalDelivery) {
      state.legalBalls += 1;
      state.partnershipBalls += 1;
      state.striker.balls += 1;
      state.bowler.legalBalls += 1;
    }

    if (batterRunsAdded > 0) {
      state.striker.runs += batterRunsAdded;
      if (batterRunsAdded === 4) state.striker.fours += 1;
      if (batterRunsAdded === 6) state.striker.sixes += 1;
    }

    state.currentOverBalls.push(ballLabel);
    if (state.currentOverBalls.length > 10) {
      state.currentOverBalls = state.currentOverBalls.slice(-10);
    }

    // Banner triggers
    const nowIso = new Date().toISOString();
    if (isWicket) {
      const outName = state.striker.name;
      banner = {
        type: "CUSTOM",
        id: `crk-w-${Date.now()}`,
        badge: `WICKET · ${dismissalType}`,
        title: `${outName} ${state.striker.runs} (${state.striker.balls})`,
        subtitle: `${battingShort} ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)} ov)`,
        accentColor: "#EF4444",
        triggeredAt: nowIso,
        durationMs: 6500,
      };
      state.partnershipRuns = 0;
      state.partnershipBalls = 0;
      state.striker = {
        name: `Batter ${Math.min(11, state.wickets + 2)}`,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
      };
      summary = `WICKET (${dismissalType}) · ${outName} — ${state.runs}/${state.wickets}`;
    } else if (batterRunsAdded === 6) {
      banner = {
        type: "CUSTOM",
        id: `crk-6-${Date.now()}`,
        badge: "MAXIMUM · SIX!",
        title: `${state.striker.name} · 6 RUNS`,
        subtitle: `${battingShort} ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)} ov)`,
        accentColor: "#F59E0B",
        triggeredAt: nowIso,
        durationMs: 5000,
      };
      summary = `SIX! ${state.striker.name} — ${state.runs}/${state.wickets}`;
    } else if (batterRunsAdded === 4) {
      banner = {
        type: "CUSTOM",
        id: `crk-4-${Date.now()}`,
        badge: "BOUNDARY · FOUR!",
        title: `${state.striker.name} · 4 RUNS`,
        subtitle: `${battingShort} ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)} ov)`,
        accentColor: battingColor,
        triggeredAt: nowIso,
        durationMs: 4500,
      };
      summary = `FOUR! ${state.striker.name} — ${state.runs}/${state.wickets}`;
    } else {
      summary = `Ball ${ballLabel} · ${battingShort} ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)})`;
    }

    // Auto-rotate strike on odd runs
    if (!isWicket && run % 2 === 1) {
      const tmp = state.striker;
      state.striker = state.nonStriker;
      state.nonStriker = tmp;
    }

    // End of over auto-rotate strike
    if (isLegalDelivery && state.legalBalls % 6 === 0) {
      const tmp = state.striker;
      state.striker = state.nonStriker;
      state.nonStriker = tmp;
    }

    // Check 2nd innings target chased
    if (state.innings === 2 && state.target && state.runs >= state.target) {
      phase = "FULL_TIME";
      state.matchResult = `${battingShort} WON BY ${10 - state.wickets} WICKETS`;
      banner = {
        type: "CUSTOM",
        id: `crk-win-${Date.now()}`,
        badge: "MATCH RESULT",
        title: state.matchResult,
        subtitle: `${battingShort} ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)} ov)`,
        accentColor: "#10B981",
        triggeredAt: nowIso,
        durationMs: 10000,
      };
    }

    state.lastEventText = summary;
  } else if (type === "SWAP_STRIKE") {
    const tmp = state.striker;
    state.striker = state.nonStriker;
    state.nonStriker = tmp;
    summary = `Swapped strike → ${state.striker.name}*`;
  } else if (type === "SET_PLAYERS") {
    if (action.strikerName !== undefined) {
      const nextName = String(action.strikerName).trim() || "Batter 1";
      if (action.resetStrikerStats) {
        state.striker = {
          playerId: action.strikerPlayerId ? Number(action.strikerPlayerId) : null,
          name: nextName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
        };
      } else {
        state.striker.name = nextName;
        if (action.strikerPlayerId !== undefined) {
          state.striker.playerId = action.strikerPlayerId
            ? Number(action.strikerPlayerId)
            : null;
        }
      }
    }
    if (action.nonStrikerName !== undefined) {
      const nextName = String(action.nonStrikerName).trim() || "Batter 2";
      if (action.resetNonStrikerStats) {
        state.nonStriker = {
          playerId: action.nonStrikerPlayerId
            ? Number(action.nonStrikerPlayerId)
            : null,
          name: nextName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
        };
      } else {
        state.nonStriker.name = nextName;
        if (action.nonStrikerPlayerId !== undefined) {
          state.nonStriker.playerId = action.nonStrikerPlayerId
            ? Number(action.nonStrikerPlayerId)
            : null;
        }
      }
    }
    if (action.bowlerName !== undefined) {
      const nextName = String(action.bowlerName).trim() || "Bowler";
      if (action.resetBowlerStats) {
        state.bowler = {
          playerId: action.bowlerPlayerId ? Number(action.bowlerPlayerId) : null,
          name: nextName,
          legalBalls: 0,
          runs: 0,
          wickets: 0,
        };
      } else {
        state.bowler.name = nextName;
        if (action.bowlerPlayerId !== undefined) {
          state.bowler.playerId = action.bowlerPlayerId
            ? Number(action.bowlerPlayerId)
            : null;
        }
      }
    }
    summary = `Updated players (${state.striker.name}*, ${state.nonStriker.name}, Bowl: ${state.bowler.name})`;
  } else if (type === "START_SECOND_INNINGS") {
    state.firstInnings = {
      battingSide: state.battingSide,
      runs: state.runs,
      wickets: state.wickets,
      legalBalls: state.legalBalls,
    };
    state.target = state.runs + 1;
    state.innings = 2;
    state.battingSide = state.battingSide === "home" ? "away" : "home";
    state.runs = 0;
    state.wickets = 0;
    state.legalBalls = 0;
    state.extras = { wd: 0, nb: 0, b: 0, lb: 0 };
    state.currentOverBalls = [];
    state.partnershipRuns = 0;
    state.partnershipBalls = 0;
    state.striker = { name: "Batter 1", runs: 0, balls: 0, fours: 0, sixes: 0 };
    state.nonStriker = { name: "Batter 2", runs: 0, balls: 0, fours: 0, sixes: 0 };
    state.bowler = { name: "Bowler", legalBalls: 0, runs: 0, wickets: 0 };
    phase = "SECOND_HALF";
    const chaseShort = state.battingSide === "home" ? ctx.homeShort : ctx.awayShort;
    summary = `2nd Innings started · ${chaseShort} target ${state.target}`;
    banner = {
      type: "CUSTOM",
      id: `crk-inn2-${Date.now()}`,
      badge: "2ND INNINGS · CHASE",
      title: `${chaseShort} TARGET: ${state.target} RUNS`,
      subtitle: `${state.oversPerInnings} Overs · RRR ${(state.target / state.oversPerInnings).toFixed(2)}`,
      accentColor: "#38BDF8",
      triggeredAt: new Date().toISOString(),
      durationMs: 7000,
    };
  } else if (type === "SET_BATTING_SIDE") {
    state.battingSide = action.side === "away" ? "away" : "home";
    summary = `Batting side set to ${state.battingSide === "home" ? ctx.homeShort : ctx.awayShort}`;
  } else if (type === "ADJUST_STATE") {
    if (action.runs !== undefined) state.runs = Math.max(0, Number(action.runs) || 0);
    if (action.wickets !== undefined)
      state.wickets = Math.max(0, Math.min(10, Number(action.wickets) || 0));
    if (action.legalBalls !== undefined)
      state.legalBalls = Math.max(0, Number(action.legalBalls) || 0);
    if (action.oversPerInnings !== undefined)
      state.oversPerInnings = Math.max(1, Math.min(90, Number(action.oversPerInnings) || 20));
    if (action.target !== undefined)
      state.target = action.target === null ? null : Math.max(1, Number(action.target) || 1);
    summary = `Adjusted score → ${state.runs}/${state.wickets} (${formatCricketOvers(state.legalBalls)})`;
  } else if (type === "FINISH_MATCH") {
    phase = "FULL_TIME";
    summary = "Cricket match marked Full Time";
  }

  const { homeScore, awayScore } = deriveScores(state);
  return { state, homeScore, awayScore, phase, summary, banner };
}
