"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  HydratedMatch,
  SponsorDTO,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import type { FormattedMatchTime } from "@/sports/types";
import { detectTextDirection } from "@/lib/bidi";
import {
  getBroadcastSurface,
  getFontClass,
  getScorebugMotion,
} from "./broadcast-theme";

interface ScorebugProps {
  match: HydratedMatch;
  clock: FormattedMatchTime;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
  visible?: boolean;
  cornerSponsor?: SponsorDTO | null;
}

function TeamCrest({
  logoUrl,
  shortName,
  primaryColor,
  size = 36,
}: {
  logoUrl: string | null;
  shortName: string;
  primaryColor: string;
  size?: number;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={shortName}
        width={size}
        height={size}
        className="object-contain drop-shadow-md shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="rounded-md flex items-center justify-center font-display font-bold text-xs tracking-wider text-white shadow-inner shrink-0 border border-white/25"
      style={{
        width: size,
        height: size,
        backgroundColor: primaryColor,
      }}
    >
      {shortName.slice(0, 3)}
    </div>
  );
}

function RedCardPips({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <div className="flex items-center gap-1 ml-1">
      {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
        <span
          key={i}
          className="inline-block w-2.5 h-3.5 rounded-[2px] bg-red-600 border border-red-200/80 shadow-sm"
        />
      ))}
    </div>
  );
}

export function Scorebug({
  match,
  clock,
  layout,
  themePreset,
  visible = true,
  cornerSponsor,
}: ScorebugProps) {
  const titleDir = detectTextDirection(match.title);
  const fontClass = getFontClass(layout.fontFamily, false);
  const titleFontClass = getFontClass(layout.fontFamily, titleDir === "rtl");
  const surface = getBroadcastSurface(themePreset, layout);
  const motionCfg = getScorebugMotion(layout.animationStyle);

  const posClasses: Record<TemplateLayout["scorebugPosition"], string> = {
    "top-left": "top-[42px] left-[54px] items-start",
    "top-center": "top-[42px] left-1/2 items-center",
    "top-right": "top-[42px] right-[54px] items-end",
    "bottom-center": "bottom-[52px] left-1/2 items-center",
  };

  const showPenScore =
    layout.visibility.penalties &&
    (match.phase === "PENALTIES" ||
      match.homePenalties > 0 ||
      match.awayPenalties > 0);

  const showInlineTournament =
    layout.tournamentLogo.enabled &&
    layout.tournamentLogo.showInlineScorebug &&
    Boolean(layout.tournamentLogo.url);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`scorebug-${themePreset}-${layout.animationStyle}`}
          {...motionCfg}
          className={`absolute z-30 flex flex-col gap-2 ${posClasses[layout.scorebugPosition]} ${fontClass}`}
          style={{
            transform:
              layout.scorebugPosition === "top-center" ||
              layout.scorebugPosition === "bottom-center"
                ? `translateX(-50%) scale(${layout.scale})`
                : `scale(${layout.scale})`,
            transformOrigin:
              layout.scorebugPosition === "top-right"
                ? "top right"
                : layout.scorebugPosition === "top-center"
                  ? "top center"
                  : layout.scorebugPosition === "bottom-center"
                    ? "bottom center"
                    : "top left",
          }}
        >
          {/* Main Scorebug Row */}
          <div className="flex items-stretch">
            <div
              className={`broadcast-glass relative flex items-stretch overflow-hidden border ${surface.skewClass}`}
              style={{
                ...surface.panelStyle,
                borderRadius: `${layout.cornerRadius}px`,
              }}
            >
              {/* Top Accent Specular Line */}
              <div
                className="absolute top-0 inset-x-0 h-[2px] pointer-events-none"
                style={{ background: surface.highlightLine }}
              />

              {/* Optional Inline Tournament Logo Badge */}
              {showInlineTournament && layout.tournamentLogo.url && (
                <div className="flex items-center justify-center px-3 border-r border-white/15 bg-black/25">
                  <img
                    src={layout.tournamentLogo.url}
                    alt="Tournament"
                    className="h-[36px] max-w-[72px] object-contain"
                  />
                </div>
              )}

              {/* Clock Block */}
              {layout.visibility.clock && (
                <div
                  className="flex items-center justify-center px-4 min-w-[116px] border-r border-white/15 relative"
                  style={{
                    background:
                      themePreset === "BROADCAST_BOLD"
                        ? layout.accentColor
                        : "rgba(255,255,255,0.06)",
                  }}
                >
                  <div className="flex flex-col items-center leading-none">
                    <span
                      className="text-[28px] font-extrabold tracking-wider tabular-nums"
                      style={{
                        color:
                          themePreset === "BROADCAST_BOLD"
                            ? "#09090B"
                            : layout.clockColor,
                      }}
                    >
                      {clock.displayClock}
                    </span>
                    {match.phase !== "FIRST_HALF" &&
                      match.phase !== "SECOND_HALF" &&
                      match.phase !== "PRE_MATCH" && (
                        <span
                          className="text-[11px] font-bold uppercase tracking-[0.18em] mt-0.5 opacity-80"
                          style={{
                            color:
                              themePreset === "BROADCAST_BOLD"
                                ? "#09090B"
                                : layout.textColor,
                          }}
                        >
                          {clock.phaseShortLabel}
                        </span>
                      )}
                  </div>
                </div>
              )}

              {/* Home Team */}
              <div className="flex items-center gap-2.5 pl-3.5 pr-3 py-2 relative">
                <div
                  className="w-2 self-stretch rounded-full shrink-0"
                  style={{ backgroundColor: match.homeTeam.primaryColor }}
                />
                {layout.visibility.teamLogos && (
                  <TeamCrest
                    logoUrl={match.homeTeam.logoUrl}
                    shortName={match.homeTeam.shortName}
                    primaryColor={match.homeTeam.primaryColor}
                    size={36}
                  />
                )}
                <div className="flex items-center">
                  <span
                    dir={detectTextDirection(match.homeTeam.shortName)}
                    className="text-[27px] font-extrabold tracking-[0.06em] uppercase leading-none"
                  >
                    {match.homeTeam.shortName}
                  </span>
                  {layout.visibility.redCards && (
                    <RedCardPips count={match.homeRedCards} />
                  )}
                </div>
              </div>

              {/* Score Pill */}
              <div
                className="flex items-center gap-2 px-4 py-1.5 border-x border-white/15"
                style={{
                  backgroundColor: `${layout.scoreBoxBgColor}E8`,
                  color: layout.scoreBoxTextColor,
                }}
              >
                <motion.span
                  key={`h-${match.homeScore}`}
                  initial={{ scale: 1.45, y: -6, opacity: 0.3 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 20 }}
                  className="text-[36px] font-black leading-none tabular-nums min-w-[26px] text-center"
                >
                  {match.homeScore}
                </motion.span>
                <span className="text-[24px] font-bold opacity-45 leading-none">
                  -
                </span>
                <motion.span
                  key={`a-${match.awayScore}`}
                  initial={{ scale: 1.45, y: -6, opacity: 0.3 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 20 }}
                  className="text-[36px] font-black leading-none tabular-nums min-w-[26px] text-center"
                >
                  {match.awayScore}
                </motion.span>
              </div>

              {/* Away Team */}
              <div className="flex items-center gap-2.5 pl-3 pr-3.5 py-2 relative">
                <div className="flex items-center">
                  {layout.visibility.redCards && (
                    <RedCardPips count={match.awayRedCards} />
                  )}
                  <span
                    dir={detectTextDirection(match.awayTeam.shortName)}
                    className="text-[27px] font-extrabold tracking-[0.06em] uppercase leading-none ml-1"
                  >
                    {match.awayTeam.shortName}
                  </span>
                </div>
                {layout.visibility.teamLogos && (
                  <TeamCrest
                    logoUrl={match.awayTeam.logoUrl}
                    shortName={match.awayTeam.shortName}
                    primaryColor={match.awayTeam.primaryColor}
                    size={36}
                  />
                )}
                <div
                  className="w-2 self-stretch rounded-full shrink-0"
                  style={{ backgroundColor: match.awayTeam.primaryColor }}
                />
              </div>

              {/* Penalty Score Inline Mini-Pill */}
              {showPenScore && (
                <div
                  className="flex items-center gap-1.5 px-3 border-l border-white/15 bg-amber-500/20"
                  style={{ color: "#FDE047" }}
                >
                  <span className="text-[12px] font-bold uppercase tracking-widest opacity-85">
                    PEN
                  </span>
                  <span className="text-[22px] font-black tabular-nums">
                    {match.homePenalties}-{match.awayPenalties}
                  </span>
                </div>
              )}
            </div>

            {/* Stoppage Time Extension Pill */}
            {layout.visibility.stoppage && clock.stoppageBadge && (
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="ml-2 px-3.5 flex items-center justify-center font-extrabold text-[22px] tracking-wide text-white shadow-lg border border-white/25 tabular-nums"
                style={{
                  backgroundColor: layout.stoppageColor,
                  borderRadius: `${Math.max(4, layout.cornerRadius - 2)}px`,
                }}
              >
                {clock.stoppageBadge}
              </motion.div>
            )}

            {/* Inline Corner Sponsor Bug */}
            {cornerSponsor && (
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                className="ml-2.5 px-3 py-1.5 flex items-center bg-slate-950/80 broadcast-glass border border-white/15 shadow-lg"
                style={{
                  borderRadius: `${Math.max(4, layout.cornerRadius - 2)}px`,
                }}
              >
                <img
                  src={cornerSponsor.logoUrl}
                  alt={cornerSponsor.name}
                  className="h-[34px] max-w-[140px] object-contain"
                />
              </motion.div>
            )}
          </div>

          {/* Subtle Match Title Sub-ribbon (Auto LTR/RTL) */}
          {layout.visibility.matchTitle && match.title && (
            <motion.div
              dir={titleDir}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.35 }}
              className={`px-3.5 py-0.5 text-[13px] font-bold uppercase ${
                titleDir === "rtl" ? "tracking-normal" : "tracking-[0.2em]"
              } broadcast-glass border ${titleFontClass}`}
              style={{
                background: `${layout.surfaceColor}BF`,
                borderColor: `${layout.borderColor || layout.accentColor}44`,
                color: layout.textColor,
                borderRadius: `${Math.max(3, layout.cornerRadius - 4)}px`,
              }}
            >
              {match.title}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
