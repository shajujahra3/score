import type { ActiveBanner, MatchPhaseType } from "@/lib/types";

export interface BadmintonState {
  bestOfSets: number;
  targetPoints: number;
  maxPointsCap: number;
  setsHome: number;
  setsAway: number;
  pointsHome: number;
  pointsAway: number;
  server: "home" | "away";
  setHistory: Array<{ home: number; away: number }>;
  winner: "home" | "away" | null;
}

export function createDefaultBadmintonState(
  config?: Record<string, unknown>
): BadmintonState {
  const targetPoints = Math.max(
    11,
    Math.min(30, Number(config?.targetPoints ?? 21) || 21)
  );
  return {
    bestOfSets: Math.max(1, Math.min(5, Number(config?.bestOfSets ?? 3) || 3)),
    targetPoints,
    maxPointsCap: targetPoints === 21 ? 30 : targetPoints + 9,
    setsHome: 0,
    setsAway: 0,
    pointsHome: 0,
    pointsAway: 0,
    server: "home",
    setHistory: [],
    winner: null,
  };
}

export function normalizeBadmintonState(raw: unknown): BadmintonState {
  const base = createDefaultBadmintonState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<BadmintonState>;
  return {
    ...base,
    ...obj,
    setHistory: Array.isArray(obj.setHistory) ? obj.setHistory : [],
  };
}

export function getBadmintonAlertBadge(state: BadmintonState): string | null {
  if (state.winner) return "MATCH COMPLETE";
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  const target = state.targetPoints;
  const cap = state.maxPointsCap;

  const homeAtGamePoint =
    (state.pointsHome >= target - 1 && state.pointsHome > state.pointsAway) ||
    state.pointsHome === cap - 1;
  const awayAtGamePoint =
    (state.pointsAway >= target - 1 && state.pointsAway > state.pointsHome) ||
    state.pointsAway === cap - 1;

  if (homeAtGamePoint) {
    return state.setsHome + 1 >= setsToWin ? "MATCH POINT" : "GAME POINT";
  }
  if (awayAtGamePoint) {
    return state.setsAway + 1 >= setsToWin ? "MATCH POINT" : "GAME POINT";
  }
  if (
    (state.pointsHome === 11 && state.pointsAway < 11) ||
    (state.pointsAway === 11 && state.pointsHome < 11)
  ) {
    return "INTERVAL";
  }
  return null;
}

export function applyBadmintonAction(
  rawState: unknown,
  action: Record<string, unknown>,
  ctx: { homeShort: string; awayShort: string; homeColor: string; awayColor: string }
): {
  state: BadmintonState;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
} {
  const state: BadmintonState = JSON.parse(
    JSON.stringify(normalizeBadmintonState(rawState))
  );
  const type = String(action.type || "");
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  let summary = "Badminton update";
  let banner: ActiveBanner | null = null;
  let phase: MatchPhaseType = state.winner ? "FULL_TIME" : "FIRST_HALF";

  if (type === "POINT") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const sideShort = side === "home" ? ctx.homeShort : ctx.awayShort;
    const sideColor = side === "home" ? ctx.homeColor : ctx.awayColor;

    if (side === "home") state.pointsHome += 1;
    else state.pointsAway += 1;
    state.server = side;

    const pH = state.pointsHome;
    const pA = state.pointsAway;
    const leader = Math.max(pH, pA);
    const diff = Math.abs(pH - pA);

    if (
      (leader >= state.targetPoints && diff >= 2) ||
      leader >= state.maxPointsCap
    ) {
      const gameWinner: "home" | "away" = pH > pA ? "home" : "away";
      state.setHistory.push({ home: pH, away: pA });
      if (gameWinner === "home") state.setsHome += 1;
      else state.setsAway += 1;
      state.pointsHome = 0;
      state.pointsAway = 0;

      if (state.setsHome >= setsToWin || state.setsAway >= setsToWin) {
        state.winner = gameWinner;
        phase = "FULL_TIME";
        banner = {
          type: "CUSTOM",
          id: `bdm-win-${Date.now()}`,
          badge: "MATCH COMPLETE",
          title: `${sideShort} WINS THE MATCH`,
          subtitle: `Games ${state.setsHome} - ${state.setsAway} (Final ${pH}-${pA})`,
          accentColor: "#10B981",
          triggeredAt: new Date().toISOString(),
          durationMs: 9000,
        };
      } else {
        banner = {
          type: "CUSTOM",
          id: `bdm-game-${Date.now()}`,
          badge: `GAME ${state.setHistory.length} WON`,
          title: `${sideShort} WINS GAME ${state.setHistory.length} (${pH}-${pA})`,
          subtitle: `Games ${state.setsHome} - ${state.setsAway}`,
          accentColor: sideColor,
          triggeredAt: new Date().toISOString(),
          durationMs: 6000,
        };
      }
      summary = `${sideShort} wins game ${pH}-${pA}`;
    } else {
      summary = `Point ${sideShort} (${pH}-${pA})`;
    }
  } else if (type === "TOGGLE_SERVER") {
    state.server = state.server === "home" ? "away" : "home";
    summary = `Server switched to ${state.server === "home" ? ctx.homeShort : ctx.awayShort}`;
  } else if (type === "ADJUST_STATE") {
    if (action.setsHome !== undefined) state.setsHome = Math.max(0, Number(action.setsHome) || 0);
    if (action.setsAway !== undefined) state.setsAway = Math.max(0, Number(action.setsAway) || 0);
    if (action.pointsHome !== undefined) state.pointsHome = Math.max(0, Number(action.pointsHome) || 0);
    if (action.pointsAway !== undefined) state.pointsAway = Math.max(0, Number(action.pointsAway) || 0);
    summary = `Adjusted Badminton score`;
  } else if (type === "RESET_MATCH") {
    const fresh = createDefaultBadmintonState({
      bestOfSets: state.bestOfSets,
      targetPoints: state.targetPoints,
    });
    return {
      state: fresh,
      homeScore: 0,
      awayScore: 0,
      phase: "FIRST_HALF",
      summary: "Reset Badminton match",
      banner: null,
    };
  }

  return {
    state,
    homeScore: state.setsHome,
    awayScore: state.setsAway,
    phase,
    summary,
    banner,
  };
}
