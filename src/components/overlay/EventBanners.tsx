"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  MapPin,
  Megaphone,
  Mic,
  Radio,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type {
  ActiveBanner,
  CardBannerData,
  CustomBannerData,
  CustomBannerKind,
  GoalBannerData,
  SponsorBannerData,
  SubstitutionBannerData,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import { detectTextDirection } from "@/lib/bidi";
import {
  getFontClass,
  getLowerThirdMotion,
  getLowerThirdSurface,
} from "./broadcast-theme";

interface EventBannersProps {
  banner: ActiveBanner | null;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}

const CUSTOM_KIND_META: Record<
  CustomBannerKind,
  {
    defaultBadge: string;
    defaultAccent: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  STADIUM: {
    defaultBadge: "LIVE VENUE",
    defaultAccent: "#38BDF8",
    icon: MapPin,
  },
  COMMENTATOR: {
    defaultBadge: "COMMENTARY",
    defaultAccent: "#A855F7",
    icon: Mic,
  },
  GUEST: {
    defaultBadge: "SPECIAL GUEST",
    defaultAccent: "#F59E0B",
    icon: UserCheck,
  },
  NEXT_MATCH: {
    defaultBadge: "UP NEXT",
    defaultAccent: "#10B981",
    icon: CalendarClock,
  },
  LIVESTREAM: {
    defaultBadge: "WATCH LIVE",
    defaultAccent: "#EF4444",
    icon: Radio,
  },
  ANNOUNCEMENT: {
    defaultBadge: "BROADCAST INFO",
    defaultAccent: "#38BDF8",
    icon: Megaphone,
  },
};

function GoalBannerView({
  banner,
  layout,
  themePreset,
}: {
  banner: GoalBannerData;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const dir = detectTextDirection(banner.scorerName, banner.teamName);
  const isRtl = dir === "rtl";
  const fontClass = getFontClass(layout.fontFamily, isRtl);
  const surface = getLowerThirdSurface(themePreset, layout, banner.teamPrimaryColor);
  const motionCfg = getLowerThirdMotion(layout.animationStyle, isRtl);

  const variantLabel =
    banner.goalVariant === "PENALTY_GOAL"
      ? "PENALTY GOAL"
      : banner.goalVariant === "OWN_GOAL"
        ? "OWN GOAL"
        : "GOAL";

  return (
    <motion.div
      key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
      dir={dir}
      {...motionCfg}
      className={`relative overflow-hidden border broadcast-glass min-w-[800px] max-w-[1080px] ${fontClass} ${surface.skewClass}`}
      style={{
        ...surface.panelStyle,
        background:
          themePreset === "CLEAN_MINIMAL"
            ? `${layout.lowerThird.bgColor}F5`
            : `linear-gradient(${isRtl ? "235deg" : "125deg"}, ${banner.teamPrimaryColor}E0 0%, ${layout.lowerThird.bgColor}F7 36%, ${layout.lowerThird.bgSecondaryColor}F7 100%)`,
      }}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {surface.showSheen && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] animate-shimmer" />
        </div>
      )}

      {/* Top Ribbon */}
      <div
        className="flex items-center justify-between px-6 py-2 border-b border-white/15"
        style={{ background: surface.headerBg }}
      >
        <motion.div
          initial={{ opacity: 0, x: isRtl ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.12, duration: 0.35 }}
          className="flex items-center gap-3"
        >
          <span
            className="px-3.5 py-0.5 rounded text-[14px] font-black tracking-[0.22em] uppercase"
            style={surface.badgeStyle}
          >
            {variantLabel}
          </span>
          <span className="text-[16px] font-bold uppercase opacity-90">
            {banner.teamName}
          </span>
        </motion.div>
        <span className="text-[22px] font-black tracking-wider tabular-nums" dir="ltr">
          {banner.minuteLabel}
        </span>
      </div>

      {/* Main Content */}
      <div className="flex items-center justify-between gap-6 px-7 py-5">
        <div className="flex items-center gap-5">
          {banner.teamLogoUrl ? (
            <motion.img
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 280, damping: 20 }}
              src={banner.teamLogoUrl}
              alt={banner.teamShortName}
              className="w-[74px] h-[74px] object-contain drop-shadow-xl shrink-0"
            />
          ) : (
            <div
              className="w-[70px] h-[70px] rounded-xl flex items-center justify-center text-2xl font-black text-white border border-white/30"
              style={{ backgroundColor: banner.teamPrimaryColor }}
            >
              {banner.teamShortName}
            </div>
          )}

          <div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.36 }}
              className="flex items-baseline gap-3"
            >
              {banner.jerseyNumber !== null &&
                banner.jerseyNumber !== undefined && (
                  <span
                    className="text-[38px] font-black leading-none tabular-nums"
                    style={{ color: layout.clockColor }}
                    dir="ltr"
                  >
                    #{banner.jerseyNumber}
                  </span>
                )}
              <span className="text-[46px] font-black uppercase leading-none broadcast-text-shadow">
                {banner.scorerName}
              </span>
            </motion.div>
            {banner.assistName && (
              <motion.div
                initial={{ opacity: 0, x: isRtl ? 12 : -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.26, duration: 0.3 }}
                className="mt-1.5 text-[18px] font-semibold uppercase"
                style={{ color: surface.subtitleColor }}
              >
                ASSIST: <span className="font-bold">{banner.assistName}</span>
              </motion.div>
            )}
          </div>
        </div>

        {/* Score Update Pill */}
        <motion.div
          dir="ltr"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 280, damping: 20 }}
          className="px-5 py-2.5 rounded-xl border border-white/15 flex items-center gap-2.5 shrink-0"
          style={{
            backgroundColor: `${layout.scoreBoxBgColor}E6`,
            color: layout.scoreBoxTextColor,
          }}
        >
          <span className="text-[38px] font-black tabular-nums leading-none">
            {banner.homeScore}
          </span>
          <span className="text-[24px] font-bold opacity-45">-</span>
          <span className="text-[38px] font-black tabular-nums leading-none">
            {banner.awayScore}
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

function CardBannerView({
  banner,
  layout,
  themePreset,
}: {
  banner: CardBannerData;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const dir = detectTextDirection(banner.playerName, banner.teamName);
  const isRtl = dir === "rtl";
  const fontClass = getFontClass(layout.fontFamily, isRtl);

  const isSecondYellow = banner.cardType === "SECOND_YELLOW_RED";
  const isRed = banner.cardType === "RED_CARD";

  const label = isSecondYellow
    ? "SECOND YELLOW / RED CARD"
    : isRed
      ? "RED CARD"
      : "YELLOW CARD";

  const accent = isRed || isSecondYellow ? "#EF4444" : "#FACC15";
  const surface = getLowerThirdSurface(themePreset, layout, accent);
  const motionCfg = getLowerThirdMotion(layout.animationStyle, isRtl);

  return (
    <motion.div
      key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
      dir={dir}
      {...motionCfg}
      className={`relative flex items-stretch overflow-hidden border broadcast-glass min-w-[700px] ${fontClass} ${surface.skewClass}`}
      style={surface.panelStyle}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {/* Card Icon Block */}
      <div
        className="w-[104px] flex items-center justify-center relative shrink-0"
        style={{
          backgroundColor: `${accent}24`,
          borderInlineEnd: `3px solid ${accent}`,
        }}
      >
        {isSecondYellow ? (
          <motion.div
            initial={{ rotate: -25, scale: 0.5 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ delay: 0.14, type: "spring", stiffness: 320, damping: 18 }}
            className="relative w-12 h-14"
          >
            <div className="absolute left-0 top-1.5 w-8 h-11 rounded-[4px] bg-yellow-400 border border-yellow-100 shadow-lg -rotate-12" />
            <div className="absolute right-0 top-0 w-8 h-11 rounded-[4px] bg-red-600 border border-red-100 shadow-lg rotate-12" />
          </motion.div>
        ) : (
          <motion.div
            initial={{ y: 24, rotate: -14, scale: 0.6 }}
            animate={{ y: 0, rotate: 0, scale: 1 }}
            transition={{ delay: 0.12, type: "spring", stiffness: 320, damping: 18 }}
            className="w-10 h-14 rounded-[5px] border-2 border-white/80 shadow-xl"
            style={{ backgroundColor: accent }}
          />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 flex items-center justify-between gap-6 px-6 py-4">
        <div className="flex items-center gap-4">
          {banner.teamLogoUrl && (
            <img
              src={banner.teamLogoUrl}
              alt={banner.teamShortName}
              className="w-14 h-14 object-contain drop-shadow-md"
            />
          )}
          <div>
            <motion.div
              initial={{ opacity: 0, x: isRtl ? 14 : -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.14, duration: 0.3 }}
              className="text-[14px] font-black uppercase tracking-[0.2em]"
              style={{ color: accent }}
            >
              {label} · {banner.teamName}
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.32 }}
              className="flex items-baseline gap-2.5 mt-0.5"
            >
              {banner.jerseyNumber !== null &&
                banner.jerseyNumber !== undefined && (
                  <span
                    className="text-[28px] font-extrabold opacity-75 tabular-nums"
                    dir="ltr"
                  >
                    #{banner.jerseyNumber}
                  </span>
                )}
              <span className="text-[36px] font-black uppercase leading-none">
                {banner.playerName}
              </span>
            </motion.div>
          </div>
        </div>

        <div
          dir="ltr"
          className="text-[28px] font-black opacity-90 tabular-nums ps-4 border-s border-white/15"
        >
          {banner.minuteLabel}
        </div>
      </div>
    </motion.div>
  );
}

function SubstitutionBannerView({
  banner,
  layout,
  themePreset,
}: {
  banner: SubstitutionBannerData;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const dir = detectTextDirection(
    banner.playerInName,
    banner.playerOutName,
    banner.teamName
  );
  const isRtl = dir === "rtl";
  const fontClass = getFontClass(layout.fontFamily, isRtl);
  const surface = getLowerThirdSurface(themePreset, layout, banner.teamPrimaryColor);
  const motionCfg = getLowerThirdMotion(layout.animationStyle, isRtl);

  return (
    <motion.div
      key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
      dir={dir}
      {...motionCfg}
      className={`relative overflow-hidden border broadcast-glass min-w-[760px] ${fontClass} ${surface.skewClass}`}
      style={surface.panelStyle}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      <div
        className="flex items-center justify-between px-6 py-2 border-b border-white/15"
        style={{
          background:
            themePreset === "BROADCAST_BOLD"
              ? surface.headerBg
              : `${banner.teamPrimaryColor}55`,
        }}
      >
        <div className="flex items-center gap-3">
          {banner.teamLogoUrl && (
            <img
              src={banner.teamLogoUrl}
              alt={banner.teamShortName}
              className="w-7 h-7 object-contain"
            />
          )}
          <span
            className="text-[15px] font-black uppercase tracking-[0.18em]"
            style={{
              color: themePreset === "BROADCAST_BOLD" ? "#09090B" : "#FFFFFF",
            }}
          >
            SUBSTITUTION · {banner.teamName}
          </span>
        </div>
        <span
          dir="ltr"
          className="text-[18px] font-black tabular-nums"
          style={{
            color: themePreset === "BROADCAST_BOLD" ? "#09090B" : "#FFFFFF",
          }}
        >
          {banner.minuteLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 divide-x divide-white/15">
        {/* IN */}
        <motion.div
          initial={{ opacity: 0, x: isRtl ? 24 : -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.14, duration: 0.35 }}
          className="flex items-center gap-4 px-6 py-4 bg-emerald-500/12"
        >
          <div className="w-11 h-11 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-lg">
            <ArrowUpRight className="w-7 h-7 stroke-[3]" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-black uppercase tracking-[0.2em] text-emerald-400">
              ON PITCH (IN)
            </div>
            <div className="flex items-baseline gap-2 truncate">
              {banner.playerInNumber !== null &&
                banner.playerInNumber !== undefined && (
                  <span className="text-[24px] font-black text-emerald-300 tabular-nums" dir="ltr">
                    #{banner.playerInNumber}
                  </span>
                )}
              <span className="text-[28px] font-extrabold uppercase truncate">
                {banner.playerInName}
              </span>
            </div>
          </div>
        </motion.div>

        {/* OUT */}
        <motion.div
          initial={{ opacity: 0, x: isRtl ? -24 : 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="flex items-center gap-4 px-6 py-4 bg-rose-500/10"
        >
          <div className="w-11 h-11 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-lg">
            <ArrowDownLeft className="w-7 h-7 stroke-[3]" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-black uppercase tracking-[0.2em] text-rose-400">
              OFF PITCH (OUT)
            </div>
            <div className="flex items-baseline gap-2 truncate">
              {banner.playerOutNumber !== null &&
                banner.playerOutNumber !== undefined && (
                  <span className="text-[24px] font-black text-rose-300 tabular-nums" dir="ltr">
                    #{banner.playerOutNumber}
                  </span>
                )}
              <span className="text-[28px] font-extrabold uppercase opacity-85 truncate">
                {banner.playerOutName}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function CustomBannerView({
  banner,
  layout,
  themePreset,
}: {
  banner: CustomBannerData;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const kind: CustomBannerKind = banner.kind ?? "ANNOUNCEMENT";
  const meta = CUSTOM_KIND_META[kind] ?? CUSTOM_KIND_META.ANNOUNCEMENT;
  const Icon = meta.icon;
  const dir = detectTextDirection(banner.title, banner.subtitle, banner.badge);
  const isRtl = dir === "rtl";
  const fontClass = getFontClass(layout.fontFamily, isRtl);

  const accent =
    banner.accentColor || layout.lowerThird.borderColor || layout.accentColor || meta.defaultAccent;
  const badgeText = banner.badge || meta.defaultBadge;
  const surface = getLowerThirdSurface(themePreset, layout, accent);
  const motionCfg = getLowerThirdMotion(layout.animationStyle, isRtl);

  return (
    <motion.div
      key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
      dir={dir}
      {...motionCfg}
      className={`relative overflow-hidden border broadcast-glass min-w-[720px] max-w-[1160px] flex items-stretch ${fontClass} ${surface.skewClass}`}
      style={surface.panelStyle}
    >
      {/* Top Broadcast Light Strip */}
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {/* Specular Broadcast Sweep */}
      {surface.showSheen && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="w-1/4 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-20deg] animate-shimmer" />
        </div>
      )}

      {/* Animated Vertical Accent Slam Bar (automatically mirrors in RTL via dir) */}
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: 0.08, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-2.5 shrink-0 origin-bottom"
        style={{ backgroundColor: accent }}
      />

      {/* Category Icon Pill */}
      <div
        className="w-[88px] flex items-center justify-center shrink-0 border-e border-white/10"
        style={{ backgroundColor: `${accent}22` }}
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.14, type: "spring", stiffness: 300, damping: 20 }}
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg border border-white/20"
          style={{
            backgroundColor: accent,
            color: layout.lowerThird.badgeTextColor || "#090D16",
          }}
        >
          <Icon className="w-6 h-6 stroke-[2.5]" />
        </motion.div>
      </div>

      {/* Main Title & Subtitle Stack */}
      <div className="flex-1 px-7 py-4 flex flex-col justify-center min-w-0 text-start">
        <motion.div
          initial={{ opacity: 0, x: isRtl ? 18 : -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.14, duration: 0.32 }}
          className="flex items-center gap-2.5 mb-1"
        >
          <span
            className={`inline-flex items-center gap-2 px-3 py-0.5 rounded text-[13px] font-black ${
              isRtl ? "tracking-normal" : "uppercase tracking-[0.24em]"
            }`}
            style={{
              backgroundColor: layout.lowerThird.badgeBgColor,
              color: layout.lowerThird.badgeTextColor,
            }}
          >
            {kind === "LIVESTREAM" && (
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
            )}
            {badgeText}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.36 }}
          className={`text-[38px] font-black leading-tight broadcast-text-shadow truncate ${
            isRtl ? "tracking-normal" : "uppercase tracking-wide"
          }`}
        >
          {banner.title}
        </motion.div>

        {banner.subtitle && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.34 }}
            className="mt-0.5 text-[20px] font-semibold truncate"
            style={{ color: surface.subtitleColor }}
          >
            {banner.subtitle}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

function SponsorBannerView({
  banner,
  layout,
  themePreset,
}: {
  banner: SponsorBannerData;
  layout: TemplateLayout;
  themePreset: ThemePresetType;
}) {
  const dir = detectTextDirection(banner.tagline, banner.sponsorName, banner.badge);
  const isRtl = dir === "rtl";
  const fontClass = getFontClass(layout.fontFamily, isRtl);
  const accent = banner.accentColor || layout.lowerThird.borderColor || layout.accentColor;
  const surface = getLowerThirdSurface(themePreset, layout, accent);
  const motionCfg = getLowerThirdMotion(layout.animationStyle, isRtl);

  if (banner.bannerMode === "FULL_IMAGE") {
    return (
      <motion.div
        key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
        {...motionCfg}
        className="relative overflow-hidden border broadcast-glass shadow-[0_24px_65px_rgba(0,0,0,0.65)] max-w-[1280px]"
        style={{
          borderRadius: `${layout.cornerRadius + 4}px`,
          borderColor: `${accent}88`,
          backgroundColor: `${layout.lowerThird.bgColor}E6`,
        }}
      >
        <img
          src={banner.logoUrl}
          alt={banner.sponsorName}
          className="max-h-[160px] max-w-[1240px] object-contain block"
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      key={`${banner.id}-${themePreset}-${layout.animationStyle}`}
      dir={dir}
      {...motionCfg}
      className={`relative overflow-hidden border broadcast-glass min-w-[760px] max-w-[1180px] flex items-stretch ${fontClass} ${surface.skewClass}`}
      style={surface.panelStyle}
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] pointer-events-none"
        style={{ background: surface.highlightLine }}
      />

      {surface.showSheen && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="w-1/4 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-20deg] animate-shimmer" />
        </div>
      )}

      <div
        className="w-2.5 shrink-0"
        style={{ backgroundColor: accent }}
      />

      {/* Sponsor Artwork */}
      <div className="px-7 py-4 flex items-center justify-center bg-white/[0.06] border-e border-white/15 shrink-0">
        <img
          src={banner.logoUrl}
          alt={banner.sponsorName}
          className="h-[74px] max-w-[260px] object-contain drop-shadow-lg"
        />
      </div>

      {/* Sponsor Copy */}
      <div className="flex-1 px-7 py-4 flex flex-col justify-center min-w-0 text-start">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded text-[13px] font-black ${
              isRtl ? "tracking-normal" : "uppercase tracking-[0.22em]"
            }`}
            style={{
              backgroundColor: layout.lowerThird.badgeBgColor,
              color: layout.lowerThird.badgeTextColor,
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {banner.badge || "OFFICIAL SPONSOR"}
          </span>
        </div>
        <div
          className={`text-[34px] font-black leading-tight truncate ${
            isRtl ? "tracking-normal" : "uppercase tracking-wide"
          }`}
        >
          {banner.sponsorName}
        </div>
        {banner.tagline && (
          <div
            className="text-[19px] font-semibold truncate mt-0.5"
            style={{ color: surface.subtitleColor }}
          >
            {banner.tagline}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function EventBanners({ banner, layout, themePreset }: EventBannersProps) {
  return (
    <div className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <AnimatePresence mode="wait">
        {banner?.type === "GOAL" && (
          <GoalBannerView
            key={banner.id}
            banner={banner}
            layout={layout}
            themePreset={themePreset}
          />
        )}
        {banner?.type === "CARD" && (
          <CardBannerView
            key={banner.id}
            banner={banner}
            layout={layout}
            themePreset={themePreset}
          />
        )}
        {banner?.type === "SUBSTITUTION" && (
          <SubstitutionBannerView
            key={banner.id}
            banner={banner}
            layout={layout}
            themePreset={themePreset}
          />
        )}
        {banner?.type === "CUSTOM" && (
          <CustomBannerView
            key={banner.id}
            banner={banner}
            layout={layout}
            themePreset={themePreset}
          />
        )}
        {banner?.type === "SPONSOR_BANNER" && (
          <SponsorBannerView
            key={banner.id}
            banner={banner}
            layout={layout}
            themePreset={themePreset}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
