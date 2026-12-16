"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  Flag,
  RotateCcw,
  Save,
  Sliders,
  Trophy,
  Zap,
} from "lucide-react";
import type { HydratedMatch } from "@/lib/types";
import {
  computeCricketCRR,
  computeCricketRRR,
  formatCricketOvers,
  getCricketTargetSummary,
  normalizeCricketState,
} from "@/sports/cricket";

interface CricketStudioPanelProps {
  match: HydratedMatch;
  busy: boolean;
  onSportAction: (action: Record<string, unknown>) => Promise<void>;
  onUndo: () => Promise<void>;
}

const DISMISSALS = ["CAUGHT", "BOWLED", "LBW", "RUN OUT", "STUMPED", "HIT WKT"];

export function CricketStudioPanel({
  match,
  busy,
  onSportAction,
  onUndo,
}: CricketStudioPanelProps) {
  const state = normalizeCricketState(match.sportState);
  const battingTeam =
    state.battingSide === "home" ? match.homeTeam : match.awayTeam;
  const bowlingTeam =
    state.battingSide === "home" ? match.awayTeam : match.homeTeam;

  const battingPlayers = match.lineups.filter(
    (l) => l.teamId === battingTeam.id
  );
  const bowlingPlayers = match.lineups.filter(
    (l) => l.teamId === bowlingTeam.id
  );

  const [dismissalType, setDismissalType] = useState("CAUGHT");
  const [extraMode, setExtraMode] = useState<"" | "WD" | "NB" | "B" | "LB">("");
  const [strikerInput, setStrikerInput] = useState(state.striker.name);
  const [nonStrikerInput, setNonStrikerInput] = useState(state.nonStriker.name);
  const [bowlerInput, setBowlerInput] = useState(state.bowler.name);
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjRuns, setAdjRuns] = useState(String(state.runs));
  const [adjWickets, setAdjWickets] = useState(String(state.wickets));
  const [adjBalls, setAdjBalls] = useState(String(state.legalBalls));
  const [adjOversMax, setAdjOversMax] = useState(String(state.oversPerInnings));

  const overs = formatCricketOvers(state.legalBalls);
  const crr = computeCricketCRR(state.runs, state.legalBalls);
  const rrr = computeCricketRRR(
    state.runs,
    state.target,
    state.legalBalls,
    state.oversPerInnings
  );
  const targetLine = getCricketTargetSummary(state, battingTeam.shortName);

  const triggerBall = async (run: number, wicket = false) => {
    await onSportAction({
      type: "BALL",
      run,
      extra: extraMode || null,
      wicket,
      dismissalType,
    });
    setExtraMode("");
  };

  return (
    <div className="space-y-4">
      {/* Live Score Summary Strip */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="w-3 h-10 rounded-full"
              style={{ background: battingTeam.primaryColor }}
            />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                CRICKET · {state.innings === 1 ? "1ST INNINGS" : "2ND INNINGS"} ·{" "}
                {state.oversPerInnings} OV
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-display font-black text-3xl text-white">
                  {battingTeam.shortName} {state.runs}/{state.wickets}
                </span>
                <span className="font-mono text-lg text-amber-300 font-bold">
                  ({overs} ov)
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-slate-400">CRR </span>
              <span className="text-white font-bold">{crr}</span>
            </div>
            {state.target && (
              <div className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30">
                <span className="text-sky-300">TGT {state.target}</span>
                {rrr && <span className="text-white font-bold ml-2">RRR {rrr}</span>}
              </div>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 font-sans font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo Ball
            </button>
          </div>
        </div>

        {targetLine && (
          <div className="text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 rounded-lg">
            {targetLine}
          </div>
        )}

        {/* Current Over Balls */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            This Over:
          </span>
          {state.currentOverBalls.length === 0 ? (
            <span className="text-xs text-slate-500">New over ready</span>
          ) : (
            state.currentOverBalls.map((ball, i) => (
              <span
                key={`${ball}-${i}`}
                className={`min-w-7 h-7 px-2 rounded-full flex items-center justify-center text-xs font-black font-mono ${
                  ball.includes("W") && !ball.includes("WD")
                    ? "bg-red-500 text-white"
                    : ball === "6"
                      ? "bg-amber-400 text-slate-950"
                      : ball === "4"
                        ? "bg-sky-400 text-slate-950"
                        : ball.includes("WD") || ball.includes("NB")
                          ? "bg-purple-500/30 text-purple-200 border border-purple-400/40"
                          : "bg-slate-800 text-slate-200"
                }`}
              >
                {ball}
              </span>
            ))
          )}
        </div>
      </div>

      {/* 1-Click Ball Scoring Pad */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Ball-by-Ball Scorer Pad
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["WD", "NB", "B", "LB"] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExtraMode(extraMode === ex ? "" : ex)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                  extraMode === ex
                    ? "bg-purple-500 text-white border-purple-400"
                    : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                }`}
              >
                {ex === "WD"
                  ? "+ Wide"
                  : ex === "NB"
                    ? "+ No Ball"
                    : ex === "B"
                      ? "+ Bye"
                      : "+ Leg Bye"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {[0, 1, 2, 3, 4, 6].map((run) => (
            <button
              key={run}
              type="button"
              disabled={busy}
              onClick={() => triggerBall(run, false)}
              className={`py-3.5 rounded-xl font-display font-black text-xl border transition-transform active:scale-95 disabled:opacity-50 ${
                run === 6
                  ? "bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300"
                  : run === 4
                    ? "bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-400"
                    : run === 0
                      ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                      : "bg-slate-950 hover:bg-slate-800 text-white border-slate-700"
              }`}
            >
              {extraMode ? `${extraMode}+${run}` : run === 0 ? "DOT" : `+${run}`}
            </button>
          ))}

          <button
            type="button"
            disabled={busy}
            onClick={() => triggerBall(0, true)}
            className="py-3.5 rounded-xl font-display font-black text-xl bg-red-600 hover:bg-red-500 text-white border border-red-400 transition-transform active:scale-95 disabled:opacity-50"
          >
            OUT (W)
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 font-semibold">
              Dismissal:
            </span>
            {DISMISSALS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDismissalType(d)}
                className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                  dismissalType === d
                    ? "bg-red-500/20 border-red-400 text-red-200"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "SWAP_STRIKE" })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Swap Strike
            </button>

            {state.innings === 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (confirm("End 1st Innings and start 2nd Innings chase?")) {
                    onSportAction({ type: "START_SECOND_INNINGS" });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-xs font-bold text-sky-200"
              >
                <Flag className="w-3.5 h-3.5" />
                Start 2nd Innings
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onSportAction({
                  type: "SET_BATTING_SIDE",
                  side: state.battingSide === "home" ? "away" : "home",
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              Switch Batting Team
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "FINISH_MATCH" })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300"
            >
              <Trophy className="w-3.5 h-3.5" />
              Full Time
            </button>
          </div>
        </div>
      </div>

      {/* Batters & Bowler Live Controls */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Active Crease & Bowler
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjRuns(String(state.runs));
              setAdjWickets(String(state.wickets));
              setAdjBalls(String(state.legalBalls));
              setAdjOversMax(String(state.oversPerInnings));
              setShowAdjust(!showAdjust);
            }}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
          >
            <Sliders className="w-3.5 h-3.5" />
            Manual Adjust
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Striker */}
          <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-300">STRIKER *</span>
              <span className="font-mono text-white font-bold">
                {state.striker.runs} ({state.striker.balls})
              </span>
            </div>
            <input
              type="text"
              value={strikerInput}
              onChange={(e) => setStrikerInput(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              placeholder="Striker name"
            />
            {battingPlayers.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const p = battingPlayers.find(
                    (l) => String(l.playerId) === e.target.value
                  );
                  if (p) {
                    const nm = p.player.displayName || p.player.name;
                    setStrikerInput(nm);
                    onSportAction({
                      type: "SET_PLAYERS",
                      strikerName: nm,
                      strikerPlayerId: p.playerId,
                      resetStrikerStats: true,
                    });
                  }
                }}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
              >
                <option value="">Pick new batter from {battingTeam.shortName}...</option>
                {battingPlayers.map((l) => (
                  <option key={l.playerId} value={l.playerId}>
                    #{l.jerseyNumber} {l.player.displayName || l.player.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Non-Striker */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-400">NON-STRIKER</span>
              <span className="font-mono text-white font-bold">
                {state.nonStriker.runs} ({state.nonStriker.balls})
              </span>
            </div>
            <input
              type="text"
              value={nonStrikerInput}
              onChange={(e) => setNonStrikerInput(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              placeholder="Non-striker name"
            />
            {battingPlayers.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const p = battingPlayers.find(
                    (l) => String(l.playerId) === e.target.value
                  );
                  if (p) {
                    const nm = p.player.displayName || p.player.name;
                    setNonStrikerInput(nm);
                    onSportAction({
                      type: "SET_PLAYERS",
                      nonStrikerName: nm,
                      nonStrikerPlayerId: p.playerId,
                      resetNonStrikerStats: true,
                    });
                  }
                }}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
              >
                <option value="">Pick non-striker from {battingTeam.shortName}...</option>
                {battingPlayers.map((l) => (
                  <option key={l.playerId} value={l.playerId}>
                    #{l.jerseyNumber} {l.player.displayName || l.player.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Bowler */}
          <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/30 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-sky-300">BOWLER</span>
              <span className="font-mono text-white font-bold">
                {state.bowler.wickets}-{state.bowler.runs} (
                {formatCricketOvers(state.bowler.legalBalls)})
              </span>
            </div>
            <input
              type="text"
              value={bowlerInput}
              onChange={(e) => setBowlerInput(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              placeholder="Bowler name"
            />
            {bowlingPlayers.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const p = bowlingPlayers.find(
                    (l) => String(l.playerId) === e.target.value
                  );
                  if (p) {
                    const nm = p.player.displayName || p.player.name;
                    setBowlerInput(nm);
                    onSportAction({
                      type: "SET_PLAYERS",
                      bowlerName: nm,
                      bowlerPlayerId: p.playerId,
                      resetBowlerStats: true,
                    });
                  }
                }}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
              >
                <option value="">Pick bowler from {bowlingTeam.shortName}...</option>
                {bowlingPlayers.map((l) => (
                  <option key={l.playerId} value={l.playerId}>
                    #{l.jerseyNumber} {l.player.displayName || l.player.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onSportAction({
                type: "SET_PLAYERS",
                strikerName: strikerInput,
                nonStrikerName: nonStrikerInput,
                bowlerName: bowlerInput,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
          >
            <Save className="w-3.5 h-3.5" />
            Update Player Names
          </button>
        </div>

        {showAdjust && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-700 grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Runs</label>
              <input
                type="number"
                value={adjRuns}
                onChange={(e) => setAdjRuns(e.target.value)}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Wickets</label>
              <input
                type="number"
                value={adjWickets}
                onChange={(e) => setAdjWickets(e.target.value)}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Legal Balls</label>
              <input
                type="number"
                value={adjBalls}
                onChange={(e) => setAdjBalls(e.target.value)}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Max Overs</label>
              <input
                type="number"
                value={adjOversMax}
                onChange={(e) => setAdjOversMax(e.target.value)}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onSportAction({
                  type: "ADJUST_STATE",
                  runs: Number(adjRuns),
                  wickets: Number(adjWickets),
                  legalBalls: Number(adjBalls),
                  oversPerInnings: Number(adjOversMax),
                });
                setShowAdjust(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Apply Override
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
