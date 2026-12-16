"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  ActiveBanner,
  HydratedMatch,
  SponsorDTO,
  TemplateLayout,
} from "@/lib/types";
import type {
  CustomLayer,
  CustomSceneId,
  DynamicColorBinding,
  LogoBindingKey,
  TextBindingKey,
  WidgetBindingKey,
} from "@/lib/custom-layers";
import type { FormattedMatchTime } from "@/sports/types";
import { detectTextDirection, hasRtlText } from "@/lib/bidi";
import {
  computeCricketCRR,
  computeCricketRRR,
  formatCricketOvers,
  getCricketTargetSummary,
  normalizeCricketState,
} from "@/sports/cricket";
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
import {
  computeLiveBasketballClocks,
  normalizeBasketballState,
} from "@/sports/basketball";
import { getFontClass, getLowerThirdMotion, getSlateMotion } from "./broadcast-theme";

interface CustomSceneRendererProps {
  sceneId: CustomSceneId;
  layers: CustomLayer[];
  visible: boolean;
  match: HydratedMatch;
  clock: FormattedMatchTime;
  layout: TemplateLayout;
  banner?: ActiveBanner | null;
  activeSponsor?: SponsorDTO | null;
  serverTimeOffsetMs?: number;
  /** Layer z-index base for stacking scene cleanly */
  zClassName?: string;
}

export function resolveTextBinding(
  binding: TextBindingKey | undefined,
  staticText: string | undefined,
  match: HydratedMatch,
  clock: FormattedMatchTime,
  banner?: ActiveBanner | null,
  nowMs?: number
): string {
  switch (binding) {
    case "static":
      return staticText ?? "";
    case "home_score":
      return String(match.homeScore);
    case "away_score":
      return String(match.awayScore);
    case "home_name":
      return match.homeTeam.name;
    case "home_short":
      return match.homeTeam.shortName;
    case "away_name":
      return match.awayTeam.name;
    case "away_short":
      return match.awayTeam.shortName;
    case "clock":
      return clock.displayClock;
    case "stoppage":
      return clock.stoppageBadge || "";
    case "phase_label":
      return match.phase.replace(/_/g, " ");
    case "phase_short":
      return clock.phaseShortLabel;
    case "home_penalties":
      return String(match.homePenalties);
    case "away_penalties":
      return String(match.awayPenalties);
    case "home_red_cards":
      return match.homeRedCards > 0 ? String(match.homeRedCards) : "";
    case "away_red_cards":
      return match.awayRedCards > 0 ? String(match.awayRedCards) : "";
    case "match_title":
      return match.title || "";
    case "venue":
      return match.venue || "";
    case "event_badge": {
      if (!banner) return "";
      if (banner.type === "GOAL") {
        return banner.goalVariant === "PENALTY_GOAL"
          ? "PENALTY GOAL!"
          : banner.goalVariant === "OWN_GOAL"
            ? "OWN GOAL"
            : "GOAL!";
      }
      if (banner.type === "CARD") {
        return banner.cardType === "YELLOW_CARD"
          ? "YELLOW CARD"
          : banner.cardType === "SECOND_YELLOW_RED"
            ? "2ND YELLOW · RED"
            : "RED CARD";
      }
      if (banner.type === "SUBSTITUTION") return "SUBSTITUTION";
      if (banner.type === "CUSTOM") return banner.badge || banner.kind || "INFO";
      if (banner.type === "SPONSOR_BANNER") return banner.badge || "OFFICIAL PARTNER";
      return "";
    }
    case "event_title": {
      if (!banner) return "";
      if (banner.type === "GOAL") return banner.scorerName;
      if (banner.type === "CARD") return banner.playerName;
      if (banner.type === "SUBSTITUTION") return `IN: ${banner.playerInName}`;
      if (banner.type === "CUSTOM") return banner.title;
      if (banner.type === "SPONSOR_BANNER") return banner.sponsorName;
      return "";
    }
    case "event_subtitle": {
      if (!banner) return "";
      if (banner.type === "GOAL") {
        return banner.assistName ? `Assist: ${banner.assistName}` : banner.teamName;
      }
      if (banner.type === "CARD") return banner.teamName;
      if (banner.type === "SUBSTITUTION") return `OUT: ${banner.playerOutName}`;
      if (banner.type === "CUSTOM") return banner.subtitle || "";
      if (banner.type === "SPONSOR_BANNER") return banner.tagline || "";
      return "";
    }
    case "event_minute": {
      if (!banner) return "";
      if ("minuteLabel" in banner) return banner.minuteLabel || "";
      return "";
    }
    case "event_jersey": {
      if (!banner) return "";
      if ((banner.type === "GOAL" || banner.type === "CARD") && banner.jerseyNumber != null) {
        return `#${banner.jerseyNumber}`;
      }
      return "";
    }
    case "event_team_name": {
      if (!banner) return "";
      if ("teamName" in banner) return banner.teamName;
      return "";
    }
    case "sub_in_name":
      return banner?.type === "SUBSTITUTION" ? banner.playerInName : "";
    case "sub_in_number":
      return banner?.type === "SUBSTITUTION" && banner.playerInNumber != null
        ? `#${banner.playerInNumber}`
        : "";
    case "sub_out_name":
      return banner?.type === "SUBSTITUTION" ? banner.playerOutName : "";
    case "sub_out_number":
      return banner?.type === "SUBSTITUTION" && banner.playerOutNumber != null
        ? `#${banner.playerOutNumber}`
        : "";
    // Cricket live bindings
    case "cricket_batting_short": {
      const c = normalizeCricketState(match.sportState);
      return c.battingSide === "home" ? match.homeTeam.shortName : match.awayTeam.shortName;
    }
    case "cricket_bowling_short": {
      const c = normalizeCricketState(match.sportState);
      return c.battingSide === "home" ? match.awayTeam.shortName : match.homeTeam.shortName;
    }
    case "cricket_innings_label": {
      const c = normalizeCricketState(match.sportState);
      return c.innings === 1 ? "1ST INNINGS" : "2ND INNINGS";
    }
    case "cricket_partnership": {
      const c = normalizeCricketState(match.sportState);
      return `P'SHIP ${c.partnershipRuns} (${c.partnershipBalls})`;
    }
    case "cricket_score_wickets": {
      const c = normalizeCricketState(match.sportState);
      return `${c.runs}/${c.wickets}`;
    }
    case "cricket_overs": {
      const c = normalizeCricketState(match.sportState);
      return `${formatCricketOvers(c.legalBalls)} (${c.oversPerInnings})`;
    }
    case "cricket_crr": {
      const c = normalizeCricketState(match.sportState);
      return `CRR ${computeCricketCRR(c.runs, c.legalBalls)}`;
    }
    case "cricket_rrr": {
      const c = normalizeCricketState(match.sportState);
      const rrr = computeCricketRRR(c.runs, c.target, c.legalBalls, c.oversPerInnings);
      return rrr ? `RRR ${rrr}` : "";
    }
    case "cricket_target": {
      const c = normalizeCricketState(match.sportState);
      const batShort = c.battingSide === "home" ? match.homeTeam.shortName : match.awayTeam.shortName;
      return getCricketTargetSummary(c, batShort) || `CRR ${computeCricketCRR(c.runs, c.legalBalls)}`;
    }
    case "cricket_striker": {
      const c = normalizeCricketState(match.sportState);
      return `${c.striker.name}* ${c.striker.runs}(${c.striker.balls})`;
    }
    case "cricket_non_striker": {
      const c = normalizeCricketState(match.sportState);
      return `${c.nonStriker.name} ${c.nonStriker.runs}(${c.nonStriker.balls})`;
    }
    case "cricket_bowler": {
      const c = normalizeCricketState(match.sportState);
      return `${c.bowler.name} ${c.bowler.wickets}-${c.bowler.runs} (${formatCricketOvers(c.bowler.legalBalls)})`;
    }
    case "cricket_over_balls": {
      const c = normalizeCricketState(match.sportState);
      return c.currentOverBalls.slice(-6).join("  ") || "NEW OVER";
    }
    // Padel / Badminton / Volleyball bindings
    case "sets_home": {
      const st = (match.sportState || {}) as Record<string, unknown>;
      return String(st.setsHome ?? match.homeScore ?? 0);
    }
    case "sets_away": {
      const st = (match.sportState || {}) as Record<string, unknown>;
      return String(st.setsAway ?? match.awayScore ?? 0);
    }
    case "games_home": {
      const p = normalizePadelState(match.sportState);
      return String(p.gamesHome);
    }
    case "games_away": {
      const p = normalizePadelState(match.sportState);
      return String(p.gamesAway);
    }
    case "points_home": {
      if (match.sportSlug === "padel") {
        const p = normalizePadelState(match.sportState);
        return formatPadelPoint(p.pointsHome, p.pointsAway, p.inTiebreak, p.goldenPoint);
      }
      const st = (match.sportState || {}) as Record<string, unknown>;
      return String(st.pointsHome ?? 0);
    }
    case "points_away": {
      if (match.sportSlug === "padel") {
        const p = normalizePadelState(match.sportState);
        return formatPadelPoint(p.pointsAway, p.pointsHome, p.inTiebreak, p.goldenPoint);
      }
      const st = (match.sportState || {}) as Record<string, unknown>;
      return String(st.pointsAway ?? 0);
    }
    case "server_label": {
      const st = (match.sportState || {}) as Record<string, unknown>;
      return st.server === "away"
        ? `SERVE: ${match.awayTeam.shortName}`
        : `SERVE: ${match.homeTeam.shortName}`;
    }
    case "set_history": {
      const st = (match.sportState || {}) as { setHistory?: Array<{ home: number; away: number }> };
      return Array.isArray(st.setHistory)
        ? st.setHistory.map((s) => `${s.home}-${s.away}`).join(" | ")
        : "";
    }
    case "sport_alert_badge": {
      if (match.sportSlug === "padel") return getPadelAlertBadge(normalizePadelState(match.sportState)) || "";
      if (match.sportSlug === "badminton") return getBadmintonAlertBadge(normalizeBadmintonState(match.sportState)) || "";
      if (match.sportSlug === "volleyball") return getVolleyballAlertBadge(normalizeVolleyballState(match.sportState)) || "";
      return "";
    }
    case "volleyball_timeouts_home": {
      const v = normalizeVolleyballState(match.sportState);
      return `TO ${v.timeoutsHome}`;
    }
    case "volleyball_timeouts_away": {
      const v = normalizeVolleyballState(match.sportState);
      return `TO ${v.timeoutsAway}`;
    }
    // Basketball bindings
    case "bball_quarter": {
      const b = normalizeBasketballState(match.sportState);
      return computeLiveBasketballClocks(b, nowMs).quarterLabel;
    }
    case "bball_clock": {
      const b = normalizeBasketballState(match.sportState);
      return computeLiveBasketballClocks(b, nowMs).gameClockDisplay;
    }
    case "shot_clock": {
      const b = normalizeBasketballState(match.sportState);
      return computeLiveBasketballClocks(b, nowMs).shotClockDisplay;
    }
    case "fouls_home": {
      const b = normalizeBasketballState(match.sportState);
      return `FLS ${b.foulsHome}`;
    }
    case "fouls_away": {
      const b = normalizeBasketballState(match.sportState);
      return `FLS ${b.foulsAway}`;
    }
    case "bonus_home": {
      const b = normalizeBasketballState(match.sportState);
      return b.foulsHome >= b.bonusThreshold ? "BONUS" : "";
    }
    case "bonus_away": {
      const b = normalizeBasketballState(match.sportState);
      return b.foulsAway >= b.bonusThreshold ? "BONUS" : "";
    }
    case "timeouts_home": {
      const b = normalizeBasketballState(match.sportState);
      return `TO ${b.timeoutsHome}`;
    }
    case "timeouts_away": {
      const b = normalizeBasketballState(match.sportState);
      return `TO ${b.timeoutsAway}`;
    }
    case "bball_possession_label": {
      const b = normalizeBasketballState(match.sportState);
      return b.possession === "away"
        ? `POSS: ${match.awayTeam.shortName}`
        : `POSS: ${match.homeTeam.shortName}`;
    }
    default:
      return staticText ?? "";
  }
}

export function resolveLogoBinding(
  binding: LogoBindingKey | undefined,
  match: HydratedMatch,
  layout: TemplateLayout,
  banner?: ActiveBanner | null,
  activeSponsor?: SponsorDTO | null
): string | null {
  switch (binding) {
    case "home_logo":
      return match.homeTeam.logoUrl;
    case "away_logo":
      return match.awayTeam.logoUrl;
    case "event_team_logo":
      if (banner && "teamLogoUrl" in banner) return banner.teamLogoUrl;
      return match.homeTeam.logoUrl;
    case "tournament_logo":
      return layout.tournamentLogo?.url ?? null;
    case "channel_logo":
      return layout.channelLogo?.url ?? null;
    case "sponsor_logo":
      if (banner?.type === "SPONSOR_BANNER") return banner.logoUrl;
      return activeSponsor?.logoUrl ?? match.sponsors.find((s) => s.isActive)?.logoUrl ?? null;
    default:
      return null;
  }
}

export function resolveDynamicColor(
  colorBinding: DynamicColorBinding | undefined,
  fallback: string | undefined,
  match: HydratedMatch,
  banner?: ActiveBanner | null
): string | undefined {
  switch (colorBinding) {
    case "home_primary":
      return match.homeTeam.primaryColor;
    case "home_secondary":
      return match.homeTeam.secondaryColor;
    case "away_primary":
      return match.awayTeam.primaryColor;
    case "away_secondary":
      return match.awayTeam.secondaryColor;
    case "event_team_primary":
      if (banner && "teamPrimaryColor" in banner) return banner.teamPrimaryColor;
      return match.homeTeam.primaryColor;
    case "custom":
    default:
      return fallback;
  }
}

export function CustomLayerView({
  layer,
  match,
  clock,
  layout,
  banner,
  activeSponsor,
  nowMs,
}: {
  layer: CustomLayer;
  match: HydratedMatch;
  clock: FormattedMatchTime;
  layout: TemplateLayout;
  banner?: ActiveBanner | null;
  activeSponsor?: SponsorDTO | null;
  nowMs?: number;
}) {
  if (!layer.visible) return null;

  const resolvedBg = resolveDynamicColor(
    layer.colorBinding,
    layer.bgColor,
    match,
    banner
  );

  if (layer.type === "shape") {
    return (
      <div
        className="w-full h-full"
        style={{
          background: resolvedBg || "rgba(11, 17, 32, 0.9)",
          borderRadius: `${layer.borderRadius ?? 0}px`,
          border:
            layer.borderWidth && layer.borderWidth > 0
              ? `${layer.borderWidth}px solid ${layer.borderColor || "#38BDF8"}`
              : undefined,
        }}
      />
    );
  }

  if (layer.type === "image") {
    if (!layer.imageUrl) {
      return (
        <div
          className="w-full h-full border border-dashed border-white/25 bg-white/5 flex items-center justify-center text-[18px] font-bold text-white/50"
          style={{ borderRadius: `${layer.borderRadius ?? 0}px` }}
        >
          PNG IMAGE LAYER
        </div>
      );
    }
    return (
      <img
        src={layer.imageUrl}
        alt={layer.name}
        draggable={false}
        className="w-full h-full pointer-events-none select-none"
        style={{
          objectFit: layer.objectFit || "contain",
          borderRadius: `${layer.borderRadius ?? 0}px`,
        }}
      />
    );
  }

  if (layer.type === "logo") {
    const src = resolveLogoBinding(
      layer.binding as LogoBindingKey | undefined,
      match,
      layout,
      banner,
      activeSponsor
    );
    if (!src) {
      if (layer.hideWhenEmpty) return null;
      return null;
    }
    return (
      <div
        className="w-full h-full flex items-center justify-center overflow-hidden"
        style={{
          background: resolvedBg || "transparent",
          borderRadius: `${layer.borderRadius ?? 0}px`,
          border:
            layer.borderWidth && layer.borderWidth > 0
              ? `${layer.borderWidth}px solid ${layer.borderColor || "#38BDF8"}`
              : undefined,
        }}
      >
        <img
          src={src}
          alt={layer.name}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow"
        />
      </div>
    );
  }

  if (layer.type === "widget") {
    const wBind = layer.binding as WidgetBindingKey | undefined;
    if (wBind === "home_penalty_dots" || wBind === "away_penalty_dots") {
      const teamId =
        wBind === "home_penalty_dots" ? match.homeTeamId : match.awayTeamId;
      const kicks = match.penaltyKicks
        .filter((k) => k.teamId === teamId)
        .sort((a, b) => a.roundNumber - b.roundNumber);
      const slots = Math.max(5, kicks.length);
      return (
        <div className="w-full h-full flex items-center gap-2.5 px-1">
          {Array.from({ length: slots }).map((_, idx) => {
            const kick = kicks[idx];
            const isScored = kick?.result === "SCORED";
            const isMissed = kick && kick.result !== "SCORED";
            return (
              <span
                key={idx}
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[16px] font-black ${
                  isScored
                    ? "bg-emerald-500 border-emerald-200 text-slate-950"
                    : isMissed
                      ? "bg-rose-600 border-rose-200 text-white"
                      : "bg-white/10 border-white/25 text-transparent"
                }`}
              >
                {isScored ? "✓" : isMissed ? "✕" : "•"}
              </span>
            );
          })}
        </div>
      );
    }

    if (wBind === "home_red_card_pips" || wBind === "away_red_card_pips") {
      const count =
        wBind === "home_red_card_pips" ? match.homeRedCards : match.awayRedCards;
      if (count <= 0) return null;
      return (
        <div className="w-full h-full flex items-center gap-1.5">
          {Array.from({ length: count }).map((_, idx) => (
            <span
              key={idx}
              className="w-3.5 h-5 rounded-[2px] bg-red-600 border border-red-200 shadow"
            />
          ))}
        </div>
      );
    }

    // Cricket Colored Over Balls Widget
    if (wBind === "cricket_over_dots") {
      const c = normalizeCricketState(match.sportState);
      const balls = c.currentOverBalls.slice(-6);
      return (
        <div className="w-full h-full flex items-center gap-2 px-1">
          {balls.length === 0 ? (
            <span className="text-[16px] font-bold uppercase tracking-wider text-slate-400">
              NEW OVER
            </span>
          ) : (
            balls.map((ball, idx) => {
              const isWicket = ball.includes("W") && !ball.includes("WD");
              const isSix = ball === "6";
              const isFour = ball === "4";
              const isExtra = ball.includes("WD") || ball.includes("NB");
              const cls = isWicket
                ? "bg-rose-600 border-rose-300 text-white"
                : isSix
                  ? "bg-amber-400 border-amber-200 text-slate-950"
                  : isFour
                    ? "bg-sky-500 border-sky-200 text-slate-950"
                    : isExtra
                      ? "bg-orange-500/30 border-orange-400 text-orange-200"
                      : ball === "0"
                        ? "bg-slate-800 border-slate-600 text-slate-400"
                        : "bg-slate-700 border-slate-400 text-white";
              return (
                <span
                  key={idx}
                  className={`min-w-[32px] h-[32px] px-1.5 rounded-full border-2 flex items-center justify-center text-[15px] font-black shadow ${cls}`}
                >
                  {ball}
                </span>
              );
            })
          )}
        </div>
      );
    }

    // Padel / Badminton / Volleyball Serve Indicator Dot
    if (wBind === "serve_indicator_home" || wBind === "serve_indicator_away") {
      const st = (match.sportState || {}) as Record<string, unknown>;
      const server = st.server === "away" ? "away" : "home";
      const isActive =
        (wBind === "serve_indicator_home" && server === "home") ||
        (wBind === "serve_indicator_away" && server === "away");
      if (!isActive) return null;
      return (
        <div className="w-full h-full flex items-center justify-center">
          <span className="w-4 h-4 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.95)] border-2 border-amber-100" />
        </div>
      );
    }

    // Basketball Foul Pips (+ red BONUS glow)
    if (wBind === "bball_foul_pips_home" || wBind === "bball_foul_pips_away") {
      const b = normalizeBasketballState(match.sportState);
      const fouls = wBind === "bball_foul_pips_home" ? b.foulsHome : b.foulsAway;
      const inBonus = fouls >= b.bonusThreshold;
      const slots = Math.max(5, b.bonusThreshold);
      return (
        <div className="w-full h-full flex items-center gap-1.5">
          {Array.from({ length: slots }).map((_, idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border ${
                idx < fouls
                  ? inBonus
                    ? "bg-rose-500 border-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.85)]"
                    : "bg-amber-400 border-amber-100"
                  : "bg-white/10 border-white/25"
              }`}
            />
          ))}
          {inBonus && (
            <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[11px] font-black tracking-wider">
              BONUS
            </span>
          )}
        </div>
      );
    }

    // Basketball Timeout Bars
    if (wBind === "bball_timeout_pips_home" || wBind === "bball_timeout_pips_away") {
      const b = normalizeBasketballState(match.sportState);
      const left = wBind === "bball_timeout_pips_home" ? b.timeoutsHome : b.timeoutsAway;
      const total = Math.max(left, 5);
      return (
        <div className="w-full h-full flex items-center gap-1.5">
          {Array.from({ length: total }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2.5 flex-1 max-w-[24px] rounded-full ${
                idx < left ? "bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.6)]" : "bg-white/15"
              }`}
            />
          ))}
        </div>
      );
    }

    // Basketball Possession Arrow
    if (wBind === "bball_possession_arrow") {
      const b = normalizeBasketballState(match.sportState);
      const isHome = b.possession !== "away";
      return (
        <div className="w-full h-full flex items-center justify-center gap-2 font-black text-[20px]">
          <span className={isHome ? "text-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]" : "text-white/15"}>
            ◀
          </span>
          <span className="text-[11px] uppercase tracking-widest text-slate-400">POSS</span>
          <span className={!isHome ? "text-amber-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]" : "text-white/15"}>
            ▶
          </span>
        </div>
      );
    }

    return null;
  }

  // Default: Text Layer
  const value = resolveTextBinding(
    layer.binding as TextBindingKey | undefined,
    layer.staticText,
    match,
    clock,
    banner,
    nowMs
  );

  if (layer.hideWhenEmpty && !value.trim()) {
    return null;
  }

  const isRtl = hasRtlText(value);
  const dir = detectTextDirection(value);
  const fontClass = isRtl
    ? "font-arabic"
    : getFontClass(layer.fontFamily || layout.fontFamily);

  const justify =
    layer.textAlign === "left"
      ? "justify-start text-left"
      : layer.textAlign === "right"
        ? "justify-end text-right"
        : "justify-center text-center";

  return (
    <div
      dir={dir}
      className={`w-full h-full flex items-center px-2 overflow-hidden leading-none tabular-nums ${fontClass} ${justify}`}
      style={{
        fontSize: `${layer.fontSize ?? 32}px`,
        fontWeight: layer.fontWeight ?? 800,
        color: layer.color || "#FFFFFF",
        letterSpacing:
          !isRtl && layer.letterSpacing ? `${layer.letterSpacing}px` : undefined,
        textTransform: !isRtl && layer.uppercase ? "uppercase" : undefined,
        textShadow: layer.textShadow
          ? "0 2px 10px rgba(0, 0, 0, 0.65)"
          : undefined,
        background: resolvedBg || "transparent",
        borderRadius: `${layer.borderRadius ?? 0}px`,
        border:
          layer.borderWidth && layer.borderWidth > 0
            ? `${layer.borderWidth}px solid ${layer.borderColor || "#38BDF8"}`
            : undefined,
      }}
    >
      <span className="truncate">{value}</span>
    </div>
  );
}

export function CustomSceneRenderer({
  sceneId,
  layers,
  visible,
  match,
  clock,
  layout,
  banner,
  activeSponsor,
  serverTimeOffsetMs = 0,
  zClassName = "z-30",
}: CustomSceneRendererProps) {
  const [tickNow, setTickNow] = useState(() => Date.now());

  // Tick smoothly at 100ms when rendering a live custom Basketball scene with a running countdown or shot clock
  const bballRunning =
    match.sportSlug === "basketball" &&
    Boolean(
      (match.sportState as Record<string, unknown> | undefined)?.gameClockRunning ||
        (match.sportState as Record<string, unknown> | undefined)?.shotClockRunning
    );

  useEffect(() => {
    if (!visible || !bballRunning) return;
    const id = setInterval(() => setTickNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [visible, bballRunning]);

  const syncedNowMs = tickNow + serverTimeOffsetMs;
  const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const isSlate =
    sceneId === "kickoff" ||
    sceneId === "halftime" ||
    sceneId === "fulltime" ||
    sceneId === "extratime";
  const motionCfg = isSlate
    ? getSlateMotion(layout.animationStyle)
    : getLowerThirdMotion(layout.animationStyle, false);

  return (
    <AnimatePresence>
      {visible && sortedLayers.length > 0 && (
        <motion.div
          key={`custom-scene-${sceneId}-${banner?.id ?? "static"}`}
          {...motionCfg}
          className={`absolute inset-0 pointer-events-none ${zClassName}`}
        >
          {sortedLayers.map((layer) => {
            if (!layer.visible) return null;
            return (
              <div
                key={layer.id}
                className="absolute"
                style={{
                  left: `${layer.x}px`,
                  top: `${layer.y}px`,
                  width: `${layer.width}px`,
                  height: `${layer.height}px`,
                  opacity: Math.max(0, Math.min(1, layer.opacity)),
                  transform: layer.rotation
                    ? `rotate(${layer.rotation}deg)`
                    : undefined,
                  zIndex: layer.zIndex,
                }}
              >
                <CustomLayerView
                  layer={layer}
                  match={match}
                  clock={clock}
                  layout={layout}
                  banner={banner}
                  activeSponsor={activeSponsor}
                  nowMs={syncedNowMs}
                />
              </div>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
