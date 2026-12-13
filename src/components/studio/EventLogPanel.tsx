"use client";

import React, { useState } from "react";
import { Check, Edit3, History, RotateCcw, Trash2, X } from "lucide-react";
import type { HydratedMatch, MatchEventDTO } from "@/lib/types";
import { formatSoccerEventMinute } from "@/sports/soccer";

interface EventLogPanelProps {
  match: HydratedMatch;
  busy: boolean;
  onUndoLast: () => Promise<void>;
  onUpdateEvent: (
    eventId: number,
    payload: {
      playerId?: number | null;
      secondaryPlayerId?: number | null;
      minute?: number;
      stoppageMinute?: number;
      notes?: string | null;
    }
  ) => Promise<void>;
  onDeleteEvent: (eventId: number) => Promise<void>;
}

const EVENT_BADGES: Record<string, { label: string; color: string }> = {
  GOAL: { label: "GOAL", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  PENALTY_GOAL: { label: "PEN GOAL", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  OWN_GOAL: { label: "OWN GOAL", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  PENALTY_MISS: { label: "PEN MISS", color: "bg-rose-500/20 text-rose-300 border-rose-500/40" },
  YELLOW_CARD: { label: "YELLOW", color: "bg-yellow-400/20 text-yellow-300 border-yellow-400/40" },
  SECOND_YELLOW_RED: { label: "2Y → RED", color: "bg-rose-500/25 text-rose-300 border-rose-500/50" },
  RED_CARD: { label: "RED CARD", color: "bg-rose-600/25 text-rose-300 border-rose-500/50" },
  SUBSTITUTION: { label: "SUB", color: "bg-sky-500/20 text-sky-300 border-sky-500/40" },
  SCORE_OVERRIDE: { label: "OVERRIDE", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  PERIOD_START: { label: "PHASE", color: "bg-slate-800 text-slate-400 border-slate-700" },
  PERIOD_END: { label: "PHASE", color: "bg-slate-800 text-slate-400 border-slate-700" },
};

export function EventLogPanel({
  match,
  busy,
  onUndoLast,
  onUpdateEvent,
  onDeleteEvent,
}: EventLogPanelProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editMinute, setEditMinute] = useState("1");
  const [editStoppage, setEditStoppage] = useState("0");
  const [editPlayerId, setEditPlayerId] = useState<string>("");
  const [editSecondaryId, setEditSecondaryId] = useState<string>("");

  const activeEvents = [...match.events]
    .filter((e) => !e.isUndone)
    .reverse();

  const startEdit = (ev: MatchEventDTO) => {
    setEditingId(ev.id);
    setEditMinute(String(ev.minute));
    setEditStoppage(String(ev.stoppageMinute));
    setEditPlayerId(ev.playerId ? String(ev.playerId) : "");
    setEditSecondaryId(ev.secondaryPlayerId ? String(ev.secondaryPlayerId) : "");
  };

  const saveEdit = async (ev: MatchEventDTO) => {
    await onUpdateEvent(ev.id, {
      minute: Math.max(0, Number(editMinute) || 0),
      stoppageMinute: Math.max(0, Number(editStoppage) || 0),
      playerId: editPlayerId ? Number(editPlayerId) : null,
      secondaryPlayerId: editSecondaryId ? Number(editSecondaryId) : null,
    });
    setEditingId(null);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-300">
          <History className="w-4 h-4 text-sky-400" />
          <span>Match Event Feed ({activeEvents.length})</span>
        </div>

        <button
          type="button"
          disabled={busy || activeEvents.length === 0}
          onClick={onUndoLast}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold disabled:opacity-40 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Undo Last</span>
        </button>
      </div>

      <div className="space-y-2 max-h-[680px] overflow-y-auto studio-scroll pr-1">
        {activeEvents.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No match events logged yet. Goals, cards, and substitutions appear here in real time.
          </div>
        ) : (
          activeEvents.map((ev) => {
            const badge = EVENT_BADGES[ev.eventType] ?? {
              label: ev.eventType,
              color: "bg-slate-800 text-slate-300 border-slate-700",
            };
            const minuteLabel = formatSoccerEventMinute(
              ev.minute,
              ev.stoppageMinute,
              ev.period,
              match.halfDurationMinutes,
              match.extraTimeDurationMinutes
            );
            const isEditing = editingId === ev.id;
            const teamPlayers = match.lineups
              .filter((l) => !ev.teamId || l.teamId === ev.teamId)
              .sort((a, b) => a.jerseyNumber - b.jerseyNumber);

            return (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                      {minuteLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-black tracking-wider ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                    {ev.team && (
                      <span className="text-xs font-bold text-slate-300">
                        {ev.team.shortName}
                      </span>
                    )}
                  </div>

                  {ev.eventType !== "PERIOD_START" &&
                    ev.eventType !== "PERIOD_END" && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingId(null) : startEdit(ev))}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                          title="Edit minute or player"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteEvent(ev.id)}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                          title="Delete event & recalculate score"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                </div>

                {/* Details */}
                <div className="text-xs text-slate-300 leading-relaxed">
                  {ev.eventType === "SUBSTITUTION" ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="text-emerald-300">
                        IN:{" "}
                        {ev.player
                          ? `#${ev.player.jerseyNumber} ${ev.player.displayName || ev.player.name}`
                          : "—"}
                      </span>
                      <span className="text-rose-300">
                        OUT:{" "}
                        {ev.secondaryPlayer
                          ? `#${ev.secondaryPlayer.jerseyNumber} ${
                              ev.secondaryPlayer.displayName || ev.secondaryPlayer.name
                            }`
                          : "—"}
                      </span>
                    </div>
                  ) : ev.eventType === "SCORE_OVERRIDE" ? (
                    <span className="text-purple-300">Manual score override</span>
                  ) : (
                    <div>
                      {ev.player ? (
                        <span className="font-semibold text-white">
                          #{ev.player.jerseyNumber}{" "}
                          {ev.player.displayName || ev.player.name}
                        </span>
                      ) : ev.notes ? (
                        <span className="text-slate-400">{ev.notes}</span>
                      ) : (
                        <span className="italic text-slate-500">
                          Unassigned player (click edit to assign)
                        </span>
                      )}
                      {ev.secondaryPlayer && (
                        <span className="text-slate-400 ml-2">
                          (Assist: {ev.secondaryPlayer.displayName || ev.secondaryPlayer.name})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Inline Editor */}
                {isEditing && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] uppercase text-slate-500 mb-0.5">
                          Minute
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={editMinute}
                          onChange={(e) => setEditMinute(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase text-slate-500 mb-0.5">
                          Stoppage (+Min)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={editStoppage}
                          onChange={(e) => setEditStoppage(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    <select
                      value={editPlayerId}
                      onChange={(e) => setEditPlayerId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="">Primary Player (Scorer / Card / Sub IN)</option>
                      {teamPlayers.map((entry) => (
                        <option key={entry.playerId} value={entry.playerId}>
                          #{entry.jerseyNumber}{" "}
                          {entry.player.displayName || entry.player.name}
                        </option>
                      ))}
                    </select>

                    {(ev.eventType === "GOAL" ||
                      ev.eventType === "SUBSTITUTION") && (
                      <select
                        value={editSecondaryId}
                        onChange={(e) => setEditSecondaryId(e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="">
                          {ev.eventType === "SUBSTITUTION"
                            ? "Player OUT"
                            : "Assist (Optional)"}
                        </option>
                        {teamPlayers.map((entry) => (
                          <option key={entry.playerId} value={entry.playerId}>
                            #{entry.jerseyNumber}{" "}
                            {entry.player.displayName || entry.player.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 text-xs text-slate-300"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => saveEdit(ev)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
