"use client";

import React from "react";
import type { HydratedMatch, TemplateLayout } from "@/lib/types";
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
import { detectTextDirection } from "@/lib/bidi";

interface SetScorebugProps {
  match: HydratedMatch;
  layout: TemplateLayout;
}

export function SetScorebug({ match, layout }: SetScorebugProps) {
  const slug = match.sportSlug;
  const isPadel = slug === "padel";
  const padel = isPadel ? normalizePadelState(match.sportState) : null;
  const badminton =
    slug === "badminton" ? normalizeBadmintonState(match.sportState) : null;
  const volleyball =
    slug === "volleyball" ? normalizeVolleyballState(match.sportState) : null;

  const setsHome = padel?.setsHome ?? badminton?.setsHome ?? volleyball?.setsHome ?? 0;
  const setsAway = padel?.setsAway ?? badminton?.setsAway ?? volleyball?.setsAway ?? 0;
  const server = padel?.server ?? badminton?.server ?? volleyball?.server ?? "home";
  const setHistory =
    padel?.setHistory ?? badminton?.setHistory ?? volleyball?.setHistory ?? [];

  const pointsHome = padel
    ? formatPadelPoint(padel.pointsHome, padel.pointsAway, padel.inTiebreak, padel.goldenPoint)
    : String(badminton?.pointsHome ?? volleyball?.pointsHome ?? 0);
  const pointsAway = padel
    ? formatPadelPoint(padel.pointsAway, padel.pointsHome, padel.inTiebreak, padel.goldenPoint)
    : String(badminton?.pointsAway ?? volleyball?.pointsAway ?? 0);

  const alertBadge = padel
    ? getPadelAlertBadge(padel)
    : badminton
      ? getBadmintonAlertBadge(badminton)
      : volleyball
        ? getVolleyballAlertBadge(volleyball)
        : null;

  const posStyle: React.CSSProperties =
    layout.scorebugPosition === "top-right"
      ? { top: 40, right: 48, transform: `scale(${layout.scale})`, transformOrigin: "top right" }
      : layout.scorebugPosition === "top-center"
        ? { top: 40, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "top center" }
        : layout.scorebugPosition === "bottom-center"
          ? { bottom: 40, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "bottom center" }
          : { top: 40, left: 48, transform: `scale(${layout.scale})`, transformOrigin: "top left" };

  return (
    <div
      className="absolute z-30 pointer-events-none select-none"
      style={posStyle}
    >
      {/* Top Alert / Sport Ribbon */}
      {alertBadge && (
        <div
          className="inline-flex items-center px-3 py-0.5 text-[11px] font-black tracking-[0.18em] uppercase rounded-t-md"
          style={{
            background: layout.accentColor,
            color: "#090D16",
          }}
        >
          {alertBadge}
        </div>
      )}

      <div
        className="overflow-hidden shadow-2xl border backdrop-blur-md"
        style={{
          background: layout.surfaceColor,
          color: layout.textColor,
          borderColor: layout.borderColor,
          borderRadius: alertBadge
            ? `0 ${layout.cornerRadius}px ${layout.cornerRadius}px ${layout.cornerRadius}px`
            : `${layout.cornerRadius}px`,
        }}
      >
        {(["home", "away"] as const).map((side, idx) => {
          const team = side === "home" ? match.homeTeam : match.awayTeam;
          const isServing = server === side;
          const sets = side === "home" ? setsHome : setsAway;
          const games = padel ? (side === "home" ? padel.gamesHome : padel.gamesAway) : null;
          const pts = side === "home" ? pointsHome : pointsAway;
          const pairSub =
            padel && (side === "home" ? padel.homePairLabel : padel.awayPairLabel);

          return (
            <div
              key={side}
              className={`flex items-stretch ${idx === 0 ? "border-b border-white/10" : ""}`}
            >
              {/* Team Color Accent Bar */}
              <div
                className="w-2 shrink-0"
                style={{ background: team.primaryColor }}
              />

              {/* Logo + Name + Serve Dot */}
              <div className="flex items-center gap-2.5 px-3.5 py-2 min-w-[230px]">
                {layout.visibility.teamLogos && team.logoUrl && (
                  <img
                    src={team.logoUrl}
                    alt={team.shortName}
                    className="w-7 h-7 object-contain shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1" dir={detectTextDirection(team.name)}>
                  <div className="font-display font-black text-lg leading-tight tracking-wide truncate uppercase">
                    {team.name}
                  </div>
                  {pairSub && (
                    <div className="text-[10px] opacity-70 truncate">{pairSub}</div>
                  )}
                </div>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 transition-opacity"
                  style={{
                    background: layout.clockColor,
                    opacity: isServing ? 1 : 0,
                  }}
                />
              </div>

              {/* Completed Set Columns */}
              {setHistory.map((s, sIdx) => (
                <div
                  key={sIdx}
                  className="w-10 flex items-center justify-center font-mono font-bold text-base border-l border-white/10 opacity-75 tabular-nums"
                >
                  {side === "home" ? s.home : s.away}
                </div>
              ))}

              {/* Sets Won Column */}
              <div
                className="w-12 flex items-center justify-center font-display font-black text-xl border-l border-white/15 tabular-nums"
                style={{
                  background: "rgba(255,255,255,0.06)",
                }}
              >
                {sets}
              </div>

              {/* Padel Current Games Column */}
              {games !== null && (
                <div
                  className="w-12 flex items-center justify-center font-display font-black text-2xl border-l border-white/15 tabular-nums"
                  style={{
                    background: layout.scoreBoxBgColor,
                    color: layout.scoreBoxTextColor,
                  }}
                >
                  {games}
                </div>
              )}

              {/* Current Points Box */}
              <div
                className="w-16 flex items-center justify-center font-display font-black text-2xl border-l border-white/15 tabular-nums"
                style={{
                  background: isServing ? layout.accentColor : layout.scoreBoxBgColor,
                  color: isServing ? "#090D16" : layout.scoreBoxTextColor,
                }}
              >
                {pts}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
