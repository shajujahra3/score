"use client";

import React, { useState } from "react";
import { Award, Check, Minus, Plus, X } from "lucide-react";
import type { HydratedMatch, MatchEventDTO } from "@/lib/types";

interface QuickScorePanelProps {
  match: HydratedMatch;
  busy: boolean;
  recentUnassignedGoal: MatchEventDTO | null;
  onQuickGoal: (
    teamId: number,
    variant?: "GOAL" | "PENALTY_GOAL" | "OWN_GOAL"
  ) => Promise<void>;
  onManualScoreAdjust: (homeScore: number, awayScore: number) => Promise<void>;
  onAssignGoalScorer: (
    eventId: number,
    playerId: number | null,
    assistPlayerId: number | null
  ) => Promise<void>;
  onDismissRecentGoal: () => void;
}

export function QuickScorePanel({
  match,
  busy,
  recentUnassignedGoal,
  onQuickGoal,
  onManualScoreAdjust,
  onAssignGoalScorer,
  onDismissRecentGoal,
}: QuickScorePanelProps) {
  const [selectedScorer, setSelectedScorer] = useState<string>("");
  const [selectedAssist, setSelectedAssist] = useState<string>("");

  const recentGoalTeamId = recentUnassignedGoal?.teamId;
  const recentGoalPlayers = match.lineups
    .filter((l) => l.teamId === recentGoalTeamId)
    .sort((a, b) => Number(b.isOnPitch) - Number(a.isOnPitch) || a.jerseyNumber - b.jerseyNumber);

  const handleSaveAttribution = async () => {
    if (!recentUnassignedGoal) return;
    await onAssignGoalScorer(
      recentUnassignedGoal.id,
      selectedScorer ? Number(selectedScorer) : null,
      selectedAssist ? Number(selectedAssist) : null
    );
    setSelectedScorer("");
    setSelectedAssist("");
    onDismissRecentGoal();
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-4">
      {/* Head-to-Head Scoreboard */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Home Side */}
        <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-slate-950/90 border border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-8 rounded-full shrink-0"
                style={{ backgroundColor: match.homeTeam.primaryColor }}
              />
              {match.homeTeam.logoUrl && (
                <img
                  src={match.homeTeam.logoUrl}
                  alt={match.homeTeam.shortName}
                  className="w-9 h-9 object-contain shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="font-display font-extrabold text-lg uppercase tracking-wide text-white truncate leading-tight">
                  {match.homeTeam.name}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  HOME · {match.homeTeam.shortName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy || match.homeScore <= 0}
                onClick={() =>
                  onManualScoreAdjust(Math.max(0, match.homeScore - 1), match.awayScore)
                }
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40"
                title="Manual -1 Home"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onManualScoreAdjust(match.homeScore + 1, match.awayScore)
                }
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Manual +1 Home (no banner)"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_auto] gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.homeTeamId, "GOAL")}
              className="py-2.5 px-3 rounded-xl font-display font-black text-lg uppercase tracking-wider text-white shadow-lg transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
              style={{
                background: `linear-gradient(135deg, ${match.homeTeam.primaryColor} 0%, #0284C7 100%)`,
              }}
            >
              <Award className="w-5 h-5" />
              <span>+ GOAL {match.homeTeam.shortName}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.homeTeamId, "PENALTY_GOAL")}
              className="px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300"
              title="Penalty Goal for Home"
            >
              PEN
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.awayTeamId, "OWN_GOAL")}
              className="px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              title="Own Goal awarding Home +1"
            >
              OG
            </button>
          </div>
        </div>

        {/* Center Live Score */}
        <div className="flex flex-col items-center px-3">
          <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-950 border border-slate-700/80 shadow-inner">
            <span className="font-display text-5xl font-black text-white tabular-nums leading-none">
              {match.homeScore}
            </span>
            <span className="font-display text-2xl font-bold text-slate-600">-</span>
            <span className="font-display text-5xl font-black text-white tabular-nums leading-none">
              {match.awayScore}
            </span>
          </div>
          {(match.phase === "PENALTIES" ||
            match.homePenalties > 0 ||
            match.awayPenalties > 0) && (
            <span className="mt-1.5 text-xs font-mono font-bold text-amber-400">
              PEN {match.homePenalties} - {match.awayPenalties}
            </span>
          )}
        </div>

        {/* Away Side */}
        <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-slate-950/90 border border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy || match.awayScore <= 0}
                onClick={() =>
                  onManualScoreAdjust(match.homeScore, Math.max(0, match.awayScore - 1))
                }
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40"
                title="Manual -1 Away"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onManualScoreAdjust(match.homeScore, match.awayScore + 1)
                }
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Manual +1 Away (no banner)"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="text-right min-w-0">
                <div className="font-display font-extrabold text-lg uppercase tracking-wide text-white truncate leading-tight">
                  {match.awayTeam.name}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {match.awayTeam.shortName} · AWAY
                </div>
              </div>
              {match.awayTeam.logoUrl && (
                <img
                  src={match.awayTeam.logoUrl}
                  alt={match.awayTeam.shortName}
                  className="w-9 h-9 object-contain shrink-0"
                />
              )}
              <span
                className="w-2.5 h-8 rounded-full shrink-0"
                style={{ backgroundColor: match.awayTeam.primaryColor }}
              />
            </div>
          </div>

          <div className="grid grid-cols-[auto_auto_1fr] gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.homeTeamId, "OWN_GOAL")}
              className="px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              title="Own Goal awarding Away +1"
            >
              OG
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.awayTeamId, "PENALTY_GOAL")}
              className="px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300"
              title="Penalty Goal for Away"
            >
              PEN
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickGoal(match.awayTeamId, "GOAL")}
              className="py-2.5 px-3 rounded-xl font-display font-black text-lg uppercase tracking-wider text-white shadow-lg transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
              style={{
                background: `linear-gradient(135deg, ${match.awayTeam.primaryColor} 0%, #DC2626 100%)`,
              }}
            >
              <Award className="w-5 h-5" />
              <span>+ GOAL {match.awayTeam.shortName}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Instant Post-Goal Scorer Attribution Bar */}
      {recentUnassignedGoal && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 flex flex-wrap items-center gap-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mr-auto">
            Assign Scorer ({recentUnassignedGoal.minute}&apos;):
          </div>
          <select
            value={selectedScorer}
            onChange={(e) => setSelectedScorer(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white min-w-[180px]"
          >
            <option value="">Select Scorer...</option>
            {recentGoalPlayers.map((entry) => (
              <option key={entry.playerId} value={entry.playerId}>
                #{entry.jerseyNumber} {entry.player.displayName || entry.player.name}{" "}
                {entry.isOnPitch ? "" : "(Bench)"}
              </option>
            ))}
          </select>

          <select
            value={selectedAssist}
            onChange={(e) => setSelectedAssist(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white min-w-[160px]"
          >
            <option value="">Assist (Optional)</option>
            {recentGoalPlayers
              .filter((e) => String(e.playerId) !== selectedScorer)
              .map((entry) => (
                <option key={entry.playerId} value={entry.playerId}>
                  #{entry.jerseyNumber} {entry.player.displayName || entry.player.name}
                </option>
              ))}
          </select>

          <button
            type="button"
            disabled={busy || !selectedScorer}
            onClick={handleSaveAttribution}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Update Banner</span>
          </button>

          <button
            type="button"
            onClick={onDismissRecentGoal}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
            title="Skip for now"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
