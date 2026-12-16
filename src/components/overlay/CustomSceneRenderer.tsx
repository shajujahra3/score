"use client";

import React from "react";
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
  /** Layer z-index base for stacking scene cleanly */
  zClassName?: string;
}

export function resolveTextBinding(
  binding: TextBindingKey | undefined,
  staticText: string | undefined,
  match: HydratedMatch,
  clock: FormattedMatchTime,
  banner?: ActiveBanner | null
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
}: {
  layer: CustomLayer;
  match: HydratedMatch;
  clock: FormattedMatchTime;
  layout: TemplateLayout;
  banner?: ActiveBanner | null;
  activeSponsor?: SponsorDTO | null;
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

    return null;
  }

  // Default: Text Layer
  const value = resolveTextBinding(
    layer.binding as TextBindingKey | undefined,
    layer.staticText,
    match,
    clock,
    banner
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
  zClassName = "z-30",
}: CustomSceneRendererProps) {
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
                />
              </div>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
