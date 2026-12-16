"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Clock,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
  Trophy,
} from "lucide-react";
import type { HydratedMatch } from "@/lib/types";
import {
  computeLiveBasketballClocks,
  normalizeBasketballState,
} from "@/sports/basketball";

interface BasketballStudioPanelProps {
  match: HydratedMatch;
  busy: boolean;
  serverTimeOffsetMs?: number;
  onSportAction: (action: Record<string, unknown>) => Promise<void>;
  onUndo: () => Promise<void>;
}

export function BasketballStudioPanel({
  match,
  busy,
  serverTimeOffsetMs = 0,
  onSportAction,
  onUndo,
}: BasketballStudioPanelProps) {
  const state = normalizeBasketballState(match.sportState);
  const [nowMs, setNowMs] = useState(() => Date.now() + serverTimeOffsetMs);
  const [selectedHomePlayerId, setSelectedHomePlayerId] = useState<string>("");
  const [selectedAwayPlayerId, setSelectedAwayPlayerId] = useState<string>("");

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now() + serverTimeOffsetMs);
    }, 100);
    return () => clearInterval(id);
  }, [serverTimeOffsetMs]);

  const clocks = computeLiveBasketballClocks(state, nowMs);
  const homeLineup = match.lineups.filter((l) => l.teamId === match.homeTeamId);
  const awayLineup = match.lineups.filter((l) => l.teamId === match.awayTeamId);

  const scoreBasket = async (side: "home" | "away", points: 1 | 2 | 3) => {
    const chosenId = side === "home" ? selectedHomePlayerId : selectedAwayPlayerId;
    const pool = side === "home" ? homeLineup : awayLineup;
    const found = pool.find((l) => String(l.playerId) === chosenId);
    await onSportAction({
      type: "SCORE",
      side,
      points,
      ...(found
        ? {
            playerId: found.playerId,
            playerName: found.player.displayName || found.player.name,
          }
        : {}),
    });
  };

  const addFoul = async (side: "home" | "away") => {
    const chosenId = side === "home" ? selectedHomePlayerId : selectedAwayPlayerId;
    const pool = side === "home" ? homeLineup : awayLineup;
    const found = pool.find((l) => String(l.playerId) === chosenId);
    await onSportAction({
      type: "FOUL",
      side,
      ...(found
        ? {
            playerId: found.playerId,
            playerName: found.player.displayName || found.player.name,
          }
        : {}),
    });
  };

  return (
    <div className="space-y-4">
      {/* Dual Clock Deck (Game Clock + 24s/14s Shot Clock) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="px-3 py-1.5 rounded-xl bg-orange-500/20 border border-orange-400/40 text-orange-300 font-display font-black text-2xl">
              {clocks.quarterLabel}
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Game Clock (Countdown)
              </div>
              <div className="font-mono font-black text-4xl text-white tabular-nums">
                {clocks.gameClockDisplay}
              </div>
            </div>
            <div className="px-4 py-1.5 rounded-xl bg-slate-950 border border-amber-500/40 text-center">
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                Shot Clock
              </div>
              <div
                className={`font-mono font-black text-3xl tabular-nums ${
                  clocks.shotClockTenths <= 50 ? "text-red-400" : "text-amber-300"
                }`}
              >
                {clocks.shotClockDisplay}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {state.gameClockRunning ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSportAction({ type: "CLOCK_PAUSE" })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm"
              >
                <Pause className="w-4 h-4" />
                Stop Clock
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onSportAction({ type: "CLOCK_START" })}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
              >
                <Play className="w-4 h-4" />
                Start Clock
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSportAction({ type: "SHOT_CLOCK_RESET", seconds: 24 })
              }
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono font-black text-sm"
            >
              <Timer className="w-4 h-4" />
              24s
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSportAction({ type: "SHOT_CLOCK_RESET", seconds: 14 })
              }
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-mono font-black text-sm"
            >
              14s
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "TOGGLE_POSSESSION" })}
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Poss: {state.possession === "home" ? match.homeTeam.shortName : match.awayTeam.shortName}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "NEXT_QUARTER" })}
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-bold"
            >
              <FastForward className="w-3.5 h-3.5" />
              Next Quarter
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onUndo}
              className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo
            </button>
          </div>
        </div>
      </div>

      {/* Team Scoring & Foul Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(["home", "away"] as const).map((side) => {
          const team = side === "home" ? match.homeTeam : match.awayTeam;
          const score = side === "home" ? state.scoreHome : state.scoreAway;
          const fouls = side === "home" ? state.foulsHome : state.foulsAway;
          const timeouts =
            side === "home" ? state.timeoutsHome : state.timeoutsAway;
          const isBonus = fouls >= state.bonusThreshold;
          const lineup = side === "home" ? homeLineup : awayLineup;
          const selVal =
            side === "home" ? selectedHomePlayerId : selectedAwayPlayerId;
          const setSelVal =
            side === "home" ? setSelectedHomePlayerId : setSelectedAwayPlayerId;

          return (
            <div
              key={side}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-10 rounded-full shrink-0"
                    style={{ background: team.primaryColor }}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-white text-base truncate flex items-center gap-2">
                      {team.name}
                      {state.possession === side && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 font-black">
                          POSS
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>
                        Fouls: <strong className="text-white">{fouls}</strong>
                      </span>
                      {isBonus && (
                        <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-black text-[10px]">
                          BONUS
                        </span>
                      )}
                      <span>
                        TO: <strong className="text-amber-300">{timeouts}</strong>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="font-display font-black text-5xl text-white tabular-nums">
                  {score}
                </div>
              </div>

              {lineup.length > 0 && (
                <select
                  value={selVal}
                  onChange={(e) => setSelVal(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                >
                  <option value="">Team score (optional: attribute to player)</option>
                  {lineup.map((l) => {
                    const ps = state.playerStats[String(l.playerId)];
                    return (
                      <option key={l.playerId} value={String(l.playerId)}>
                        #{l.jerseyNumber} {l.player.displayName || l.player.name}
                        {ps ? ` (${ps.points} pts, ${ps.fouls} fls)` : ""}
                      </option>
                    );
                  })}
                </select>
              )}

              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    disabled={busy}
                    onClick={() => scoreBasket(side, pts)}
                    className="py-3.5 rounded-xl font-display font-black text-xl text-white transition-transform active:scale-95 disabled:opacity-50"
                    style={{
                      background:
                        pts === 3
                          ? "#F97316"
                          : pts === 2
                            ? team.primaryColor
                            : "#334155",
                    }}
                  >
                    +{pts} {pts === 1 ? "FT" : pts === 3 ? "3PT" : "PTS"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => addFoul(side)}
                  className="py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Team Foul +1
                </button>
                <button
                  type="button"
                  disabled={busy || timeouts <= 0}
                  onClick={() => onSportAction({ type: "TIMEOUT", side })}
                  className="py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Timeout ({timeouts})
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSportAction({ type: "FINISH_MATCH" })}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold"
        >
          <Trophy className="w-3.5 h-3.5" />
          Mark Final / Full Time
        </button>
      </div>
    </div>
  );
}
