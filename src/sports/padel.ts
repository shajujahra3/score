import type { ActiveBanner, MatchPhaseType } from "@/lib/types";

export interface PadelSetScore {
  home: number;
  away: number;
  tbHome?: number;
  tbAway?: number;
}

export interface PadelState {
  bestOfSets: number;
  goldenPoint: boolean;
  superTiebreak: boolean;
  setsHome: number;
  setsAway: number;
  gamesHome: number;
  gamesAway: number;
  pointsHome: number;
  pointsAway: number;
  inTiebreak: boolean;
  tiebreakTarget: number;
  server: "home" | "away";
  setHistory: PadelSetScore[];
  homePairLabel: string;
  awayPairLabel: string;
  winner: "home" | "away" | null;
}

export function createDefaultPadelState(
  config?: Record<string, unknown>
): PadelState {
  return {
    bestOfSets: Math.max(1, Math.min(5, Number(config?.bestOfSets ?? 3) || 3)),
    goldenPoint: config?.goldenPoint !== false,
    superTiebreak: Boolean(config?.superTiebreak ?? false),
    setsHome: 0,
    setsAway: 0,
    gamesHome: 0,
    gamesAway: 0,
    pointsHome: 0,
    pointsAway: 0,
    inTiebreak: false,
    tiebreakTarget: 7,
    server: "home",
    setHistory: [],
    homePairLabel: "",
    awayPairLabel: "",
    winner: null,
  };
}

export function normalizePadelState(raw: unknown): PadelState {
  const base = createDefaultPadelState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<PadelState>;
  return {
    ...base,
    ...obj,
    setHistory: Array.isArray(obj.setHistory) ? obj.setHistory : [],
  };
}

const PADEL_POINTS = ["0", "15", "30", "40"] as const;

export function formatPadelPoint(
  pts: number,
  oppPts: number,
  inTiebreak: boolean,
  goldenPoint: boolean
): string {
  if (inTiebreak) return String(Math.max(0, pts));
  if (pts <= 3 && oppPts <= 3) {
    return PADEL_POINTS[Math.max(0, Math.min(3, pts))];
  }
  if (goldenPoint) return "40";
  if (pts === oppPts) return "40";
  return pts > oppPts ? "AD" : "40";
}

export function getPadelAlertBadge(state: PadelState): string | null {
  if (state.winner) return "GAME SET MATCH";
  if (state.inTiebreak) return "TIEBREAK";
  if (state.goldenPoint && state.pointsHome === 3 && state.pointsAway === 3) {
    return "GOLDEN POINT";
  }
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  const homeCanWinGame =
    (state.pointsHome >= 3 &&
      (state.goldenPoint ? state.pointsHome >= state.pointsAway : state.pointsHome > state.pointsAway));
  const awayCanWinGame =
    (state.pointsAway >= 3 &&
      (state.goldenPoint ? state.pointsAway >= state.pointsHome : state.pointsAway > state.pointsHome));

  if (homeCanWinGame && state.gamesHome >= 5 && state.gamesHome >= state.gamesAway) {
    return state.setsHome + 1 >= setsToWin ? "MATCH POINT" : "SET POINT";
  }
  if (awayCanWinGame && state.gamesAway >= 5 && state.gamesAway >= state.gamesHome) {
    return state.setsAway + 1 >= setsToWin ? "MATCH POINT" : "SET POINT";
  }
  if (
    (homeCanWinGame && state.server === "away") ||
    (awayCanWinGame && state.server === "home")
  ) {
    return "BREAK POINT";
  }
  return null;
}

export function applyPadelAction(
  rawState: unknown,
  action: Record<string, unknown>,
  ctx: { homeShort: string; awayShort: string; homeColor: string; awayColor: string }
): {
  state: PadelState;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
} {
  const state: PadelState = JSON.parse(JSON.stringify(normalizePadelState(rawState)));
  const type = String(action.type || "");
  const setsToWin = Math.ceil(state.bestOfSets / 2);
  let summary = "Padel update";
  let banner: ActiveBanner | null = null;
  let phase: MatchPhaseType = state.winner ? "FULL_TIME" : "FIRST_HALF";

  if (type === "POINT") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const sideShort = side === "home" ? ctx.homeShort : ctx.awayShort;
    const sideColor = side === "home" ? ctx.homeColor : ctx.awayColor;

    if (state.inTiebreak) {
      if (side === "home") state.pointsHome += 1;
      else state.pointsAway += 1;

      const totalTb = state.pointsHome + state.pointsAway;
      if (totalTb % 2 === 1) {
        state.server = state.server === "home" ? "away" : "home";
      }

      const leaderPts = Math.max(state.pointsHome, state.pointsAway);
      const trailerPts = Math.min(state.pointsHome, state.pointsAway);

      if (leaderPts >= state.tiebreakTarget && leaderPts - trailerPts >= 2) {
        const setWinner: "home" | "away" =
          state.pointsHome > state.pointsAway ? "home" : "away";
        state.setHistory.push({
          home: state.gamesHome + (setWinner === "home" ? 1 : 0),
          away: state.gamesAway + (setWinner === "away" ? 1 : 0),
          tbHome: state.pointsHome,
          tbAway: state.pointsAway,
        });
        if (setWinner === "home") state.setsHome += 1;
        else state.setsAway += 1;
        state.gamesHome = 0;
        state.gamesAway = 0;
        state.pointsHome = 0;
        state.pointsAway = 0;
        state.inTiebreak = false;
        state.tiebreakTarget = 7;

        if (state.setsHome >= setsToWin || state.setsAway >= setsToWin) {
          state.winner = setWinner;
          phase = "FULL_TIME";
          banner = {
            type: "CUSTOM",
            id: `pdl-win-${Date.now()}`,
            badge: "GAME · SET · MATCH",
            title: `${sideShort} WINS THE MATCH`,
            subtitle: `Sets ${state.setsHome} - ${state.setsAway}`,
            accentColor: "#10B981",
            triggeredAt: new Date().toISOString(),
            durationMs: 9000,
          };
        } else {
          banner = {
            type: "CUSTOM",
            id: `pdl-set-${Date.now()}`,
            badge: "TIEBREAK SET WON",
            title: `${sideShort} TAKES THE SET`,
            subtitle: `Sets ${state.setsHome} - ${state.setsAway}`,
            accentColor: sideColor,
            triggeredAt: new Date().toISOString(),
            durationMs: 6000,
          };
        }
        summary = `${sideShort} wins tiebreak set (${state.setsHome}-${state.setsAway})`;
      } else {
        summary = `Tiebreak point ${sideShort} (${state.pointsHome}-${state.pointsAway})`;
      }
    } else {
      // Standard Padel game scoring
      if (side === "home") state.pointsHome += 1;
      else state.pointsAway += 1;

      const pH = state.pointsHome;
      const pA = state.pointsAway;
      let gameWinner: "home" | "away" | null = null;

      if (state.goldenPoint) {
        if (pH >= 4 && pH > pA) gameWinner = "home";
        else if (pA >= 4 && pA > pH) gameWinner = "away";
      } else {
        if (pH >= 4 && pH - pA >= 2) gameWinner = "home";
        else if (pA >= 4 && pA - pH >= 2) gameWinner = "away";
        else if (pH >= 4 && pA >= 4 && pH === pA) {
          // Normalize deuce back to 3-3
          state.pointsHome = 3;
          state.pointsAway = 3;
        }
      }

      if (gameWinner) {
        if (gameWinner === "home") state.gamesHome += 1;
        else state.gamesAway += 1;
        state.pointsHome = 0;
        state.pointsAway = 0;
        state.server = state.server === "home" ? "away" : "home";

        // Check set win or 6-6 tiebreak
        const gH = state.gamesHome;
        const gA = state.gamesAway;
        if (gH === 6 && gA === 6) {
          state.inTiebreak = true;
          state.tiebreakTarget = 7;
          summary = `Game ${sideShort} — Tiebreak (6-6)`;
        } else if ((gH >= 6 || gA >= 6) && Math.abs(gH - gA) >= 2) {
          const setWinner: "home" | "away" = gH > gA ? "home" : "away";
          state.setHistory.push({ home: gH, away: gA });
          if (setWinner === "home") state.setsHome += 1;
          else state.setsAway += 1;
          state.gamesHome = 0;
          state.gamesAway = 0;

          if (state.setsHome >= setsToWin || state.setsAway >= setsToWin) {
            state.winner = setWinner;
            phase = "FULL_TIME";
            banner = {
              type: "CUSTOM",
              id: `pdl-win-${Date.now()}`,
              badge: "GAME · SET · MATCH",
              title: `${sideShort} WINS THE MATCH`,
              subtitle: `Sets ${state.setsHome} - ${state.setsAway}`,
              accentColor: "#10B981",
              triggeredAt: new Date().toISOString(),
              durationMs: 9000,
            };
          } else {
            // Check super tiebreak for deciding set if enabled
            if (
              state.superTiebreak &&
              state.setsHome === setsToWin - 1 &&
              state.setsAway === setsToWin - 1
            ) {
              state.inTiebreak = true;
              state.tiebreakTarget = 10;
            }
            banner = {
              type: "CUSTOM",
              id: `pdl-set-${Date.now()}`,
              badge: "SET COMPLETE",
              title: `${sideShort} WINS SET ${state.setHistory.length} (${gH}-${gA})`,
              subtitle: `Sets ${state.setsHome} - ${state.setsAway}`,
              accentColor: sideColor,
              triggeredAt: new Date().toISOString(),
              durationMs: 6000,
            };
          }
          summary = `${sideShort} wins set ${gH}-${gA} (Sets ${state.setsHome}-${state.setsAway})`;
        } else {
          summary = `Game ${sideShort} (${gH}-${gA})`;
        }
      } else {
        const lblH = formatPadelPoint(state.pointsHome, state.pointsAway, false, state.goldenPoint);
        const lblA = formatPadelPoint(state.pointsAway, state.pointsHome, false, state.goldenPoint);
        summary = `Point ${sideShort} (${lblH}-${lblA})`;
      }
    }
  } else if (type === "TOGGLE_SERVER") {
    state.server = state.server === "home" ? "away" : "home";
    summary = `Server switched to ${state.server === "home" ? ctx.homeShort : ctx.awayShort}`;
  } else if (type === "TOGGLE_GOLDEN_POINT") {
    state.goldenPoint = !state.goldenPoint;
    summary = `Golden Point ${state.goldenPoint ? "ENABLED" : "DISABLED (Advantage)"}`;
  } else if (type === "TOGGLE_TIEBREAK") {
    state.inTiebreak = !state.inTiebreak;
    state.pointsHome = 0;
    state.pointsAway = 0;
    summary = `Tiebreak mode ${state.inTiebreak ? "ON" : "OFF"}`;
  } else if (type === "ADJUST_STATE") {
    if (action.setsHome !== undefined) state.setsHome = Math.max(0, Number(action.setsHome) || 0);
    if (action.setsAway !== undefined) state.setsAway = Math.max(0, Number(action.setsAway) || 0);
    if (action.gamesHome !== undefined) state.gamesHome = Math.max(0, Number(action.gamesHome) || 0);
    if (action.gamesAway !== undefined) state.gamesAway = Math.max(0, Number(action.gamesAway) || 0);
    if (action.pointsHome !== undefined) state.pointsHome = Math.max(0, Number(action.pointsHome) || 0);
    if (action.pointsAway !== undefined) state.pointsAway = Math.max(0, Number(action.pointsAway) || 0);
    if (action.homePairLabel !== undefined) state.homePairLabel = String(action.homePairLabel);
    if (action.awayPairLabel !== undefined) state.awayPairLabel = String(action.awayPairLabel);
    summary = `Adjusted Padel score`;
  } else if (type === "RESET_MATCH") {
    const fresh = createDefaultPadelState({
      bestOfSets: state.bestOfSets,
      goldenPoint: state.goldenPoint,
      superTiebreak: state.superTiebreak,
    });
    fresh.homePairLabel = state.homePairLabel;
    fresh.awayPairLabel = state.awayPairLabel;
    return {
      state: fresh,
      homeScore: 0,
      awayScore: 0,
      phase: "FIRST_HALF",
      summary: "Reset Padel match",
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
