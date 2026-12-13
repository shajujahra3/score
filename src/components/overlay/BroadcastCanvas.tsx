"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import {
  DEFAULT_TEMPLATE_LAYOUT,
  normalizeTemplateLayout,
  type ActiveBanner,
  type HydratedMatch,
  type TemplateLayout,
  type ThemePresetType,
} from "@/lib/types";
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
  const [fitScale, setFitScale] = useState(1);
  const [nowTick, setNowTick] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setNowTick(Date.now());
  }, []);

  useEffect(() => {
    if (contained) return;
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, [contained]);

  const toggleOverlayFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Headless fullscreen keyboard shortcut on Overlay page (Press F or Alt+Enter)
  useEffect(() => {
    if (contained) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) ||
        (e.altKey && e.key === "Enter")
      ) {
        e.preventDefault();
        toggleOverlayFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contained]);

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

  // Measure container so 1920x1080 scales crisply to OBS 1080p, 4K, or preview box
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
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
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

  const bgStyle = resolveBackgroundStyle(bgParam, match, layout);

  return (
    <div
      ref={containerRef}
      onDoubleClick={!contained ? toggleOverlayFullscreen : undefined}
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

        {/* Scorebug with clean hide/show animation */}
        <Scorebug
          match={match}
          clock={clock}
          layout={layout}
          themePreset={themePreset}
          visible={scorebugVisible}
          cornerSponsor={cornerSponsor}
        />

        <PenaltyTracker
          match={match}
          layout={layout}
          themePreset={themePreset}
        />

        <LineupOverlay
          match={match}
          layout={layout}
          themePreset={themePreset}
          footerSponsor={footerSponsor}
        />

        <StatusSlate
          match={match}
          layout={layout}
          themePreset={themePreset}
        />

        <EventBanners
          banner={activeBanner}
          layout={layout}
          themePreset={themePreset}
        />

        <SponsorStrip
          sponsors={rotatingSponsors}
          layout={layout}
          themePreset={themePreset}
          forceVisible={sponsorStripEnabled}
        />
      </div>

      {/* Subtle hover-only Fullscreen toggle for direct browser output (hidden when idle so OBS/vMix stays 100% clean) */}
      {!contained && (
        <div className="fixed bottom-3 right-3 z-[60] opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={toggleOverlayFullscreen}
            title={
              isFullscreen
                ? "Exit Fullscreen (Press F)"
                : "Headless Fullscreen Overlay (Press F)"
            }
            className="p-2 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/20 text-white/90 shadow-lg backdrop-blur-md transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
