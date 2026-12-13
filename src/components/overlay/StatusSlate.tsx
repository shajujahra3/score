"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  HydratedMatch,
  StatusSlateMode,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import { detectTextDirection } from "@/lib/bidi";
import {
  getBroadcastSurface,
  getFontClass,
  getSlateMotion,
} from "./broadcast-theme";

interface StatusSlateProps {
  match: HydratedMatch;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}

const SLATE_LABELS: Record<Exclude<StatusSlateMode, "NONE">, string> = {
  KICK_OFF: "KICK OFF",
  HALF_TIME: "HALF TIME",
  EXTRA_TIME: "EXTRA TIME",
  PENALTIES: "PENALTY SHOOTOUT",
  FULL_TIME: "FULL TIME",
};

export function StatusSlate({ match, layout, themePreset }: StatusSlateProps) {
  const mode = match.overlayState.statusSlate;
  const headerDir = detectTextDirection(match.title, match.venue);
  const fontClass = getFontClass(layout.fontFamily, headerDir === "rtl");
  const surface = getBroadcastSurface(themePreset, layout);
  const motionCfg = getSlateMotion(layout.animationStyle);

  const showPenalties =
    match.phase === "PENALTIES" ||
    match.homePenalties > 0 ||
    match.awayPenalties > 0;

  const showTournamentLogo =
    layout.tournamentLogo.showInSlates && Boolean(layout.tournamentLogo.url);

  return (
    <AnimatePresence>
      {mode !== "NONE" && (
        <motion.div
          key={`slate-${mode}-${themePreset}-${layout.animationStyle}`}
          {...motionCfg}
          className={`absolute bottom-[130px] left-1/2 -translate-x-1/2 z-30 min-w-[1000px] overflow-hidden border broadcast-glass ${fontClass} ${surface.skewClass}`}
          style={surface.panelStyle}
        >
          {/* Top Highlight Line */}
          <div
            className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
            style={{ background: surface.highlightLine }}
          />

          {/* Metallic Broadcast Sweep */}
          {surface.showSheen && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="w-1/4 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-20deg] animate-shimmer" />
            </div>
          )}

          {/* Top Bar */}
          <div
            dir={headerDir}
            className="flex items-center justify-between gap-4 px-8 py-3 border-b border-white/15"
            style={{ background: surface.headerBg }}
          >
            <div className="flex items-center gap-3 min-w-0">
              {showTournamentLogo && layout.tournamentLogo.url && (
                <img
                  src={layout.tournamentLogo.url}
                  alt="Tournament"
                  className="h-9 max-w-[90px] object-contain shrink-0"
                />
              )}
              <span
                className={`text-[16px] font-bold truncate ${
                  headerDir === "rtl"
                    ? "tracking-normal"
                    : "uppercase tracking-[0.2em]"
                }`}
                style={{
                  color:
                    themePreset === "BROADCAST_BOLD"
                      ? "#09090B"
                      : layout.textColor,
                  opacity: themePreset === "BROADCAST_BOLD" ? 0.9 : 0.85,
                }}
              >
                {match.title}
                {match.venue ? ` · ${match.venue}` : ""}
              </span>
            </div>
            <span
              className="px-4 py-1 rounded-md text-[16px] font-black uppercase tracking-[0.24em] shrink-0"
              style={surface.badgeStyle}
            >
              {SLATE_LABELS[mode]}
            </span>
          </div>

          {/* Center Scoreboard */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-8 px-10 py-8">
            {/* Home */}
            <motion.div
              initial={{ opacity: 0, x: -32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16, duration: 0.4 }}
              className="flex items-center justify-end gap-5"
            >
              <div className="text-right">
                <div
                  dir={detectTextDirection(match.homeTeam.name)}
                  className="text-[40px] font-black uppercase leading-none broadcast-text-shadow"
                >
                  {match.homeTeam.name}
                </div>
                <div className="text-[15px] font-bold uppercase tracking-[0.24em] opacity-65 mt-1">
                  {match.homeTeam.shortName}
                </div>
              </div>
              {match.homeTeam.logoUrl && (
                <img
                  src={match.homeTeam.logoUrl}
                  alt={match.homeTeam.shortName}
                  className="w-[84px] h-[84px] object-contain drop-shadow-xl"
                />
              )}
            </motion.div>

            {/* Score */}
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 20 }}
              className="flex flex-col items-center"
            >
              <div
                className="flex items-center gap-5 px-7 py-3 rounded-2xl border border-white/15"
                style={{
                  backgroundColor: `${layout.scoreBoxBgColor}E6`,
                  color: layout.scoreBoxTextColor,
                }}
              >
                <span className="text-[64px] font-black tabular-nums leading-none">
                  {match.homeScore}
                </span>
                <span className="text-[38px] font-bold opacity-35 leading-none">
                  -
                </span>
                <span className="text-[64px] font-black tabular-nums leading-none">
                  {match.awayScore}
                </span>
              </div>
              {showPenalties && (
                <div
                  className="mt-2.5 text-[18px] font-black uppercase tracking-[0.22em] tabular-nums"
                  style={{ color: layout.clockColor }}
                >
                  PENALTIES {match.homePenalties} - {match.awayPenalties}
                </div>
              )}
            </motion.div>

            {/* Away */}
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16, duration: 0.4 }}
              className="flex items-center justify-start gap-5"
            >
              {match.awayTeam.logoUrl && (
                <img
                  src={match.awayTeam.logoUrl}
                  alt={match.awayTeam.shortName}
                  className="w-[84px] h-[84px] object-contain drop-shadow-xl"
                />
              )}
              <div className="text-left">
                <div
                  dir={detectTextDirection(match.awayTeam.name)}
                  className="text-[40px] font-black uppercase leading-none broadcast-text-shadow"
                >
                  {match.awayTeam.name}
                </div>
                <div className="text-[15px] font-bold uppercase tracking-[0.24em] opacity-65 mt-1">
                  {match.awayTeam.shortName}
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
