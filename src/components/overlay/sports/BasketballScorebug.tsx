"use client";

import React, { useEffect, useState } from "react";
import type { HydratedMatch, TemplateLayout } from "@/lib/types";
import {
  computeLiveBasketballClocks,
  normalizeBasketballState,
} from "@/sports/basketball";

interface BasketballScorebugProps {
  match: HydratedMatch;
  layout: TemplateLayout;
  serverTimeOffsetMs?: number;
}

export function BasketballScorebug({
  match,
  layout,
  serverTimeOffsetMs = 0,
}: BasketballScorebugProps) {
  const state = normalizeBasketballState(match.sportState);
  const [nowMs, setNowMs] = useState(() => Date.now() + serverTimeOffsetMs);

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now() + serverTimeOffsetMs);
    }, 100);
    return () => clearInterval(id);
  }, [serverTimeOffsetMs]);

  const clocks = computeLiveBasketballClocks(state, nowMs);
  const homeBonus = state.foulsHome >= state.bonusThreshold;
  const awayBonus = state.foulsAway >= state.bonusThreshold;

  const posStyle: React.CSSProperties =
    layout.scorebugPosition === "top-right"
      ? { top: 36, right: 44, transform: `scale(${layout.scale})`, transformOrigin: "top right" }
      : layout.scorebugPosition === "top-center"
        ? { top: 36, left: "50%", transform: `translateX(-50%) scale(${layout.scale})`, transformOrigin: "top center" }
        : layout.scorebugPosition === "top-left"
          ? { top: 36, left: 44, transform: `scale(${layout.scale})`, transformOrigin: "top left" }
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
        }}
      >
        {/* Home Team */}
        <div
          className="flex items-center gap-3 px-4 py-2"
          style={{
            borderLeft: `6px solid ${match.homeTeam.primaryColor}`,
          }}
        >
          {layout.visibility.teamLogos && match.homeTeam.logoUrl && (
            <img
              src={match.homeTeam.logoUrl}
              alt={match.homeTeam.shortName}
              className="w-9 h-9 object-contain"
            />
          )}
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-black text-2xl tracking-wider uppercase leading-none">
                {match.homeTeam.shortName}
              </span>
              {state.possession === "home" && (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: layout.accentColor }}
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold uppercase tracking-wider opacity-80">
              <span>FLS {state.foulsHome}</span>
              {homeBonus && (
                <span className="px-1 rounded bg-red-500 text-white font-black">
                  BONUS
                </span>
              )}
            </div>
          </div>
          <div
            className="px-3.5 py-1 rounded-md font-display font-black text-4xl tabular-nums leading-none"
            style={{
              background: layout.scoreBoxBgColor,
              color: layout.scoreBoxTextColor,
            }}
          >
            {state.scoreHome}
          </div>
        </div>

        {/* Center Quarter + Game Clock + Shot Clock */}
        <div className="flex items-center gap-3 px-4 py-2 border-x border-white/15 bg-black/35">
          <div className="text-center">
            <div
              className="text-[11px] font-black tracking-widest uppercase"
              style={{ color: layout.accentColor }}
            >
              {clocks.quarterLabel}
            </div>
            <div
              className="font-mono font-black text-2xl tabular-nums leading-none mt-0.5"
              style={{ color: layout.clockColor }}
            >
              {clocks.gameClockDisplay}
            </div>
          </div>

          <div
            className="w-12 h-11 rounded-md flex flex-col items-center justify-center font-mono font-black leading-none"
            style={{
              background:
                clocks.shotClockTenths <= 50
                  ? "#EF4444"
                  : "rgba(255,255,255,0.12)",
              color: "#FFFFFF",
            }}
          >
            <span className="text-[8px] uppercase tracking-wider opacity-75">
              SHOT
            </span>
            <span className="text-xl tabular-nums">{clocks.shotClockDisplay}</span>
          </div>
        </div>

        {/* Away Team */}
        <div
          className="flex items-center gap-3 px-4 py-2"
          style={{
            borderRight: `6px solid ${match.awayTeam.primaryColor}`,
          }}
        >
          <div
            className="px-3.5 py-1 rounded-md font-display font-black text-4xl tabular-nums leading-none"
            style={{
              background: layout.scoreBoxBgColor,
              color: layout.scoreBoxTextColor,
            }}
          >
            {state.scoreAway}
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              {state.possession === "away" && (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: layout.accentColor }}
                />
              )}
              <span className="font-display font-black text-2xl tracking-wider uppercase leading-none">
                {match.awayTeam.shortName}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] font-bold uppercase tracking-wider opacity-80">
              {awayBonus && (
                <span className="px-1 rounded bg-red-500 text-white font-black">
                  BONUS
                </span>
              )}
              <span>FLS {state.foulsAway}</span>
            </div>
          </div>
          {layout.visibility.teamLogos && match.awayTeam.logoUrl && (
            <img
              src={match.awayTeam.logoUrl}
              alt={match.awayTeam.shortName}
              className="w-9 h-9 object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}
