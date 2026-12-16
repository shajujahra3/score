"use client";

import React from "react";
import type { HydratedMatch, TemplateLayout } from "@/lib/types";
import {
  computeCricketCRR,
  computeCricketRRR,
  formatCricketOvers,
  getCricketTargetSummary,
  normalizeCricketState,
} from "@/sports/cricket";
import { detectTextDirection } from "@/lib/bidi";

interface CricketScorebugProps {
  match: HydratedMatch;
  layout: TemplateLayout;
}

export function CricketScorebug({ match, layout }: CricketScorebugProps) {
  const state = normalizeCricketState(match.sportState);
  const battingTeam =
    state.battingSide === "home" ? match.homeTeam : match.awayTeam;
  const bowlingTeam =
    state.battingSide === "home" ? match.awayTeam : match.homeTeam;

  const overs = formatCricketOvers(state.legalBalls);
  const crr = computeCricketCRR(state.runs, state.legalBalls);
  const rrr = computeCricketRRR(
    state.runs,
    state.target,
    state.legalBalls,
    state.oversPerInnings
  );
  const targetLine = getCricketTargetSummary(state, battingTeam.shortName);
  const isBottom = layout.scorebugPosition === "bottom-center";

  const posStyle: React.CSSProperties = isBottom
    ? { bottom: 36, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "bottom center" }
    : layout.scorebugPosition === "top-right"
      ? { top: 36, right: 44, transform: `scale(${layout.scale})`, transformOrigin: "top right" }
      : layout.scorebugPosition === "top-center"
        ? { top: 36, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "top center" }
        : { bottom: 36, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "bottom center" };

  return (
    <div
      className="absolute z-30 pointer-events-none select-none"
      style={posStyle}
    >
      <div
        className="flex items-stretch overflow-hidden shadow-2xl border backdrop-blur-md"
        style={{
          background: layout.surfaceColor,
          color: layout.textColor,
          borderColor: layout.borderColor,
          borderRadius: `${layout.cornerRadius}px`,
          minWidth: 1120,
        }}
      >
        {/* Batting Team Accent & Main Score */}
        <div
          className="flex items-center gap-3 px-4 py-2.5 shrink-0"
          style={{
            background: `linear-gradient(135deg, ${battingTeam.primaryColor}, ${battingTeam.secondaryColor || "#0F172A"})`,
            color: battingTeam.textColor || "#FFFFFF",
          }}
        >
          {layout.visibility.teamLogos && battingTeam.logoUrl && (
            <img
              src={battingTeam.logoUrl}
              alt={battingTeam.shortName}
              className="w-10 h-10 object-contain drop-shadow"
            />
          )}
          <div dir={detectTextDirection(battingTeam.name)}>
            <div className="text-[11px] font-bold uppercase tracking-widest opacity-85">
              {battingTeam.shortName} v {bowlingTeam.shortName}
            </div>
            <div className="flex items-baseline gap-2.5 leading-none mt-0.5">
              <span className="font-display font-black text-4xl tracking-tight tabular-nums">
                {state.runs}/{state.wickets}
              </span>
              <span
                className="font-mono text-lg font-extrabold tabular-nums"
                style={{ color: layout.clockColor }}
              >
                {overs}
                <span className="text-xs opacity-75 ml-0.5">
                  /{state.oversPerInnings}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Batters Crease Panel */}
        <div className="flex flex-col justify-center px-5 py-2 border-r border-white/10 min-w-[280px] gap-1">
          <div className="flex items-center justify-between gap-4 text-sm font-bold">
            <span className="truncate flex items-center gap-1.5" dir={detectTextDirection(state.striker.name)}>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: layout.accentColor }}
              />
              {state.striker.name}*
            </span>
            <span className="font-mono tabular-nums shrink-0">
              <span className="text-base font-black">{state.striker.runs}</span>
              <span className="text-xs opacity-70 ml-1">({state.striker.balls})</span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm opacity-80">
            <span className="truncate pl-3.5" dir={detectTextDirection(state.nonStriker.name)}>
              {state.nonStriker.name}
            </span>
            <span className="font-mono tabular-nums shrink-0">
              <span className="font-bold">{state.nonStriker.runs}</span>
              <span className="text-xs opacity-70 ml-1">({state.nonStriker.balls})</span>
            </span>
          </div>
        </div>

        {/* Run Rate / Target Info */}
        <div className="flex flex-col justify-center px-4 py-2 border-r border-white/10 min-w-[190px]">
          <div className="flex items-center gap-3 text-xs font-mono font-bold">
            <span>
              <span className="opacity-65">CRR </span>
              {crr}
            </span>
            {rrr && (
              <span style={{ color: layout.clockColor }}>
                <span className="opacity-75">RRR </span>
                {rrr}
              </span>
            )}
          </div>
          <div className="text-xs font-bold mt-1 truncate" style={{ color: layout.accentColor }}>
            {targetLine ||
              (state.innings === 1
                ? `1ST INNINGS · P'SHIP ${state.partnershipRuns}(${state.partnershipBalls})`
                : `TARGET ${state.target ?? "-"}`)}
          </div>
        </div>

        {/* Bowler & Current Over Tracker */}
        <div className="flex-1 flex flex-col justify-center px-4 py-2 gap-1.5">
          <div className="flex items-center justify-between gap-3 text-xs font-bold">
            <span className="truncate uppercase tracking-wide" dir={detectTextDirection(state.bowler.name)}>
              {state.bowler.name}
            </span>
            <span className="font-mono tabular-nums shrink-0" style={{ color: layout.clockColor }}>
              {state.bowler.wickets}-{state.bowler.runs} ({formatCricketOvers(state.bowler.legalBalls)})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {state.currentOverBalls.slice(-6).map((b, idx) => (
              <span
                key={`${b}-${idx}`}
                className="min-w-6 h-6 px-1.5 rounded-full flex items-center justify-center text-[11px] font-black font-mono"
                style={{
                  background:
                    b.includes("W") && !b.includes("WD")
                      ? "#EF4444"
                      : b === "6"
                        ? "#F59E0B"
                        : b === "4"
                          ? layout.accentColor
                          : "rgba(255,255,255,0.14)",
                  color: b === "6" || b === "4" ? "#090D16" : "#FFFFFF",
                }}
              >
                {b}
              </span>
            ))}
            {state.currentOverBalls.length === 0 && (
              <span className="text-[11px] opacity-55 uppercase tracking-wider font-semibold">
                {match.title}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
