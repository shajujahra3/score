"use client";

import React, { useState } from "react";
import { Check, ShieldAlert, Target, Trash2, X } from "lucide-react";
import type { HydratedMatch, PenaltyKickResultType } from "@/lib/types";
import { buildShootoutSummary } from "@/sports/soccer";

interface PenaltyPanelProps {
  match: HydratedMatch;
  busy: boolean;
  onAddKick: (payload: {
    teamId: number;
    playerId: number | null;
    result: PenaltyKickResultType;
  }) => Promise<void>;
  onDeleteKick: (kickId: number) => Promise<void>;
}

export function PenaltyPanel({
  match,
  busy,
  onAddKick,
  onDeleteKick,
}: PenaltyPanelProps) {
  const [teamId, setTeamId] = useState<number>(match.homeTeamId);
  const [playerId, setPlayerId] = useState<string>("");

  const teamPlayers = match.lineups
    .filter((l) => l.teamId === teamId)
    .sort((a, b) => Number(b.isOnPitch) - Number(a.isOnPitch) || a.jerseyNumber - b.jerseyNumber);

  const summary = buildShootoutSummary(
    match.homeTeamId,
    match.awayTeamId,
    match.penaltyKicks
  );

  const recordKick = async (result: PenaltyKickResultType) => {
    await onAddKick({
      teamId,
      playerId: playerId ? Number(playerId) : null,
      result,
    });
    setPlayerId("");
    // Auto-alternate team for rapid operator flow
    setTeamId((prev) =>
      prev === match.homeTeamId ? match.awayTeamId : match.homeTeamId
    );
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
          <Target className="w-4 h-4" />
          <span>Penalty Shootout Tracker</span>
          {summary.isSuddenDeath && (
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
              SUDDEN DEATH
            </span>
          )}
        </div>
        <div className="font-mono text-sm font-bold text-white">
          {match.homeTeam.shortName} {match.homePenalties} - {match.awayPenalties}{" "}
          {match.awayTeam.shortName}
        </div>
      </div>

      {/* Kick Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2">
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setTeamId(match.homeTeamId);
              setPlayerId("");
            }}
            className={`px-3 py-1.5 rounded-lg ${
              teamId === match.homeTeamId
                ? "bg-sky-500/20 text-sky-300"
                : "text-slate-400"
            }`}
          >
            {match.homeTeam.shortName}
          </button>
          <button
            type="button"
            onClick={() => {
              setTeamId(match.awayTeamId);
              setPlayerId("");
            }}
            className={`px-3 py-1.5 rounded-lg ${
              teamId === match.awayTeamId
                ? "bg-sky-500/20 text-sky-300"
                : "text-slate-400"
            }`}
          >
            {match.awayTeam.shortName}
          </button>
        </div>

        <select
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
        >
          <option value="">Kicker (Optional)...</option>
          {teamPlayers.map((entry) => (
            <option key={entry.playerId} value={entry.playerId}>
              #{entry.jerseyNumber} {entry.player.displayName || entry.player.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => recordKick("SCORED")}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
        >
          <Check className="w-4 h-4" />
          <span>Scored</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => recordKick("SAVED")}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Saved</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => recordKick("MISSED")}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
        >
          <X className="w-4 h-4" />
          <span>Missed</span>
        </button>
      </div>

      {/* Kick History Pills */}
      {match.penaltyKicks.length > 0 && (
        <div className="pt-2 border-t border-slate-800 space-y-1.5 max-h-[150px] overflow-y-auto studio-scroll">
          {[...match.penaltyKicks].reverse().map((kick) => {
            const team =
              kick.teamId === match.homeTeamId ? match.homeTeam : match.awayTeam;
            return (
              <div
                key={kick.id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-500">R{kick.roundNumber}</span>
                  <span className="font-bold text-white">{team.shortName}</span>
                  {kick.player && (
                    <span className="text-slate-300">
                      #{kick.player.jerseyNumber}{" "}
                      {kick.player.displayName || kick.player.name}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      kick.result === "SCORED"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {kick.result}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteKick(kick.id)}
                    className="p-1 text-slate-500 hover:text-rose-400"
                    title="Remove kick"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
