"use client";

import React, { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  HydratedMatch,
  LineupEntryDTO,
  MatchEventDTO,
  SponsorDTO,
  TeamDTO,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import {
  getBroadcastSurface,
  getFontClass,
  getSlateMotion,
} from "./broadcast-theme";
import { detectTextDirection, hasRtlText } from "@/lib/bidi";

interface LineupOverlayProps {
  match: HydratedMatch;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
  footerSponsor?: SponsorDTO | null;
}

interface PlayerGoalBadge {
  id: number;
  label: string;
  isPenalty: boolean;
  isOwnGoal: boolean;
}

function formatGoalMinute(ev: MatchEventDTO): string {
  const base =
    ev.stoppageMinute > 0 ? `${ev.minute}+${ev.stoppageMinute}'` : `${ev.minute}'`;
  if (ev.eventType === "PENALTY_GOAL") return `${base} (P)`;
  if (ev.eventType === "OWN_GOAL") return `${base} (OG)`;
  return base;
}

function buildPlayerGoalsMap(
  events: MatchEventDTO[]
): Map<number, PlayerGoalBadge[]> {
  const map = new Map<number, PlayerGoalBadge[]>();
  const goalEvents = events
    .filter(
      (ev) =>
        !ev.isUndone &&
        ev.playerId !== null &&
        (ev.eventType === "GOAL" ||
          ev.eventType === "PENALTY_GOAL" ||
          ev.eventType === "OWN_GOAL")
    )
    .sort((a, b) => a.minute - b.minute || a.stoppageMinute - b.stoppageMinute || a.id - b.id);

  for (const ev of goalEvents) {
    if (!ev.playerId) continue;
    const list = map.get(ev.playerId) ?? [];
    list.push({
      id: ev.id,
      label: formatGoalMinute(ev),
      isPenalty: ev.eventType === "PENALTY_GOAL",
      isOwnGoal: ev.eventType === "OWN_GOAL",
    });
    map.set(ev.playerId, list);
  }
  return map;
}

function SoccerBallIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="2"
      />
      <polygon
        points="12,7 16,10 14.5,15 9.5,15 8,10"
        fill="currentColor"
      />
    </svg>
  );
}

function TeamLineupCard({
  team,
  entries,
  playerGoalsMap,
  layout,
  themePreset,
}: {
  team: TeamDTO;
  entries: LineupEntryDTO[];
  playerGoalsMap: Map<number, PlayerGoalBadge[]>;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const surface = getBroadcastSurface(themePreset, layout, team.primaryColor);
  const starters = entries
    .filter((e) => e.isStarter)
    .sort((a, b) => a.jerseyNumber - b.jerseyNumber);
  const bench = entries
    .filter((e) => !e.isStarter)
    .sort((a, b) => a.jerseyNumber - b.jerseyNumber);

  return (
    <div
      className="relative flex-1 overflow-hidden border broadcast-glass flex flex-col"
      style={surface.panelStyle}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b border-white/15"
        style={{
          background:
            themePreset === "BROADCAST_BOLD"
              ? surface.headerBg
              : `linear-gradient(90deg, ${team.primaryColor}D9 0%, ${team.secondaryColor}88 100%)`,
        }}
      >
        <div className="flex items-center gap-4">
          {team.logoUrl && (
            <img
              src={team.logoUrl}
              alt={team.shortName}
              className="w-14 h-14 object-contain drop-shadow-lg"
            />
          )}
          <div>
            <div
              className="text-[13px] font-black uppercase tracking-[0.25em] opacity-80"
              style={{
                color: themePreset === "BROADCAST_BOLD" ? "#09090B" : "#FFFFFF",
              }}
            >
              STARTING XI &amp; SQUAD
            </div>
            <div
              dir={detectTextDirection(team.name)}
              className={`text-[34px] font-black leading-none ${
                hasRtlText(team.name) ? "font-arabic" : "uppercase tracking-wide"
              }`}
              style={{
                color: themePreset === "BROADCAST_BOLD" ? "#09090B" : "#FFFFFF",
              }}
            >
              {team.name}
            </div>
          </div>
        </div>
        <span
          className="text-[28px] font-black tracking-[0.14em]"
          style={{
            color: themePreset === "BROADCAST_BOLD" ? "#09090B" : "#FFFFFF",
          }}
        >
          {team.shortName}
        </span>
      </div>

      {/* Starters Grid with staggered broadcast entrance */}
      <div className="px-6 py-4 grid grid-cols-1 gap-1.5">
        {starters.map((entry, idx) => {
          const goals = playerGoalsMap.get(entry.playerId) ?? [];
          const playerName = entry.player.displayName || entry.player.name;
          return (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.04 * idx, duration: 0.28 }}
              className={`flex items-center justify-between gap-2 px-3.5 py-1.5 rounded-lg border ${
                entry.isOnPitch
                  ? "bg-white/[0.06] border-white/10"
                  : "bg-white/[0.02] border-white/5 opacity-60"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-9 text-center font-black text-[22px] tabular-nums shrink-0"
                  style={{ color: layout.clockColor }}
                >
                  {entry.jerseyNumber}
                </span>
                <span className="px-2 py-0.5 rounded bg-white/10 text-[12px] font-bold uppercase tracking-wider opacity-80 w-[44px] text-center shrink-0">
                  {entry.player.position}
                </span>
                <span
                  dir={detectTextDirection(playerName)}
                  className={`text-[22px] font-bold truncate ${
                    hasRtlText(playerName)
                      ? "font-arabic"
                      : "uppercase tracking-wide"
                  }`}
                >
                  {playerName}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Goals with time badges */}
                {goals.length > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                    <SoccerBallIcon className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span className="text-[15px] font-black tabular-nums tracking-wide">
                      {goals.map((g) => g.label).join(", ")}
                    </span>
                  </div>
                )}

                {entry.yellowCards > 0 && !entry.redCard && (
                  <span className="w-3.5 h-5 rounded-[2px] bg-yellow-400 border border-yellow-100 inline-block" />
                )}
                {entry.redCard && (
                  <span className="w-3.5 h-5 rounded-[2px] bg-red-600 border border-red-100 inline-block" />
                )}
                {entry.subbedOutMinute !== null && (
                  <span className="text-[14px] font-bold text-rose-400 tabular-nums">
                    OUT {entry.subbedOutMinute}&apos;
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Substitutes */}
      {bench.length > 0 && (
        <div className="px-6 pb-4 pt-2 border-t border-white/10 bg-black/25">
          <div className="text-[12px] font-black uppercase tracking-[0.24em] opacity-65 mb-2">
            SUBSTITUTES
          </div>
          <div className="flex flex-wrap gap-2">
            {bench.map((entry) => {
              const goals = playerGoalsMap.get(entry.playerId) ?? [];
              const subName = entry.player.displayName || entry.player.name;
              return (
                <div
                  key={entry.id}
                  className={`px-3 py-1 rounded-md border text-[16px] font-bold flex items-center gap-2 ${
                    entry.isOnPitch
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                      : "bg-white/5 border-white/10"
                  }`}
                >
                  <span
                    className="font-black tabular-nums"
                    style={{ color: layout.clockColor }}
                  >
                    #{entry.jerseyNumber}
                  </span>
                  <span
                    dir={detectTextDirection(subName)}
                    className={hasRtlText(subName) ? "font-arabic" : "uppercase"}
                  >
                    {subName}
                  </span>
                  {goals.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[12px] font-black tabular-nums">
                      <SoccerBallIcon className="w-3 h-3 text-emerald-300" />
                      {goals.map((g) => g.label).join(", ")}
                    </span>
                  )}
                  {entry.subbedInMinute !== null && (
                    <span className="text-[12px] font-black text-emerald-400">
                      IN {entry.subbedInMinute}&apos;
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LineupOverlay({
  match,
  layout,
  themePreset,
  footerSponsor,
}: LineupOverlayProps) {
  const mode = match.overlayState.lineupMode;
  const fontClass = getFontClass(layout.fontFamily);
  const motionCfg = getSlateMotion(layout.animationStyle);

  const playerGoalsMap = useMemo(
    () => buildPlayerGoalsMap(match.events),
    [match.events]
  );

  const homeEntries = match.lineups.filter((l) => l.teamId === match.homeTeamId);
  const awayEntries = match.lineups.filter((l) => l.teamId === match.awayTeamId);

  return (
    <AnimatePresence>
      {mode !== "NONE" && (
        <motion.div
          key={`lineup-${mode}-${themePreset}-${layout.animationStyle}`}
          {...motionCfg}
          className={`absolute inset-x-[90px] top-[145px] bottom-[80px] z-30 flex flex-col justify-center gap-4 ${fontClass}`}
        >
          <div
            className={`flex items-stretch gap-7 ${
              mode === "BOTH" ? "w-full" : "w-[760px] mx-auto"
            }`}
          >
            {(mode === "HOME" || mode === "BOTH") && (
              <TeamLineupCard
                team={match.homeTeam}
                entries={homeEntries}
                playerGoalsMap={playerGoalsMap}
                layout={layout}
                themePreset={themePreset}
              />
            )}
            {(mode === "AWAY" || mode === "BOTH") && (
              <TeamLineupCard
                team={match.awayTeam}
                entries={awayEntries}
                playerGoalsMap={playerGoalsMap}
                layout={layout}
                themePreset={themePreset}
              />
            )}
          </div>

          {footerSponsor && (
            <div className="mx-auto px-5 py-2 rounded-xl bg-slate-950/85 border border-white/15 flex items-center gap-3 broadcast-glass">
              <span className="text-[12px] font-bold uppercase tracking-[0.22em] text-slate-400">
                PRESENTED BY
              </span>
              <img
                src={footerSponsor.logoUrl}
                alt={footerSponsor.name}
                className="h-8 object-contain"
              />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
