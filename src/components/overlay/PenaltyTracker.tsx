"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import type {
  HydratedMatch,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import { buildShootoutSummary } from "@/sports/soccer";
import {
  getBroadcastSurface,
  getFontClass,
  getLowerThirdMotion,
} from "./broadcast-theme";

interface PenaltyTrackerProps {
  match: HydratedMatch;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}

function KickDot({ result }: { result?: "SCORED" | "MISSED" | "SAVED" }) {
  if (!result) {
    return (
      <div className="w-8 h-8 rounded-full border-2 border-white/25 bg-white/5 flex items-center justify-center" />
    );
  }
  if (result === "SCORED") {
    return (
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-8 h-8 rounded-full bg-emerald-500 border-2 border-emerald-200 flex items-center justify-center text-slate-950 shadow-md"
      >
        <Check className="w-5 h-5 stroke-[3.5]" />
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="w-8 h-8 rounded-full bg-rose-600 border-2 border-rose-200 flex items-center justify-center text-white shadow-md"
    >
      <X className="w-5 h-5 stroke-[3.5]" />
    </motion.div>
  );
}

export function PenaltyTracker({
  match,
  layout,
  themePreset,
}: PenaltyTrackerProps) {
  const shouldShow =
    layout.visibility.penalties &&
    (match.phase === "PENALTIES" || match.overlayState.showPenaltyTracker);

  if (!shouldShow) return null;

  const fontClass = getFontClass(layout.fontFamily);
  const surface = getBroadcastSurface(themePreset, layout);
  const motionCfg = getLowerThirdMotion(layout.animationStyle);

  const summary = buildShootoutSummary(
    match.homeTeamId,
    match.awayTeamId,
    match.penaltyKicks
  );

  const rounds = Array.from({ length: summary.totalRounds }, (_, i) => i + 1);

  return (
    <motion.div
      key={`pen-${themePreset}-${layout.animationStyle}`}
      {...motionCfg}
      className={`absolute bottom-[64px] left-[54px] z-30 overflow-hidden border broadcast-glass min-w-[540px] ${fontClass} ${surface.skewClass}`}
      style={surface.panelStyle}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-2 border-b border-white/15"
        style={{ background: surface.headerBg }}
      >
        <span
          className="text-[15px] font-black uppercase tracking-[0.24em]"
          style={{
            color:
              themePreset === "BROADCAST_BOLD" ? "#09090B" : layout.clockColor,
          }}
        >
          PENALTY SHOOTOUT
        </span>
        {summary.isSuddenDeath && (
          <span className="px-2.5 py-0.5 rounded bg-rose-600 text-white text-[12px] font-black uppercase tracking-[0.2em]">
            SUDDEN DEATH
          </span>
        )}
      </div>

      {/* Rows */}
      <div className="divide-y divide-white/10">
        {/* Home Row */}
        <div className="flex items-center justify-between gap-6 px-5 py-3">
          <div className="flex items-center gap-3 min-w-[130px]">
            <div
              className="w-2 h-8 rounded-full"
              style={{ backgroundColor: match.homeTeam.primaryColor }}
            />
            {match.homeTeam.logoUrl && (
              <img
                src={match.homeTeam.logoUrl}
                alt={match.homeTeam.shortName}
                className="w-8 h-8 object-contain"
              />
            )}
            <span className="text-[24px] font-extrabold uppercase tracking-wider">
              {match.homeTeam.shortName}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {rounds.map((r) => {
              const kick = summary.homeKicks.find((k) => k.roundNumber === r);
              return <KickDot key={`h-${r}`} result={kick?.result} />;
            })}
          </div>

          <div className="text-[32px] font-black tabular-nums min-w-[34px] text-right">
            {match.homePenalties}
          </div>
        </div>

        {/* Away Row */}
        <div className="flex items-center justify-between gap-6 px-5 py-3">
          <div className="flex items-center gap-3 min-w-[130px]">
            <div
              className="w-2 h-8 rounded-full"
              style={{ backgroundColor: match.awayTeam.primaryColor }}
            />
            {match.awayTeam.logoUrl && (
              <img
                src={match.awayTeam.logoUrl}
                alt={match.awayTeam.shortName}
                className="w-8 h-8 object-contain"
              />
            )}
            <span className="text-[24px] font-extrabold uppercase tracking-wider">
              {match.awayTeam.shortName}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {rounds.map((r) => {
              const kick = summary.awayKicks.find((k) => k.roundNumber === r);
              return <KickDot key={`a-${r}`} result={kick?.result} />;
            })}
          </div>

          <div className="text-[32px] font-black tabular-nums min-w-[34px] text-right">
            {match.awayPenalties}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
