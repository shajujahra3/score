import type { ActiveBanner, MatchPhaseType } from "@/lib/types";

export interface BasketballState {
  quarter: number; // 1..4 = Q1..Q4, 5+ = OT1..
  quarterMinutes: number;
  overtimeMinutes: number;
  gameClockTenths: number; // countdown in tenths of second
  gameClockRunning: boolean;
  gameClockStartedAt: string | null;
  shotClockTenths: number; // 240 = 24.0s
  shotClockRunning: boolean;
  shotClockStartedAt: string | null;
  scoreHome: number;
  scoreAway: number;
  foulsHome: number;
  foulsAway: number;
  bonusThreshold: number;
  timeoutsHome: number;
  timeoutsAway: number;
  possession: "home" | "away";
  quarterScores: Array<{ quarter: number; home: number; away: number }>;
  playerStats: Record<string, { points: number; fouls: number }>;
}

export function createDefaultBasketballState(
  config?: Record<string, unknown>
): BasketballState {
  const quarterMinutes = Math.max(
    1,
    Math.min(20, Number(config?.quarterMinutes ?? 10) || 10)
  );
  return {
    quarter: 1,
    quarterMinutes,
    overtimeMinutes: 5,
    gameClockTenths: quarterMinutes * 60 * 10,
    gameClockRunning: false,
    gameClockStartedAt: null,
    shotClockTenths: 240,
    shotClockRunning: false,
    shotClockStartedAt: null,
    scoreHome: 0,
    scoreAway: 0,
    foulsHome: 0,
    foulsAway: 0,
    bonusThreshold: 5,
    timeoutsHome: 5,
    timeoutsAway: 5,
    possession: "home",
    quarterScores: [],
    playerStats: {},
  };
}

export function normalizeBasketballState(raw: unknown): BasketballState {
  const base = createDefaultBasketballState();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<BasketballState>;
  return {
    ...base,
    ...obj,
    quarterScores: Array.isArray(obj.quarterScores) ? obj.quarterScores : [],
    playerStats:
      obj.playerStats && typeof obj.playerStats === "object"
        ? obj.playerStats
        : {},
  };
}

export function computeLiveBasketballClocks(
  state: BasketballState,
  nowMs: number = Date.now()
): {
  gameClockTenths: number;
  shotClockTenths: number;
  gameClockDisplay: string;
  shotClockDisplay: string;
  quarterLabel: string;
} {
  let gTenths = state.gameClockTenths;
  if (state.gameClockRunning && state.gameClockStartedAt) {
    const elapsedTenths = Math.max(
      0,
      Math.floor((nowMs - new Date(state.gameClockStartedAt).getTime()) / 100)
    );
    gTenths = Math.max(0, state.gameClockTenths - elapsedTenths);
  }

  let sTenths = state.shotClockTenths;
  if (state.shotClockRunning && state.shotClockStartedAt) {
    const elapsedTenths = Math.max(
      0,
      Math.floor((nowMs - new Date(state.shotClockStartedAt).getTime()) / 100)
    );
    sTenths = Math.max(0, state.shotClockTenths - elapsedTenths);
  }

  const totalSec = Math.floor(gTenths / 10);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = gTenths % 10;

  const gameClockDisplay =
    gTenths < 600
      ? `${String(secs).padStart(2, "0")}.${tenths}`
      : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const shotClockDisplay =
    sTenths < 50
      ? `${Math.floor(sTenths / 10)}.${sTenths % 10}`
      : String(Math.ceil(sTenths / 10));

  const quarterLabel =
    state.quarter <= 4 ? `Q${state.quarter}` : `OT${state.quarter - 4}`;

  return {
    gameClockTenths: gTenths,
    shotClockTenths: sTenths,
    gameClockDisplay,
    shotClockDisplay,
    quarterLabel,
  };
}

export function applyBasketballAction(
  rawState: unknown,
  action: Record<string, unknown>,
  ctx: {
    homeName: string;
    awayName: string;
    homeShort: string;
    awayShort: string;
    homeColor: string;
    awayColor: string;
  },
  nowMs: number = Date.now()
): {
  state: BasketballState;
  homeScore: number;
  awayScore: number;
  phase: MatchPhaseType;
  summary: string;
  banner: ActiveBanner | null;
} {
  const state: BasketballState = JSON.parse(
    JSON.stringify(normalizeBasketballState(rawState))
  );
  const type = String(action.type || "");
  const live = computeLiveBasketballClocks(state, nowMs);
  let summary = "Basketball update";
  let banner: ActiveBanner | null = null;
  let phase: MatchPhaseType =
    state.quarter <= 2 ? "FIRST_HALF" : state.quarter <= 4 ? "SECOND_HALF" : "EXTRA_TIME_1";

  const commitClocks = () => {
    state.gameClockTenths = live.gameClockTenths;
    state.shotClockTenths = live.shotClockTenths;
    const iso = new Date(nowMs).toISOString();
    if (state.gameClockRunning) state.gameClockStartedAt = iso;
    if (state.shotClockRunning) state.shotClockStartedAt = iso;
  };

  if (type === "SCORE") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const pts = Number(action.points ?? 2);
    const delta = pts === 1 || pts === 2 || pts === 3 || pts === -1 ? pts : 2;
    const sideShort = side === "home" ? ctx.homeShort : ctx.awayShort;
    const sideColor = side === "home" ? ctx.homeColor : ctx.awayColor;

    if (side === "home") state.scoreHome = Math.max(0, state.scoreHome + delta);
    else state.scoreAway = Math.max(0, state.scoreAway + delta);

    const playerId = action.playerId ? String(action.playerId) : null;
    const playerName = action.playerName ? String(action.playerName) : null;
    if (playerId) {
      const cur = state.playerStats[playerId] ?? { points: 0, fouls: 0 };
      state.playerStats[playerId] = {
        ...cur,
        points: Math.max(0, cur.points + delta),
      };
    }

    if (delta === 3) {
      banner = {
        type: "CUSTOM",
        id: `bball-3pt-${Date.now()}`,
        badge: "3-POINTER!",
        title: playerName ? `${playerName} · +3 PTS` : `${sideShort} · 3-POINTER!`,
        subtitle: `${ctx.homeShort} ${state.scoreHome} - ${state.scoreAway} ${ctx.awayShort} · ${live.quarterLabel}`,
        accentColor: sideColor,
        triggeredAt: new Date(nowMs).toISOString(),
        durationMs: 4500,
      };
    }
    summary = `${sideShort} ${delta > 0 ? `+${delta}` : delta}${playerName ? ` (${playerName})` : ""} · ${state.scoreHome}-${state.scoreAway}`;
  } else if (type === "FOUL") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const sideShort = side === "home" ? ctx.homeShort : ctx.awayShort;
    if (side === "home") state.foulsHome += 1;
    else state.foulsAway += 1;

    const playerId = action.playerId ? String(action.playerId) : null;
    const playerName = action.playerName ? String(action.playerName) : null;
    if (playerId) {
      const cur = state.playerStats[playerId] ?? { points: 0, fouls: 0 };
      state.playerStats[playerId] = { ...cur, fouls: cur.fouls + 1 };
    }
    summary = `Foul ${sideShort}${playerName ? ` (${playerName})` : ""}`;
  } else if (type === "TIMEOUT") {
    const side: "home" | "away" = action.side === "away" ? "away" : "home";
    const teamName = side === "home" ? ctx.homeName : ctx.awayName;
    const color = side === "home" ? ctx.homeColor : ctx.awayColor;
    commitClocks();
    state.gameClockRunning = false;
    state.gameClockStartedAt = null;
    state.shotClockRunning = false;
    state.shotClockStartedAt = null;
    if (side === "home" && state.timeoutsHome > 0) state.timeoutsHome -= 1;
    if (side === "away" && state.timeoutsAway > 0) state.timeoutsAway -= 1;
    const rem = side === "home" ? state.timeoutsHome : state.timeoutsAway;
    banner = {
      type: "CUSTOM",
      id: `bball-to-${Date.now()}`,
      badge: "TIMEOUT",
      title: teamName,
      subtitle: `${live.quarterLabel} · ${live.gameClockDisplay} · ${rem} TO left`,
      accentColor: color,
      triggeredAt: new Date(nowMs).toISOString(),
      durationMs: 7000,
    };
    summary = `Timeout ${teamName}`;
  } else if (type === "CLOCK_START") {
    commitClocks();
    const iso = new Date(nowMs).toISOString();
    state.gameClockRunning = true;
    state.gameClockStartedAt = iso;
    state.shotClockRunning = true;
    state.shotClockStartedAt = iso;
    summary = `Game & Shot clocks started (${live.gameClockDisplay})`;
  } else if (type === "CLOCK_PAUSE") {
    commitClocks();
    state.gameClockRunning = false;
    state.gameClockStartedAt = null;
    state.shotClockRunning = false;
    state.shotClockStartedAt = null;
    summary = `Clocks paused (${live.gameClockDisplay})`;
  } else if (type === "SHOT_CLOCK_RESET") {
    commitClocks();
    const sec = Number(action.seconds ?? 24) === 14 ? 14 : 24;
    state.shotClockTenths = sec * 10;
    state.shotClockStartedAt = state.shotClockRunning
      ? new Date(nowMs).toISOString()
      : null;
    summary = `Shot clock reset to ${sec}s`;
  } else if (type === "SHOT_CLOCK_TOGGLE") {
    commitClocks();
    if (state.shotClockRunning) {
      state.shotClockRunning = false;
      state.shotClockStartedAt = null;
    } else {
      state.shotClockRunning = true;
      state.shotClockStartedAt = new Date(nowMs).toISOString();
    }
    summary = `Shot clock ${state.shotClockRunning ? "started" : "paused"}`;
  } else if (type === "CLOCK_SET") {
    commitClocks();
    const tenths = Math.max(0, Number(action.tenths ?? 0) || 0);
    state.gameClockTenths = tenths;
    state.gameClockStartedAt = state.gameClockRunning
      ? new Date(nowMs).toISOString()
      : null;
    summary = `Game clock set`;
  } else if (type === "NEXT_QUARTER") {
    commitClocks();
    state.quarterScores.push({
      quarter: state.quarter,
      home: state.scoreHome,
      away: state.scoreAway,
    });
    state.quarter += 1;
    state.foulsHome = 0;
    state.foulsAway = 0;
    const mins = state.quarter <= 4 ? state.quarterMinutes : state.overtimeMinutes;
    state.gameClockTenths = mins * 60 * 10;
    state.gameClockRunning = false;
    state.gameClockStartedAt = null;
    state.shotClockTenths = 240;
    state.shotClockRunning = false;
    state.shotClockStartedAt = null;
    const nextLbl = state.quarter <= 4 ? `Q${state.quarter}` : `OT${state.quarter - 4}`;
    banner = {
      type: "CUSTOM",
      id: `bball-q-${Date.now()}`,
      badge: `START OF ${nextLbl}`,
      title: `${ctx.homeShort} ${state.scoreHome} - ${state.scoreAway} ${ctx.awayShort}`,
      subtitle: `${mins}:00 Quarter · 24s Shot Clock`,
      accentColor: "#F97316",
      triggeredAt: new Date(nowMs).toISOString(),
      durationMs: 6000,
    };
    summary = `Advanced to ${nextLbl}`;
  } else if (type === "TOGGLE_POSSESSION") {
    state.possession = state.possession === "home" ? "away" : "home";
    summary = `Possession → ${state.possession === "home" ? ctx.homeShort : ctx.awayShort}`;
  } else if (type === "FINISH_MATCH") {
    commitClocks();
    state.gameClockRunning = false;
    state.shotClockRunning = false;
    phase = "FULL_TIME";
    summary = `Basketball Final: ${state.scoreHome}-${state.scoreAway}`;
  } else if (type === "ADJUST_STATE") {
    commitClocks();
    if (action.scoreHome !== undefined) state.scoreHome = Math.max(0, Number(action.scoreHome) || 0);
    if (action.scoreAway !== undefined) state.scoreAway = Math.max(0, Number(action.scoreAway) || 0);
    if (action.foulsHome !== undefined) state.foulsHome = Math.max(0, Number(action.foulsHome) || 0);
    if (action.foulsAway !== undefined) state.foulsAway = Math.max(0, Number(action.foulsAway) || 0);
    if (action.quarter !== undefined) state.quarter = Math.max(1, Number(action.quarter) || 1);
    summary = `Adjusted Basketball state`;
  }

  return {
    state,
    homeScore: state.scoreHome,
    awayScore: state.scoreAway,
    phase,
    summary,
    banner,
  };
}
