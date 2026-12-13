"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, Award, Search } from "lucide-react";
import type { HydratedMatch, LineupEntryDTO } from "@/lib/types";

interface PlayerFinderProps {
  match: HydratedMatch;
  busy: boolean;
  onPlayerGoal: (entry: LineupEntryDTO) => Promise<void>;
  onPlayerYellow: (entry: LineupEntryDTO) => Promise<void>;
  onPlayerRed: (entry: LineupEntryDTO) => Promise<void>;
  onSelectForSubOut: (entry: LineupEntryDTO) => void;
}

export function PlayerFinder({
  match,
  busy,
  onPlayerGoal,
  onPlayerYellow,
  onPlayerRed,
  onSelectForSubOut,
}: PlayerFinderProps) {
  const [query, setQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState<"ALL" | "HOME" | "AWAY">("ALL");
  const [pitchFilter, setPitchFilter] = useState<"ON_PITCH" | "BENCH" | "ALL">(
    "ON_PITCH"
  );

  const playerGoalsMap = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const ev of match.events) {
      if (
        ev.isUndone ||
        !ev.playerId ||
        (ev.eventType !== "GOAL" &&
          ev.eventType !== "PENALTY_GOAL" &&
          ev.eventType !== "OWN_GOAL")
      ) {
        continue;
      }
      const base =
        ev.stoppageMinute > 0
          ? `${ev.minute}+${ev.stoppageMinute}'`
          : `${ev.minute}'`;
      const tag =
        ev.eventType === "PENALTY_GOAL"
          ? `${base}(P)`
          : ev.eventType === "OWN_GOAL"
            ? `${base}(OG)`
            : base;
      const list = map.get(ev.playerId) ?? [];
      list.push(tag);
      map.set(ev.playerId, list);
    }
    return map;
  }, [match.events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return match.lineups
      .filter((entry) => {
        if (teamFilter === "HOME" && entry.teamId !== match.homeTeamId) return false;
        if (teamFilter === "AWAY" && entry.teamId !== match.awayTeamId) return false;
        if (pitchFilter === "ON_PITCH" && !entry.isOnPitch) return false;
        if (pitchFilter === "BENCH" && entry.isOnPitch) return false;
        if (!q) return true;
        const numMatch = String(entry.jerseyNumber).includes(q);
        const nameMatch = entry.player.name.toLowerCase().includes(q);
        const displayMatch = (entry.player.displayName || "")
          .toLowerCase()
          .includes(q);
        const posMatch = entry.player.position.toLowerCase().includes(q);
        return numMatch || nameMatch || displayMatch || posMatch;
      })
      .sort((a, b) => {
        if (a.teamId !== b.teamId) {
          return a.teamId === match.homeTeamId ? -1 : 1;
        }
        return a.jerseyNumber - b.jerseyNumber;
      });
  }, [match.lineups, match.homeTeamId, query, teamFilter, pitchFilter]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-sky-400" />
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
            Fast Player Finder
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Team Filter */}
          <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[11px] font-bold">
            {(
              [
                ["ALL", "Both"],
                ["HOME", match.homeTeam.shortName],
                ["AWAY", match.awayTeam.shortName],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTeamFilter(val)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  teamFilter === val
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Pitch Filter */}
          <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[11px] font-bold">
            {(
              [
                ["ON_PITCH", "On Pitch"],
                ["BENCH", "Bench"],
                ["ALL", "All"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPitchFilter(val)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  pitchFilter === val
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Instant Search Box */}
      <div className="relative mb-3">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type jersey # (e.g. 10) or player name..."
          className="w-full pl-9 pr-16 py-2 rounded-xl bg-slate-950 border border-slate-700/90 focus:border-sky-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-800"
          >
            Clear
          </button>
        )}
      </div>

      {/* Player List */}
      <div className="space-y-1.5 max-h-[340px] overflow-y-auto studio-scroll pr-1">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No matching players found.
          </div>
        ) : (
          filtered.map((entry) => {
            const isHome = entry.teamId === match.homeTeamId;
            const team = isHome ? match.homeTeam : match.awayTeam;
            const goals = playerGoalsMap.get(entry.playerId) ?? [];
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-950 border border-slate-800/90 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-1.5 h-7 rounded-full shrink-0"
                    style={{ backgroundColor: team.primaryColor }}
                  />
                  <span className="w-8 text-center font-mono text-sm font-bold text-amber-300 bg-slate-900 py-0.5 rounded border border-slate-800 shrink-0">
                    #{entry.jerseyNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-white truncate">
                        {entry.player.displayName || entry.player.name}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {entry.player.position}
                      </span>
                      {entry.yellowCards > 0 && !entry.redCard && (
                        <span
                          className="w-2.5 h-3.5 rounded-[2px] bg-yellow-400 inline-block"
                          title="Yellow Card"
                        />
                      )}
                      {entry.redCard && (
                        <span
                          className="w-2.5 h-3.5 rounded-[2px] bg-red-600 inline-block"
                          title="Red Card"
                        />
                      )}
                      {goals.length > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold"
                          title="Goals scored"
                        >
                          ⚽ {goals.join(", ")}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {team.shortName} · {entry.isOnPitch ? "On Pitch" : "Bench"}
                    </div>
                  </div>
                </div>

                {/* Quick Live Action Buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onPlayerGoal(entry)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-xs font-bold"
                    title="Log Goal for this player"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Goal</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy || entry.redCard}
                    onClick={() => onPlayerYellow(entry)}
                    className="px-2 py-1.5 rounded-lg bg-yellow-400/15 hover:bg-yellow-400/30 border border-yellow-400/35 text-yellow-300 text-xs font-bold disabled:opacity-35"
                    title={
                      entry.yellowCards >= 1
                        ? "2nd Yellow -> Automatic Red Card"
                        : "Yellow Card"
                    }
                  >
                    {entry.yellowCards >= 1 ? "2Y→R" : "YC"}
                  </button>

                  <button
                    type="button"
                    disabled={busy || entry.redCard}
                    onClick={() => onPlayerRed(entry)}
                    className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 text-xs font-bold disabled:opacity-35"
                    title="Straight Red Card"
                  >
                    RC
                  </button>

                  {entry.isOnPitch && !entry.redCard && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSelectForSubOut(entry)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                      title="Substitute this player OUT"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
