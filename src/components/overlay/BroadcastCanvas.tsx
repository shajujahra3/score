"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import {
  DEFAULT_TEMPLATE_LAYOUT,
  normalizeTemplateLayout,
  type ActiveBanner,
  type HydratedMatch,
  type StatusSlateMode,
  type TemplateLayout,
  type ThemePresetType,
} from "@/lib/types";
import type { CustomSceneId } from "@/lib/custom-layers";
import { useSyncedClock } from "@/hooks/useSyncedClock";
import { Scorebug } from "./Scorebug";
import { EventBanners } from "./EventBanners";
import { PenaltyTracker } from "./PenaltyTracker";
import { LineupOverlay } from "./LineupOverlay";
import { StatusSlate } from "./StatusSlate";
import { SponsorStrip } from "./SponsorStrip";
import {
  BackgroundImageLayer,
  BrandingLogosLayer,
} from "./BrandingOverlays";
import { CustomSceneRenderer } from "./CustomSceneRenderer";
import { CricketScorebug } from "./sports/CricketScorebug";
import { SetScorebug } from "./sports/SetScorebug";
import { BasketballScorebug } from "./sports/BasketballScorebug";

interface BroadcastCanvasProps {
  match: HydratedMatch;
  serverTimeOffsetMs?: number;
  bgParam?: string | null;
  scaleParam?: number | null;
  layoutOverride?: TemplateLayout;
  themePresetOverride?: ThemePresetType;
  bannerOverride?: ActiveBanner | null;
  /** Disable auto-expiring timed banners (useful for template editor previews) */
  persistBanners?: boolean;
  /** Fit inside parent container instead of full viewport */
  contained?: boolean;
}

function resolveBackgroundStyle(
  bgParam: string | null | undefined,
  match: HydratedMatch,
  layout: TemplateLayout
): React.CSSProperties {
  if (bgParam) {
    const raw = bgParam.trim();
    const lower = raw.toLowerCase();
    if (lower === "transparent") return { background: "transparent" };
    if (lower === "green" || lower === "chroma") return { background: "#00FF00" };
    if (lower === "black") return { background: "#000000" };
    if (lower.startsWith("hex:")) {
      const hex = raw.slice(4).replace(/[^0-9a-fA-F]/g, "");
      if (hex.length === 3 || hex.length === 6) {
        return { background: `#${hex}` };
      }
    }
    if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
      return { background: raw.startsWith("#") ? raw : `#${raw}` };
    }
    if (lower.startsWith("gradient:")) {
      return { background: raw.slice(9) };
    }
  }

  const override = match.overlayState.backgroundOverride;
  if (override) {
    if (override.mode === "transparent") return { background: "transparent" };
    if (override.mode === "green") return { background: "#00FF00" };
    if (override.mode === "black") return { background: "#000000" };
    if (override.mode === "solid") {
      return { background: override.color || "#00FF00" };
    }
    if (override.mode === "gradient") {
      return {
        background:
          override.gradient ||
          "linear-gradient(135deg, #020617 0%, #0F172A 55%, #1E293B 100%)",
      };
    }
  }

  if (layout.backgroundMode === "green") return { background: "#00FF00" };
  if (layout.backgroundMode === "black") return { background: "#000000" };
  if (layout.backgroundMode === "solid") {
    return { background: layout.backgroundColor || "#0F172A" };
  }
  if (layout.backgroundMode === "gradient") {
    return { background: layout.backgroundGradient };
  }
  return { background: "transparent" };
}

function mapSlateToSceneId(slate: StatusSlateMode): CustomSceneId | null {
  switch (slate) {
    case "KICK_OFF":
      return "kickoff";
    case "HALF_TIME":
      return "halftime";
    case "FULL_TIME":
      return "fulltime";
    case "EXTRA_TIME":
      return "extratime";
    case "PENALTIES":
      return "penalties";
    default:
      return null;
  }
}

function mapBannerToSceneId(banner: ActiveBanner | null): CustomSceneId | null {
  if (!banner) return null;
  switch (banner.type) {
    case "GOAL":
      return "goal";
    case "CARD":
      return "card";
    case "SUBSTITUTION":
      return "substitution";
    case "CUSTOM":
      return "custom";
    case "SPONSOR_BANNER":
      return "sponsor";
    default:
      return null;
  }
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function BroadcastCanvas({
  match,
  serverTimeOffsetMs = 0,
  bgParam,
  scaleParam,
  layoutOverride,
  themePresetOverride,
  bannerOverride,
  persistBanners = false,
  contained = false,
}: BroadcastCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [nowTick, setNowTick] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFsHint, setShowFsHint] = useState(false);

  useEffect(() => {
    setNowTick(Date.now());
  }, []);

  useEffect(() => {
    if (contained) return;
    const doc = document as FullscreenDoc;
    const onFsChange = () => {
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [contained]);

  const toggleOverlayFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    const doc = document as FullscreenDoc;
    const activeFs = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (!activeFs) {
      // Request fullscreen on containerRef so bg=black / bg=green fills 100% cleanly
      const target = (containerRef.current || document.documentElement) as FullscreenEl;
      if (target.requestFullscreen) {
        target.requestFullscreen().catch(() => {
          (document.documentElement as FullscreenEl).requestFullscreen?.().catch(() => {});
        });
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
    } else if (doc.exitFullscreen) {
      doc.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    }
  }, []);

  // Headless fullscreen keyboard shortcut on Overlay page (Press F on EN or AR keyboard, or Alt+Enter)
  useEffect(() => {
    if (contained) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isFKey =
        (e.code === "KeyF" || e.key.toLowerCase() === "f") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey;
      const isAltEnter = e.altKey && e.key === "Enter";
      if (isFKey || isAltEnter) {
        e.preventDefault();
        toggleOverlayFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contained, toggleOverlayFullscreen]);

  const handleMouseMove = useCallback(() => {
    if (contained) return;
    setShowFsHint(true);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => setShowFsHint(false), 2400);
  }, [contained]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  const layout = useMemo<TemplateLayout>(() => {
    const base = normalizeTemplateLayout(
      layoutOverride ?? match.template?.layoutJson ?? DEFAULT_TEMPLATE_LAYOUT
    );
    if (
      scaleParam &&
      Number.isFinite(scaleParam) &&
      scaleParam > 0.25 &&
      scaleParam <= 2.5
    ) {
      return { ...base, scale: scaleParam };
    }
    return base;
  }, [layoutOverride, match.template?.layoutJson, scaleParam]);

  const themePreset: ThemePresetType =
    themePresetOverride ?? match.template?.themePreset ?? "FIFA_MODERN";

  const clock = useSyncedClock(match, serverTimeOffsetMs);

  // Measure container so 1920x1080 scales crisply to OBS 1080p, 4K, fullscreen, or preview box
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const sx = rect.width / 1920;
        const sy = rect.height / 1080;
        setFitScale(Math.min(sx, sy));
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    document.addEventListener("fullscreenchange", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      document.removeEventListener("fullscreenchange", update);
    };
  }, []);

  // Auto-hide timed banners cleanly after durationMs (unless pinned / durationMs === 0)
  const rawBanner =
    bannerOverride !== undefined ? bannerOverride : match.overlayState.activeBanner;

  const isPinnedBanner =
    (rawBanner?.type === "CUSTOM" || rawBanner?.type === "SPONSOR_BANNER") &&
    (rawBanner.pinned || rawBanner.durationMs === 0);

  useEffect(() => {
    if (persistBanners || !rawBanner || isPinnedBanner) return;
    const triggeredMs = new Date(rawBanner.triggeredAt).getTime();
    if (Number.isNaN(triggeredMs)) return;
    const remaining =
      triggeredMs + rawBanner.durationMs - (Date.now() + serverTimeOffsetMs);
    if (remaining <= 0) {
      setNowTick(Date.now());
      return;
    }
    const timer = setTimeout(() => {
      setNowTick(Date.now());
    }, remaining + 80);
    return () => clearTimeout(timer);
  }, [rawBanner, persistBanners, isPinnedBanner, serverTimeOffsetMs]);

  const activeBanner = useMemo(() => {
    if (!rawBanner) return null;
    if (persistBanners || isPinnedBanner || nowTick === 0) return rawBanner;
    const triggeredMs = new Date(rawBanner.triggeredAt).getTime();
    if (Number.isNaN(triggeredMs)) return rawBanner;
    const syncedNow = nowTick + serverTimeOffsetMs;
    if (syncedNow > triggeredMs + rawBanner.durationMs) {
      return null;
    }
    return rawBanner;
  }, [rawBanner, persistBanners, isPinnedBanner, nowTick, serverTimeOffsetMs]);

  // Scorebug visibility override (Clean Feed toggle)
  const scorebugVisible =
    match.overlayState.showScorebugOverride !== null &&
    match.overlayState.showScorebugOverride !== undefined
      ? match.overlayState.showScorebugOverride
      : layout.visibility.scorebug;

  // Respect explicit sponsor selection and Studio overrides cleanly
  const effectiveSponsors = useMemo(() => {
    const active = match.sponsors.filter((s) => s.isActive);
    const assigned = layout.sponsorSettings.assignedSponsorIds;
    if (assigned && assigned.length > 0) {
      return active.filter((s) => assigned.includes(s.id));
    }
    return active;
  }, [match.sponsors, layout.sponsorSettings.assignedSponsorIds]);

  const sponsorBugAllowed =
    match.overlayState.showSponsorBugOverride !== null &&
    match.overlayState.showSponsorBugOverride !== undefined
      ? match.overlayState.showSponsorBugOverride
      : layout.visibility.sponsorBug && layout.sponsorSettings.showCornerBug;

  const cornerSponsor = sponsorBugAllowed
    ? effectiveSponsors.find((s) => s.placement === "SCOREBUG_CORNER") ??
      effectiveSponsors[0] ??
      null
    : null;

  const footerSponsor =
    layout.visibility.sponsorBug || layout.visibility.sponsorStrip
      ? effectiveSponsors.find((s) => s.placement === "LINEUP_FOOTER") ?? null
      : null;

  const sponsorStripEnabled =
    match.overlayState.showSponsorStripOverride !== null &&
    match.overlayState.showSponsorStripOverride !== undefined
      ? match.overlayState.showSponsorStripOverride
      : layout.visibility.sponsorStrip &&
        layout.sponsorSettings.showRotatingStrip;

  const rotatingSponsors = sponsorStripEnabled
    ? effectiveSponsors.filter(
        (s) => s.placement === "ROTATING_STRIP" || effectiveSponsors.length > 0
      )
    : [];

  // Custom drag-and-drop scene resolution
  const customScenes = layout.customScenes ?? {};
  const customScorebug = customScenes.scorebug;
  const useCustomScorebug = Boolean(
    customScorebug?.enabled && customScorebug.layers.length > 0
  );

  const customPenalties = customScenes.penalties;
  const useCustomPenalties = Boolean(
    customPenalties?.enabled && customPenalties.layers.length > 0
  );

  const slateSceneId = mapSlateToSceneId(match.overlayState.statusSlate);
  const customSlateScene = slateSceneId ? customScenes[slateSceneId] : undefined;
  const useCustomSlate = Boolean(
    slateSceneId &&
      customSlateScene?.enabled &&
      customSlateScene.layers.length > 0
  );

  const bannerSceneId = mapBannerToSceneId(activeBanner);
  const customBannerScene = bannerSceneId
    ? customScenes[bannerSceneId]
    : undefined;
  const useCustomBanner = Boolean(
    bannerSceneId &&
      customBannerScene?.enabled &&
      customBannerScene.layers.length > 0
  );

  const bgStyle = resolveBackgroundStyle(bgParam, match, layout);

  return (
    <div
      ref={containerRef}
      onDoubleClick={!contained ? toggleOverlayFullscreen : undefined}
      onMouseMove={!contained ? handleMouseMove : undefined}
      className={`relative overflow-hidden select-none flex items-center justify-center ${
        contained ? "w-full h-full" : "w-screen h-screen"
      }`}
      style={bgStyle}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: 1920,
          height: 1080,
          transform: `scale(${fitScale})`,
          transformOrigin: "center center",
        }}
      >
        {/* Custom PNG Tournament Background / Theme Frame */}
        <BackgroundImageLayer layout={layout} />

        {/* Channel Watermark & Tournament Corner Logo */}
        <BrandingLogosLayer layout={layout} />

        {/* Scorebug (Custom Layer Design OR Built-in Sport-Aware Broadcast Scorebug) */}
        {useCustomScorebug ? (
          <CustomSceneRenderer
            sceneId="scorebug"
            layers={customScorebug!.layers}
            visible={scorebugVisible}
            match={match}
            clock={clock}
            layout={layout}
            activeSponsor={cornerSponsor}
            serverTimeOffsetMs={serverTimeOffsetMs}
            zClassName="z-20"
          />
        ) : scorebugVisible && match.sportSlug === "cricket" ? (
          <CricketScorebug match={match} layout={layout} />
        ) : scorebugVisible &&
          (match.sportSlug === "padel" ||
            match.sportSlug === "badminton" ||
            match.sportSlug === "volleyball") ? (
          <SetScorebug match={match} layout={layout} />
        ) : scorebugVisible && match.sportSlug === "basketball" ? (
          <BasketballScorebug
            match={match}
            layout={layout}
            serverTimeOffsetMs={serverTimeOffsetMs}
          />
        ) : (
          <Scorebug
            match={match}
            clock={clock}
            layout={layout}
            themePreset={themePreset}
            visible={scorebugVisible}
            cornerSponsor={cornerSponsor}
          />
        )}

        {/* Penalty Shootout Tracker */}
        {useCustomPenalties ? (
          <CustomSceneRenderer
            sceneId="penalties"
            layers={customPenalties!.layers}
            visible={Boolean(
              match.overlayState.showPenaltyTracker ||
                match.phase === "PENALTIES"
            )}
            match={match}
            clock={clock}
            layout={layout}
            activeSponsor={cornerSponsor}
            zClassName="z-25"
          />
        ) : (
          <PenaltyTracker
            match={match}
            layout={layout}
            themePreset={themePreset}
          />
        )}

        {/* Team Lineup Overlay */}
        <LineupOverlay
          match={match}
          layout={layout}
          themePreset={themePreset}
          footerSponsor={footerSponsor}
        />

        {/* Match Status Slates (Kick-Off, Half-Time, Full-Time, Extra-Time, Penalties) */}
        {useCustomSlate && slateSceneId ? (
          <CustomSceneRenderer
            sceneId={slateSceneId}
            layers={customSlateScene!.layers}
            visible={match.overlayState.statusSlate !== "NONE"}
            match={match}
            clock={clock}
            layout={layout}
            activeSponsor={cornerSponsor}
            zClassName="z-35"
          />
        ) : (
          <StatusSlate
            match={match}
            layout={layout}
            themePreset={themePreset}
          />
        )}

        {/* Event & Lower-Third Banners (Goal, Card, Sub, Custom, Sponsor) */}
        {useCustomBanner && bannerSceneId ? (
          <CustomSceneRenderer
            sceneId={bannerSceneId}
            layers={customBannerScene!.layers}
            visible={Boolean(activeBanner)}
            match={match}
            clock={clock}
            layout={layout}
            banner={activeBanner}
            activeSponsor={cornerSponsor}
            zClassName="z-40"
          />
        ) : (
          <EventBanners
            banner={activeBanner}
            layout={layout}
            themePreset={themePreset}
          />
        )}

        <SponsorStrip
          sponsors={rotatingSponsors}
          layout={layout}
          themePreset={themePreset}
          forceVisible={sponsorStripEnabled}
        />
      </div>

      {/* Subtle mouse-reveal Fullscreen button (100% invisible when idle so OBS/vMix captures stay clean) */}
      {!contained && (
        <div
          className={`fixed bottom-3 right-3 z-[60] transition-opacity duration-200 ${
            showFsHint
              ? "opacity-90"
              : "opacity-0 hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={toggleOverlayFullscreen}
            title={
              isFullscreen
                ? "Exit Fullscreen (Press F)"
                : "Fullscreen Overlay (Press F)"
            }
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/25 text-white text-xs font-bold shadow-xl backdrop-blur-md transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span>{isFullscreen ? "Exit" : "Fullscreen (F)"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
