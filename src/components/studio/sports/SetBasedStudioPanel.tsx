"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  Clock,
  RotateCcw,
  Sliders,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { HydratedMatch } from "@/lib/types";
import {
  formatPadelPoint,
  getPadelAlertBadge,
  normalizePadelState,
} from "@/sports/padel";
import {
  getBadmintonAlertBadge,
  normalizeBadmintonState,
} from "@/sports/badminton";
import {
  getVolleyballAlertBadge,
  normalizeVolleyballState,
} from "@/sports/volleyball";

interface SetBasedStudioPanelProps {
  match: HydratedMatch;
  busy: boolean;
  onSportAction: (action: Record<string, unknown>) => Promise<void>;
  onUndo: () => Promise<void>;
}

export function SetBasedStudioPanel({
  match,
  busy,
  onSportAction,
  onUndo,
}: SetBasedStudioPanelProps) {
  const slug = match.sportSlug;
  const isPadel = slug === "padel";
  const isVolleyball = slug === "volleyball";

  const padelState = isPadel ? normalizePadelState(match.sportState) : null;
  const badmintonState =
    slug === "badminton" ? normalizeBadmintonState(match.sportState) : null;
  const volleyballState = isVolleyball
    ? normalizeVolleyballState(match.sportState)
    : null;

  const setsHome =
    padelState?.setsHome ??
    badmintonState?.setsHome ??
    volleyballState?.setsHome ??
    0;
  const setsAway =
    padelState?.setsAway ??
    badmintonState?.setsAway ??
    volleyballState?.setsAway ??
    0;
  const server =
    padelState?.server ??
    badmintonState?.server ??
    volleyballState?.server ??
    "home";
  const setHistory =
    padelState?.setHistory ??
    badmintonState?.setHistory ??
    volleyballState?.setHistory ??
    [];

  const homePointsDisplay = padelState
    ? formatPadelPoint(
        padelState.pointsHome,
        padelState.pointsAway,
        padelState.inTiebreak,
        padelState.goldenPoint
      )
    : String(badmintonState?.pointsHome ?? volleyballState?.pointsHome ?? 0);

  const awayPointsDisplay = padelState
    ? formatPadelPoint(
        padelState.pointsAway,
        padelState.pointsHome,
        padelState.inTiebreak,
        padelState.goldenPoint
      )
    : String(badmintonState?.pointsAway ?? volleyballState?.pointsAway ?? 0);

  const alertBadge = padelState
    ? getPadelAlertBadge(padelState)
    : badmintonState
      ? getBadmintonAlertBadge(badmintonState)
      : volleyballState
        ? getVolleyballAlertBadge(volleyballState)
        : null;

  const [showAdjust, setShowAdjust] = useState(false);
  const [adjSetsH, setAdjSetsH] = useState(String(setsHome));
  const [adjSetsA, setAdjSetsA] = useState(String(setsAway));
  const [adjGamesH, setAdjGamesH] = useState(String(padelState?.gamesHome ?? 0));
  const [adjGamesA, setAdjGamesA] = useState(String(padelState?.gamesAway ?? 0));
  const [adjPtsH, setAdjPtsH] = useState(
    String(
      padelState?.pointsHome ??
        badmintonState?.pointsHome ??
        volleyballState?.pointsHome ??
        0
    )
  );
  const [adjPtsA, setAdjPtsA] = useState(
    String(
      padelState?.pointsAway ??
        badmintonState?.pointsAway ??
        volleyballState?.pointsAway ??
        0
    )
  );

  return (
    <div className="space-y-4">
      {/* Live Scoreboard Header */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-widest text-sky-400">
              {match.sportName}
            </span>
            {alertBadge && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black tracking-wider">
                {alertBadge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "TOGGLE_SERVER" })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Switch Serve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Undo Point
            </button>
          </div>
        </div>

        {/* Big Side-by-Side Live Point Pads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Home Side */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-8 rounded-full shrink-0"
                  style={{ background: match.homeTeam.primaryColor }}
                />
                <div className="min-w-0">
                  <div className="font-bold text-white truncate flex items-center gap-2">
                    {match.homeTeam.name}
                    {server === "home" && (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"
                        title="Serving"
                      />
                    )}
                  </div>
                  <div className="text-xs text-slate-400">
                    Sets: <strong className="text-white">{setsHome}</strong>
                    {padelState && (
                      <span className="ml-2">
                        Games:{" "}
                        <strong className="text-sky-300">{padelState.gamesHome}</strong>
                      </span>
                    )}
                    {volleyballState && (
                      <span className="ml-2">
                        Timeouts:{" "}
                        <strong className="text-amber-300">
                          {volleyballState.timeoutsHome}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="font-display font-black text-5xl text-white tabular-nums">
                {homePointsDisplay}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "POINT", side: "home" })}
              className="w-full py-4 rounded-xl font-display font-black text-xl tracking-wide text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-50"
              style={{ background: match.homeTeam.primaryColor }}
            >
              +1 POINT · {match.homeTeam.shortName}
            </button>

            {volleyballState && (
              <button
                type="button"
                disabled={busy || volleyballState.timeoutsHome <= 0}
                onClick={() => onSportAction({ type: "TIMEOUT", side: "home" })}
                className="w-full py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Clock className="w-3.5 h-3.5" />
                Call Timeout ({volleyballState.timeoutsHome} left)
              </button>
            )}
          </div>

          {/* Away Side */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-8 rounded-full shrink-0"
                  style={{ background: match.awayTeam.primaryColor }}
                />
                <div className="min-w-0">
                  <div className="font-bold text-white truncate flex items-center gap-2">
                    {match.awayTeam.name}
                    {server === "away" && (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"
                        title="Serving"
                      />
                    )}
                  </div>
                  <div className="text-xs text-slate-400">
                    Sets: <strong className="text-white">{setsAway}</strong>
                    {padelState && (
                      <span className="ml-2">
                        Games:{" "}
                        <strong className="text-sky-300">{padelState.gamesAway}</strong>
                      </span>
                    )}
                    {volleyballState && (
                      <span className="ml-2">
                        Timeouts:{" "}
                        <strong className="text-amber-300">
                          {volleyballState.timeoutsAway}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="font-display font-black text-5xl text-white tabular-nums">
                {awayPointsDisplay}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => onSportAction({ type: "POINT", side: "away" })}
              className="w-full py-4 rounded-xl font-display font-black text-xl tracking-wide text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-50"
              style={{ background: match.awayTeam.primaryColor }}
            >
              +1 POINT · {match.awayTeam.shortName}
            </button>

            {volleyballState && (
              <button
                type="button"
                disabled={busy || volleyballState.timeoutsAway <= 0}
                onClick={() => onSportAction({ type: "TIMEOUT", side: "away" })}
                className="w-full py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Clock className="w-3.5 h-3.5" />
                Call Timeout ({volleyballState.timeoutsAway} left)
              </button>
            )}
          </div>
        </div>

        {/* Completed Sets Strip & Sport Options */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold">Set History:</span>
            {setHistory.length === 0 ? (
              <span className="text-slate-500">Set 1 in progress</span>
            ) : (
              setHistory.map((s, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono font-bold text-slate-200"
                >
                  S{i + 1}: {s.home}-{s.away}
                </span>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {padelState && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSportAction({ type: "TOGGLE_GOLDEN_POINT" })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                    padelState.goldenPoint
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "bg-slate-950 border-slate-700 text-slate-300"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {padelState.goldenPoint ? "Golden Point: ON" : "Advantage Mode"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSportAction({ type: "TOGGLE_TIEBREAK" })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                    padelState.inTiebreak
                      ? "bg-sky-500/20 border-sky-400 text-sky-200"
                      : "bg-slate-950 border-slate-700 text-slate-300"
                  }`}
                >
                  Tiebreak: {padelState.inTiebreak ? "ON" : "OFF"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setAdjSetsH(String(setsHome));
                setAdjSetsA(String(setsAway));
                setAdjGamesH(String(padelState?.gamesHome ?? 0));
                setAdjGamesA(String(padelState?.gamesAway ?? 0));
                setAdjPtsH(
                  String(
                    padelState?.pointsHome ??
                      badmintonState?.pointsHome ??
                      volleyballState?.pointsHome ??
                      0
                  )
                );
                setAdjPtsA(
                  String(
                    padelState?.pointsAway ??
                      badmintonState?.pointsAway ??
                      volleyballState?.pointsAway ??
                      0
                  )
                );
                setShowAdjust(!showAdjust);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              <Sliders className="w-3.5 h-3.5" />
              Adjust
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm("Reset all sets and points to 0-0?")) {
                  onSportAction({ type: "RESET_MATCH" });
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-xs font-semibold text-slate-300 hover:text-rose-200"
            >
              <Trophy className="w-3.5 h-3.5" />
              Reset Match
            </button>
          </div>
        </div>

        {showAdjust && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-700 flex flex-wrap items-end gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Sets H</label>
              <input
                type="number"
                value={adjSetsH}
                onChange={(e) => setAdjSetsH(e.target.value)}
                className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Sets A</label>
              <input
                type="number"
                value={adjSetsA}
                onChange={(e) => setAdjSetsA(e.target.value)}
                className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            {isPadel && (
              <>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Games H</label>
                  <input
                    type="number"
                    value={adjGamesH}
                    onChange={(e) => setAdjGamesH(e.target.value)}
                    className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Games A</label>
                  <input
                    type="number"
                    value={adjGamesA}
                    onChange={(e) => setAdjGamesA(e.target.value)}
                    className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Pts H</label>
              <input
                type="number"
                value={adjPtsH}
                onChange={(e) => setAdjPtsH(e.target.value)}
                className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Pts A</label>
              <input
                type="number"
                value={adjPtsA}
                onChange={(e) => setAdjPtsA(e.target.value)}
                className="w-16 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onSportAction({
                  type: "ADJUST_STATE",
                  setsHome: Number(adjSetsH),
                  setsAway: Number(adjSetsA),
                  ...(isPadel
                    ? { gamesHome: Number(adjGamesH), gamesAway: Number(adjGamesA) }
                    : {}),
                  pointsHome: Number(adjPtsH),
                  pointsAway: Number(adjPtsA),
                });
                setShowAdjust(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Apply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
