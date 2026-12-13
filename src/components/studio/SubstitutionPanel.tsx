"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import type { HydratedMatch, LineupEntryDTO } from "@/lib/types";

interface SubstitutionPanelProps {
  match: HydratedMatch;
  busy: boolean;
  preselectedOut: LineupEntryDTO | null;
  onClearPreselectedOut: () => void;
  onSubstitute: (payload: {
    teamId: number;
    playerInId: number;
    playerOutId: number;
  }) => Promise<void>;
}

export function SubstitutionPanel({
  match,
  busy,
  preselectedOut,
  onClearPreselectedOut,
  onSubstitute,
}: SubstitutionPanelProps) {
  const [teamId, setTeamId] = useState<number>(match.homeTeamId);
  const [outId, setOutId] = useState<string>("");
  const [inId, setInId] = useState<string>("");

  useEffect(() => {
    if (preselectedOut) {
      setTeamId(preselectedOut.teamId);
      setOutId(String(preselectedOut.playerId));
      setInId("");
    }
  }, [preselectedOut]);

  const onPitch = match.lineups
    .filter((l) => l.teamId === teamId && l.isOnPitch && !l.redCard)
    .sort((a, b) => a.jerseyNumber - b.jerseyNumber);

  const bench = match.lineups
    .filter((l) => l.teamId === teamId && !l.isOnPitch && !l.redCard)
    .sort((a, b) => a.jerseyNumber - b.jerseyNumber);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outId || !inId) return;
    await onSubstitute({
      teamId,
      playerInId: Number(inId),
      playerOutId: Number(outId),
    });
    setOutId("");
    setInId("");
    onClearPreselectedOut();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-300">
          <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
          <span>Substitution (IN / OUT)</span>
        </div>

        <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => {
              setTeamId(match.homeTeamId);
              setOutId("");
              setInId("");
            }}
            className={`px-2.5 py-1 rounded-md ${
              teamId === match.homeTeamId
                ? "bg-sky-500/20 text-sky-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {match.homeTeam.shortName}
          </button>
          <button
            type="button"
            onClick={() => {
              setTeamId(match.awayTeamId);
              setOutId("");
              setInId("");
            }}
            className={`px-2.5 py-1 rounded-md ${
              teamId === match.awayTeamId
                ? "bg-sky-500/20 text-sky-300"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {match.awayTeam.shortName}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-400 mb-1">
            Player OUT (On Pitch)
          </label>
          <select
            value={outId}
            onChange={(e) => setOutId(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          >
            <option value="">Select outgoing player...</option>
            {onPitch.map((entry) => (
              <option key={entry.playerId} value={entry.playerId}>
                #{entry.jerseyNumber} {entry.player.displayName || entry.player.name} (
                {entry.player.position})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
            Player IN (Bench)
          </label>
          <select
            value={inId}
            onChange={(e) => setInId(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
          >
            <option value="">Select incoming player...</option>
            {bench.map((entry) => (
              <option key={entry.playerId} value={entry.playerId}>
                #{entry.jerseyNumber} {entry.player.displayName || entry.player.name} (
                {entry.player.position})
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={busy || !outId || !inId}
        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold uppercase tracking-wider transition-colors"
      >
        Confirm Substitution & Trigger Broadcast Banner
      </button>
    </form>
  );
}
