import type { ActiveBanner, MatchPhaseType } from "@/lib/types";

export interface VolleyballState {
  bestOfSets: number;
  setTargetPoints: number;
  decidingSetTargetPoints: number;
  setsHome: number;
  setsAway: number;
  pointsHome: number;
  pointsAway: number;
  server: "home" | "away";
  timeoutsHome: number;
  timeoutsAway: number;
  setHistory: Array<{ home: number; away: number }>;
  winner: "home" | "away" | null;
}

export function createDefaultVolleyballState(
  config?: Record<string, unknown>
): VolleyballState {
  return {
    bestOfSets: Number(config?.bestOfSets ?? 5) === 3 ? 3 : 5,
    setTargetPoints: Math.max(15, Number(config?.setTargetPoints ?? 25) || 25),
    decidingSetTargetPoints: Math.max(
      10,
      Number(config?.decidingSetTargetPoints ?? 15) || 15
    ),
    setsHome: 0,
    setsAway: 0,
    pointsHome: 0,
    pointsAway: 0,
    server: "home",
    timeoutsHome: 2,
    timeoutsAway: 2,
    setHistory: [],
    winner: null,
  };
}

export function normalizeVolleyballState(raw: unknown): VolleyballState {
  const base = createDefaultVolleyballState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<VolleyballState>;
  return {
    ...base,
    ...obj,
    setHistory: Array.isArray(obj.setHistory) ? obj.setHistory : [],
  };
}

export function getVolleyballCurrentTarget(state: VolleyballState): number {
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  const isDeciding =
    state.setsHome === setsToWin - 1 && state.setsAway === setsToWin - 1;
  return isDeciding ? state.decidingSetTargetPoints : state.setTargetPoints;
}

export function getVolleyballAlertBadge(state: VolleyballState): string | null {
  if (state.winner) return "MATCH COMPLETE";
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  const target = getVolleyballCurrentTarget(state);

  if (state.pointsHome >= target - 1 && state.pointsHome > state.pointsAway) {
    return state.setsHome + 1 >= setsToWin ? "MATCH POINT" : "SET POINT";
  }
  if (state.pointsAway >= target - 1 && state.pointsAway > state.pointsHome) {
    return state.setsAway + 1 >= setsToWin ? "MATCH POINT" : "SET POINT";
  }
  return null;
}

export function applyVolleyballAction(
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
  state: VolleyballState;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
} {
  const state: VolleyballState = JSON.parse(
    JSON.stringify(normalizeVolleyballState(rawState))
  );
  const type = String(action.type || "");
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  let summary = "Volleyball update";
  let banner: ActiveBanner | null = null;
  let phase: MatchPhaseType = state.winner ? "FULL_TIME" : "FIRST_HALF";

  if (type === "POINT") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const sideShort = side === "home" ? ctx.homeShort : ctx.awayShort;
    const sideColor = side === "home" ? ctx.homeColor : ctx.awayColor;

    if (side === "home") state.pointsHome += 1;
    else state.pointsAway += 1;
    state.server = side;

    const target = getVolleyballCurrentTarget(state);
    const pH = state.pointsHome;
    const pA = state.pointsAway;
    const leader = Math.max(pH, pA);
    const diff = Math.abs(pH - pA);

    if (leader >= target && diff >= 2) {
      const setWinner: "home" | "away" = pH > pA ? "home" : "away";
      state.setHistory.push({ home: pH, away: pA });
      if (setWinner === "home") state.setsHome += 1;
      else state.setsAway += 1;
      state.pointsHome = 0;
      state.pointsAway = 0;
      state.timeoutsHome = 2;
      state.timeoutsAway = 2;

      if (state.setsHome >= setsToWin || state.setsAway >= setsToWin) {
        state.winner = setWinner;
        phase = "FULL_TIME";
        banner = {
          type: "CUSTOM",
          id: `vb-win-${Date.now()}`,
          badge: "MATCH COMPLETE",
          title: `${sideShort} WINS THE MATCH`,
          subtitle: `Sets ${state.setsHome} - ${state.setsAway} (${pH}-${pA})`,
          accentColor: "#10B981",
          triggeredAt: new Date().toISOString(),
          durationMs: 9000,
        };
      } else {
        banner = {
          type: "CUSTOM",
          id: `vb-set-${Date.now()}`,
          badge: `SET ${state.setHistory.length} COMPLETE`,
          title: `${sideShort} TAKES SET ${state.setHistory.length} (${pH}-${pA})`,
          subtitle: `Sets ${state.setsHome} - ${state.setsAway}`,
          accentColor: sideColor,
          triggeredAt: new Date().toISOString(),
          durationMs: 6500,
        };
      }
      summary = `${sideShort} wins set ${pH}-${pA}`;
    } else {
      summary = `Point ${sideShort} (${pH}-${pA})`;
    }
  } else if (type === "TIMEOUT") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const teamName = side === "home" ? ctx.homeName : ctx.awayName;
    const color = side === "home" ? ctx.homeColor : ctx.awayColor;
    if (side === "home" && state.timeoutsHome > 0) state.timeoutsHome -= 1;
    if (side === "away" && state.timeoutsAway > 0) state.timeoutsAway -= 1;
    const rem = side === "home" ? state.timeoutsHome : state.timeoutsAway;
    banner = {
      type: "CUSTOM",
      id: `vb-to-${Date.now()}`,
      badge: "TIMEOUT",
      title: teamName,
      subtitle: `Set ${state.setHistory.length + 1} · ${rem} timeout${rem === 1 ? "" : "s"} remaining`,
      accentColor: color,
      triggeredAt: new Date().toISOString(),
      durationMs: 7000,
    };
    summary = `Timeout called by ${teamName}`;
  } else if (type === "TOGGLE_SERVER") {
    state.server = state.server === "home" ? "away" : "home";
    summary = `Server switched to ${state.server === "home" ? ctx.homeShort : ctx.awayShort}`;
  } else if (type === "ADJUST_STATE") {
    if (action.setsHome !== undefined) state.setsHome = Math.max(0, Number(action.setsHome) || 0);
    if (action.setsAway !== undefined) state.setsAway = Math.max(0, Number(action.setsAway) || 0);
    if (action.pointsHome !== undefined) state.pointsHome = Math.max(0, Number(action.pointsHome) || 0);
    if (action.pointsAway !== undefined) state.pointsAway = Math.max(0, Number(action.pointsAway) || 0);
    summary = `Adjusted Volleyball score`;
  } else if (type === "RESET_MATCH") {
    const fresh = createDefaultVolleyballState({ bestOfSets: state.bestOfSets });
    return {
      state: fresh,
      homeScore: 0,
      awayScore: 0,
      phase: "FIRST_HALF",
      summary: "Reset Volleyball match",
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
