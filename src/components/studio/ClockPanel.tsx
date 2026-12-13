"use client";

import React, { useState } from "react";
import {
  Clock,
  FastForward,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Tv,
  XCircle,
} from "lucide-react";
import type {
  HydratedMatch,
  LineupOverlayMode,
  MatchPhaseType,
  StatusSlateMode,
} from "@/lib/types";
import type { FormattedMatchTime } from "@/sports/types";

interface ClockPanelProps {
  match: HydratedMatch;
  clock: FormattedMatchTime;
  busy: boolean;
  onClockAction: (payload: Record<string, unknown>) => Promise<void>;
  onOverlayAction: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateMatchDurations?: (payload: {
    halfDurationMinutes: number;
    extraTimeDurationMinutes: number;
  }) => Promise<void>;
}

const PHASES: Array<{ value: MatchPhaseType; label: string }> = [
  { value: "PRE_MATCH", label: "Pre-Match" },
  { value: "FIRST_HALF", label: "1st Half" },
  { value: "HALF_TIME", label: "Half Time" },
  { value: "SECOND_HALF", label: "2nd Half" },
  { value: "EXTRA_TIME_1", label: "ET 1st" },
  { value: "EXTRA_TIME_BREAK", label: "ET Break" },
  { value: "EXTRA_TIME_2", label: "ET 2nd" },
  { value: "PENALTIES", label: "Penalties" },
  { value: "FULL_TIME", label: "Full Time" },
];

export function ClockPanel({
  match,
  clock,
  busy,
  onClockAction,
  onOverlayAction,
  onUpdateMatchDurations,
}: ClockPanelProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [manualMin, setManualMin] = useState("0");
  const [manualSec, setManualSec] = useState("0");
  const [customStoppage, setCustomStoppage] = useState(
    String(match.stoppageMinutes || 6)
  );
  const [durationOpen, setDurationOpen] = useState(false);
  const [halfDur, setHalfDur] = useState(String(match.halfDurationMinutes));
  const [etDur, setEtDur] = useState(String(match.extraTimeDurationMinutes));
  const [allowET, setAllowET] = useState(false);

  const openManualClock = () => {
    const mins = Math.floor(clock.totalSeconds / 60);
    const secs = clock.totalSeconds % 60;
    setManualMin(String(mins));
    setManualSec(String(secs));
    setEditOpen((v) => !v);
  };

  const applyManualClock = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = Math.max(0, Math.min(200, Number(manualMin) || 0));
    const s = Math.max(0, Math.min(59, Number(manualSec) || 0));
    await onClockAction({ action: "set_clock", minutes: m, seconds: s });
    setEditOpen(false);
  };

  const toggleLineup = (mode: LineupOverlayMode) => {
    const next = match.overlayState.lineupMode === mode ? "NONE" : mode;
    onOverlayAction({ lineupMode: next });
  };

  const toggleSlate = (slate: StatusSlateMode) => {
    const next = match.overlayState.statusSlate === slate ? "NONE" : slate;
    onOverlayAction({ statusSlate: next });
  };

  return (
    <div className="space-y-4">
      {/* Clock Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <Clock className="w-4 h-4 text-sky-400" />
            <span>Match Clock</span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
              match.clockRunning
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-slate-800 text-slate-400 border border-slate-700"
            }`}
          >
            {match.clockRunning ? "Running" : "Stopped"} · {clock.phaseShortLabel}
          </span>
        </div>

        {/* Big Display */}
        <div className="flex items-center justify-between bg-slate-950 rounded-xl px-4 py-3 border border-slate-800 mb-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-4xl font-bold tracking-wider text-amber-300 tabular-nums">
              {clock.displayClock}
            </span>
            {clock.stoppageBadge && (
              <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-mono text-sm font-bold tabular-nums">
                {clock.stoppageBadge}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openManualClock}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Manually override clock MM:SS"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Set</span>
          </button>
        </div>

        {/* Manual MM:SS Override */}
        {editOpen && (
          <form
            onSubmit={applyManualClock}
            className="mb-3 p-3 rounded-xl bg-slate-950 border border-sky-500/30 flex items-end gap-2"
          >
            <div className="flex-1">
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Min
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={manualMin}
                onChange={(e) => setManualMin(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-sm"
              />
            </div>
            <div className="flex-1">
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Sec
              </label>
              <input
                type="number"
                min={0}
                max={59}
                value={manualSec}
                onChange={(e) => setManualSec(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
            >
              Apply
            </button>
          </form>
        )}

        {/* Primary Transport Buttons */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {match.clockRunning ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onClockAction({ action: "pause" })}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause Clock</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onClockAction({
                  action: clock.totalSeconds > 0 ? "resume" : "start",
                })
              }
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{clock.totalSeconds > 0 ? "Resume" : "Start Match"}</span>
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onClockAction({
                action: "next_phase",
                allowExtraTime: allowET,
                autoStartClock: false,
              })
            }
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all"
          >
            <FastForward className="w-4 h-4" />
            <span>Next Phase</span>
          </button>
        </div>

        {/* Stoppage / Custom Extra Minutes Bar */}
        <div className="mb-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Stoppage / Added Time</span>
            <span className="text-rose-400 font-mono">
              {match.stoppageMinutes > 0 ? `+${match.stoppageMinutes}'` : "None"}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {[1, 2, 3, 4, 5].map((min) => (
              <button
                key={min}
                type="button"
                disabled={busy}
                onClick={() =>
                  onClockAction({ action: "set_stoppage", stoppageMinutes: min })
                }
                className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
                  match.stoppageMinutes === min
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                +{min}&apos;
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onClockAction({ action: "set_stoppage", stoppageMinutes: 0 })
              }
              className="py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              Clr
            </button>
          </div>

          {/* Custom Stoppage / Extra Minutes Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const mins = Math.max(0, Math.min(99, Number(customStoppage) || 0));
              onClockAction({ action: "set_stoppage", stoppageMinutes: mins });
            }}
            className="flex items-center gap-1.5"
          >
            <span className="text-[10px] font-bold uppercase text-slate-500 shrink-0">
              Custom +
            </span>
            <input
              type="number"
              min={0}
              max={99}
              value={customStoppage}
              onChange={(e) => setCustomStoppage(e.target.value)}
              className="w-16 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white text-center"
              placeholder="Min"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-1 px-2.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 text-[11px] font-bold transition-colors"
            >
              Set +{Math.max(0, Math.min(99, Number(customStoppage) || 0))}&apos; Added
            </button>
            {onUpdateMatchDurations && (
              <button
                type="button"
                onClick={() => {
                  setHalfDur(String(match.halfDurationMinutes));
                  setEtDur(String(match.extraTimeDurationMinutes));
                  setDurationOpen((v) => !v);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-300"
                title="Configure Half & Extra Time Period Durations"
              >
                ET {match.extraTimeDurationMinutes}m
              </button>
            )}
          </form>

          {/* Custom Half & Extra Time Period Duration Settings */}
          {durationOpen && onUpdateMatchDurations && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateMatchDurations({
                  halfDurationMinutes: Math.max(
                    1,
                    Math.min(120, Number(halfDur) || 45)
                  ),
                  extraTimeDurationMinutes: Math.max(
                    1,
                    Math.min(60, Number(etDur) || 15)
                  ),
                });
                setDurationOpen(false);
              }}
              className="p-2.5 rounded-xl bg-slate-950 border border-indigo-500/35 space-y-2"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                Custom Period Durations (Minutes per Half)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">
                    Half Duration (m)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={halfDur}
                    onChange={(e) => setHalfDur(e.target.value)}
                    className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">
                    Extra Time Half (m)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={etDur}
                    onChange={(e) => setEtDur(e.target.value)}
                    className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setDurationOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 text-[11px] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold"
                >
                  Save Durations
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Direct Phase Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Match Phase
            </span>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={allowET}
                onChange={(e) => setAllowET(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-sky-500"
              />
              <span>ET if tied</span>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {PHASES.map((p) => {
              const active = match.phase === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onClockAction({
                      action: "set_phase",
                      phase: p.value,
                      resetClockToPhaseStart: true,
                      autoStartClock: false,
                    })
                  }
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors border ${
                    active
                      ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                      : "bg-slate-800/70 border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Broadcast Graphics & Slates */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <Tv className="w-4 h-4 text-sky-400" />
            <span>Broadcast Graphics</span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onOverlayAction({
                clearBanner: true,
                lineupMode: "NONE",
                statusSlate: "NONE",
              })
            }
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-bold"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Lineup Overlays
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["HOME", `${match.homeTeam.shortName} XI`],
                  ["AWAY", `${match.awayTeam.shortName} XI`],
                  ["BOTH", "Both XIs"],
                ] as Array<[LineupOverlayMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  disabled={busy}
                  onClick={() => toggleLineup(mode)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    match.overlayState.lineupMode === mode
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                      : "bg-slate-800/80 border-slate-700/70 hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Match Status Slates
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["KICK_OFF", "Kick Off"],
                  ["HALF_TIME", "Half Time"],
                  ["FULL_TIME", "Full Time"],
                  ["EXTRA_TIME", "Extra Time"],
                  ["PENALTIES", "Penalties"],
                ] as Array<[StatusSlateMode, string]>
              ).map(([slate, label]) => (
                <button
                  key={slate}
                  type="button"
                  disabled={busy}
                  onClick={() => toggleSlate(slate)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    match.overlayState.statusSlate === slate
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                      : "bg-slate-800/80 border-slate-700/70 hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onOverlayAction({
                    showPenaltyTracker: !match.overlayState.showPenaltyTracker,
                  })
                }
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1 ${
                  match.overlayState.showPenaltyTracker
                    ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                    : "bg-slate-800/80 border-slate-700/70 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Pen Bug</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            {/* Clean Feed: Show / Hide Scorebug */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-300">
                Main Scorebug
              </span>
              {(() => {
                const scorebugOn =
                  match.overlayState.showScorebugOverride !== null &&
                  match.overlayState.showScorebugOverride !== undefined
                    ? match.overlayState.showScorebugOverride
                    : Boolean(
                        match.template?.layoutJson.visibility.scorebug ?? true
                      );
                return (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onOverlayAction({
                        showScorebugOverride: !scorebugOn,
                      })
                    }
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      scorebugOn
                        ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                        : "bg-rose-500/20 border-rose-400/50 text-rose-200"
                    }`}
                  >
                    {scorebugOn ? "Scorebug VISIBLE" : "Scorebug HIDDEN"}
                  </button>
                );
              })()}
            </div>

            {/* Pure Clean Feed Toggle */}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onOverlayAction({
                  showScorebugOverride: false,
                  clearBanner: true,
                  lineupMode: "NONE",
                  statusSlate: "NONE",
                  showPenaltyTracker: false,
                })
              }
              className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 transition-colors"
            >
              Clean Feed (Hide Score + All Graphics)
            </button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Sponsor Logo / Strip
              </span>
              <div className="flex items-center gap-1.5">
                {(() => {
                  const sponsorVisible =
                    match.overlayState.showSponsorBugOverride !== null &&
                    match.overlayState.showSponsorBugOverride !== undefined
                      ? match.overlayState.showSponsorBugOverride
                      : Boolean(
                          match.template?.layoutJson.visibility.sponsorBug &&
                            match.template?.layoutJson.sponsorSettings.showCornerBug
                        );
                  const stripVisible =
                    match.overlayState.showSponsorStripOverride !== null &&
                    match.overlayState.showSponsorStripOverride !== undefined
                      ? match.overlayState.showSponsorStripOverride
                      : Boolean(
                          match.template?.layoutJson.visibility.sponsorStrip &&
                            match.template?.layoutJson.sponsorSettings
                              .showRotatingStrip
                        );
                  return (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onOverlayAction({
                            showSponsorBugOverride: !sponsorVisible,
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          sponsorVisible
                            ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                            : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                        }`}
                      >
                        Bug {sponsorVisible ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onOverlayAction({
                            showSponsorStripOverride: !stripVisible,
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          stripVisible
                            ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                            : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                        }`}
                      >
                        Strip {stripVisible ? "ON" : "OFF"}
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
