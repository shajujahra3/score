"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Grid,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import type {
  ActiveBanner,
  HydratedMatch,
  TemplateLayout,
} from "@/lib/types";
import {
  LOGO_BINDING_OPTIONS,
  TEXT_BINDING_OPTIONS,
  WIDGET_BINDING_OPTIONS,
  createSportStarterBlueprint,
  getSceneMetaForSport,
  makeLayerId,
  type CustomLayer,
  type CustomSceneConfig,
  type CustomSceneId,
  type DynamicColorBinding,
  type LogoBindingKey,
  type TextBindingKey,
  type WidgetBindingKey,
} from "@/lib/custom-layers";
import { SPORT_CATALOG } from "@/sports/registry";
import type { FormattedMatchTime } from "@/sports/types";
import { CustomLayerView } from "@/components/overlay/CustomSceneRenderer";

interface CustomSceneDesignerProps {
  layout: TemplateLayout;
  match: HydratedMatch;
  sportSlug?: string;
  onChangeSportSlug?: (slug: string) => void;
  onChangeLayout: (next: TemplateLayout) => void;
  onUploadAsset: (
    file: File,
    category: "branding" | "backgrounds" | "sponsors"
  ) => Promise<string | null>;
}

const PREVIEW_CLOCK: FormattedMatchTime = {
  totalSeconds: 67 * 60 + 24,
  displayClock: "67:24",
  minute: 68,
  stoppageMinute: 3,
  stoppageBadge: "+3'",
  phaseShortLabel: "2H",
  eventMinuteLabel: "67'",
};

function buildSampleBannerForScene(
  sceneId: CustomSceneId,
  sportSlug: string
): ActiveBanner | null {
  if (sceneId === "goal") {
    return {
      type: "GOAL",
      id: "designer-goal",
      teamId: 1,
      teamName: "Kuwait SC",
      teamShortName: "KUW",
      teamLogoUrl: "/uploads/teams/default-kuw.svg",
      teamPrimaryColor: "#1D4ED8",
      teamSecondaryColor: "#0EA5E9",
      scorerName: "Yousef Nasser",
      jerseyNumber: 9,
      assistName: "Faisal Zayed",
      minuteLabel: "67'",
      goalVariant: "GOAL",
      homeScore: 2,
      awayScore: 1,
      triggeredAt: new Date().toISOString(),
      durationMs: 0,
    };
  }
  if (sceneId === "card") {
    return {
      type: "CARD",
      id: "designer-card",
      teamId: 2,
      teamName: "FC Barcelona",
      teamShortName: "FCB",
      teamLogoUrl: "/uploads/teams/default-fcb.svg",
      teamPrimaryColor: "#B91C1C",
      playerName: "Pedri Gonzalez",
      jerseyNumber: 8,
      cardType: "YELLOW_CARD",
      minuteLabel: "71'",
      triggeredAt: new Date().toISOString(),
      durationMs: 0,
    };
  }
  if (sceneId === "substitution") {
    return {
      type: "SUBSTITUTION",
      id: "designer-sub",
      teamId: 1,
      teamName: "Kuwait SC",
      teamShortName: "KUW",
      teamLogoUrl: "/uploads/teams/default-kuw.svg",
      teamPrimaryColor: "#1D4ED8",
      playerInName: "Shabib Al-Khaldi",
      playerInNumber: 19,
      playerOutName: "Eid Al-Rashidi",
      playerOutNumber: 11,
      minuteLabel: "78'",
      triggeredAt: new Date().toISOString(),
      durationMs: 0,
    };
  }
  if (sceneId === "custom") {
    if (sportSlug === "cricket") {
      return {
        type: "CUSTOM",
        id: "designer-cricket-six",
        badge: "MAXIMUM · SIX!",
        title: "R. Sharma — 64* (41)",
        subtitle: "MUM 148/4 (16.3 ov) · CRR 8.97",
        accentColor: "#FACC15",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    if (sportSlug === "padel") {
      return {
        type: "CUSTOM",
        id: "designer-padel-gp",
        badge: "GOLDEN POINT!",
        title: "Coello / Tapia — 40-40",
        subtitle: "Deciding Point · Set 3 · Center Court",
        accentColor: "#FACC15",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    if (sportSlug === "badminton") {
      return {
        type: "CUSTOM",
        id: "designer-badmin-mp",
        badge: "MATCH POINT",
        title: "Viktor Axelsen (20 - 18)",
        subtitle: "Game 3 · BWF Super 1000 Court 1",
        accentColor: "#38BDF8",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    if (sportSlug === "volleyball") {
      return {
        type: "CUSTOM",
        id: "designer-volley-to",
        badge: "SET POINT · SET 4",
        title: "Modena Volley (24 - 22)",
        subtitle: "Sets 2 - 1 · Timeouts Remaining: 1",
        accentColor: "#F59E0B",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    if (sportSlug === "basketball") {
      return {
        type: "CUSTOM",
        id: "designer-bball-3pt",
        badge: "3-POINTER!",
        title: "#23 LeBron James · LA Gold",
        subtitle: "Q4 · 00:42.5 · LAL 98 - 96 BOS",
        accentColor: "#F97316",
        pinned: true,
        triggeredAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    return {
      type: "CUSTOM",
      id: "designer-custom",
      kind: "STADIUM",
      badge: "ملعب المباراة",
      title: "استاد جابر الأحمد الدولي",
      subtitle: "دولة الكويت · الحضور ٤٨,٢٠٠",
      pinned: true,
      triggeredAt: new Date().toISOString(),
      durationMs: 0,
    };
  }
  if (sceneId === "sponsor") {
    return {
      type: "SPONSOR_BANNER",
      id: "designer-sponsor",
      sponsorName: "Apex Sports Broadcast",
      logoUrl: "/uploads/sponsors/default-sponsor-2.svg",
      badge: "OFFICIAL PARTNER",
      tagline: "Powering Live Multi-Sport Championship Broadcasts",
      bannerMode: "CARD",
      pinned: true,
      triggeredAt: new Date().toISOString(),
      durationMs: 0,
    };
  }
  return null;
}

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export function CustomSceneDesigner({
  layout,
  match,
  sportSlug: sportSlugProp,
  onChangeSportSlug,
  onChangeLayout,
  onUploadAsset,
}: CustomSceneDesignerProps) {
  const activeSport = sportSlugProp || match.sportSlug || "soccer";
  const [sceneId, setSceneId] = useState<CustomSceneId>("scorebug");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [uploading, setUploading] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageScale, setStageScale] = useState(0.5);

  const sceneMetaList = useMemo(
    () => getSceneMetaForSport(activeSport),
    [activeSport]
  );

  // If switching sports hides a Football-only scene (e.g., penalties), jump back to scorebug
  useEffect(() => {
    if (!sceneMetaList.some((m) => m.id === sceneId)) {
      setSceneId("scorebug");
      setSelectedLayerId(null);
    }
  }, [sceneMetaList, sceneId]);

  const sceneConfig: CustomSceneConfig = useMemo(() => {
    const existing = layout.customScenes?.[sceneId];
    return existing ?? { enabled: false, layers: [] };
  }, [layout.customScenes, sceneId]);

  const layers = sceneConfig.layers;

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? null,
    [layers, selectedLayerId]
  );

  const sampleBanner = useMemo(
    () => buildSampleBannerForScene(sceneId, activeSport),
    [sceneId, activeSport]
  );

  // Prioritize active sport's bindings first in Inspector dropdowns
  const sortedTextBindings = useMemo(() => {
    const matchGroup = (group: string) => {
      if (activeSport === "cricket") return group === "Cricket";
      if (activeSport === "basketball") return group === "Basketball";
      if (
        activeSport === "padel" ||
        activeSport === "badminton" ||
        activeSport === "volleyball"
      ) {
        return group === "Padel / Badminton / Volleyball";
      }
      return group === "Scorebug" || group === "Penalties";
    };
    return [...TEXT_BINDING_OPTIONS].sort((a, b) => {
      const aScore = matchGroup(a.group) ? 0 : a.group === "Event / Lower-Third" || a.group === "Match Info" ? 1 : 2;
      const bScore = matchGroup(b.group) ? 0 : b.group === "Event / Lower-Third" || b.group === "Match Info" ? 1 : 2;
      return aScore - bScore;
    });
  }, [activeSport]);

  const sortedWidgetBindings = useMemo(() => {
    const isSet =
      activeSport === "padel" ||
      activeSport === "badminton" ||
      activeSport === "volleyball";
    return [...WIDGET_BINDING_OPTIONS].sort((a, b) => {
      const aMatch = a.sport === activeSport || (isSet && a.sport === "set") ? 0 : 1;
      const bMatch = b.sport === activeSport || (isSet && b.sport === "set") ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [activeSport]);

  // Measure rendered 16:9 canvas container so 1920x1080 scales accurately
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setStageScale(rect.width / 1920);
      }
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      obs.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const updateScene = useCallback(
    (updater: (prev: CustomSceneConfig) => CustomSceneConfig) => {
      const current = layout.customScenes?.[sceneId] ?? {
        enabled: false,
        layers: [],
      };
      const nextScene = updater(current);
      onChangeLayout({
        ...layout,
        customScenes: {
          ...(layout.customScenes ?? {}),
          [sceneId]: nextScene,
        },
      });
    },
    [layout, onChangeLayout, sceneId]
  );

  const updateLayer = useCallback(
    (layerId: string, patch: Partial<CustomLayer>) => {
      updateScene((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === layerId ? { ...l, ...patch } : l
        ),
      }));
    },
    [updateScene]
  );

  const addLayer = useCallback(
    (partial: Omit<CustomLayer, "id" | "zIndex" | "opacity" | "rotation" | "visible" | "locked"> & { zIndex?: number }) => {
      const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
      const newLayer: CustomLayer = {
        id: makeLayerId(partial.type),
        zIndex: partial.zIndex ?? maxZ + 1,
        opacity: 1,
        rotation: 0,
        visible: true,
        locked: false,
        ...partial,
      };
      updateScene((prev) => ({
        enabled: true,
        layers: [...prev.layers, newLayer],
      }));
      setSelectedLayerId(newLayer.id);
    },
    [layers, updateScene]
  );

  const deleteLayer = useCallback(
    (layerId: string) => {
      updateScene((prev) => ({
        ...prev,
        layers: prev.layers.filter((l) => l.id !== layerId),
      }));
      if (selectedLayerId === layerId) setSelectedLayerId(null);
    },
    [selectedLayerId, updateScene]
  );

  const duplicateLayer = useCallback(
    (layer: CustomLayer) => {
      const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
      const copy: CustomLayer = {
        ...layer,
        id: makeLayerId(layer.type),
        name: `${layer.name} Copy`,
        x: Math.min(1820, layer.x + 24),
        y: Math.min(1000, layer.y + 24),
        zIndex: maxZ + 1,
        locked: false,
      };
      updateScene((prev) => ({
        ...prev,
        layers: [...prev.layers, copy],
      }));
      setSelectedLayerId(copy.id);
    },
    [layers, updateScene]
  );

  const reorderLayer = (layerId: string, direction: "up" | "down") => {
    const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((l) => l.id === layerId);
    if (idx === -1) return;
    const swapIdx = direction === "up" ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const next = [...sorted];
    const tmp = next[idx];
    next[idx] = next[swapIdx];
    next[swapIdx] = tmp;
    const reindexed = next.map((l, i) => ({ ...l, zIndex: i + 1 }));
    updateScene((prev) => ({ ...prev, layers: reindexed }));
  };

  // Upload Custom PNG Template Plate directly onto the canvas (inserts at bottom zIndex if background plate)
  const handleUploadPngPlate = async (
    file: File,
    asBasePlate: boolean = true
  ) => {
    setUploading(true);
    try {
      const url = await onUploadAsset(file, "backgrounds");
      if (!url) return;

      // Read natural image dimensions so the PNG drops at its real aspect ratio inside 1920x1080
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new window.Image();
        img.onload = () => {
          const nw = img.naturalWidth || 900;
          const nh = img.naturalHeight || 160;
          const scale = Math.min(1, 1920 / nw, 1080 / nh);
          resolve({
            w: Math.round(nw * scale),
            h: Math.round(nh * scale),
          });
        };
        img.onerror = () => resolve({ w: 960, h: 180 });
        img.src = url;
      });

      const minZ = layers.reduce((m, l) => Math.min(m, l.zIndex), 1);
      addLayer({
        name: file.name.replace(/\.[^.]+$/, "") || "Custom PNG Plate",
        type: "image",
        imageUrl: url,
        objectFit: "contain",
        x: Math.round((1920 - dims.w) / 2),
        y: sceneId === "scorebug" ? 40 : Math.round((1080 - dims.h) / 2),
        width: dims.w,
        height: dims.h,
        zIndex: asBasePlate ? Math.max(0, minZ - 1) : undefined,
      });
    } finally {
      setUploading(false);
    }
  };

  // Keyboard arrow nudging & Delete on canvas
  useEffect(() => {
    if (!selectedLayer || selectedLayer.locked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const step = e.shiftKey ? 10 : 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        updateLayer(selectedLayer.id, { x: selectedLayer.x - step });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        updateLayer(selectedLayer.id, { x: selectedLayer.x + step });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateLayer(selectedLayer.id, { y: selectedLayer.y - step });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        updateLayer(selectedLayer.id, { y: selectedLayer.y + step });
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteLayer(selectedLayer.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedLayer, updateLayer, deleteLayer]);

  // Smooth Pointer Drag-to-Move
  const startMoveDrag = (e: React.PointerEvent, layer: CustomLayer) => {
    e.stopPropagation();
    setSelectedLayerId(layer.id);
    if (layer.locked) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = layer.x;
    const origY = layer.y;
    const scale = stageScale || 0.5;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;
      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);
      if (snapToGrid && !ev.altKey) {
        nextX = Math.round(nextX / 8) * 8;
        nextY = Math.round(nextY / 8) * 8;
      }
      updateLayer(layer.id, { x: nextX, y: nextY });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Smooth Pointer Drag-to-Resize (8 handles)
  const startResizeDrag = (
    e: React.PointerEvent,
    layer: CustomLayer,
    handle: ResizeHandle
  ) => {
    e.stopPropagation();
    if (layer.locked) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const orig = {
      x: layer.x,
      y: layer.y,
      w: layer.width,
      h: layer.height,
    };
    const scale = stageScale || 0.5;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;
      let x = orig.x;
      let y = orig.y;
      let w = orig.w;
      let h = orig.h;

      if (handle.includes("e")) w = Math.max(24, orig.w + dx);
      if (handle.includes("s")) h = Math.max(20, orig.h + dy);
      if (handle.includes("w")) {
        const nextW = Math.max(24, orig.w - dx);
        x = orig.x + (orig.w - nextW);
        w = nextW;
      }
      if (handle.includes("n")) {
        const nextH = Math.max(20, orig.h - dy);
        y = orig.y + (orig.h - nextH);
        h = nextH;
      }

      if (snapToGrid && !ev.altKey) {
        x = Math.round(x / 4) * 4;
        y = Math.round(y / 4) * 4;
        w = Math.round(w / 4) * 4;
        h = Math.round(h / 4) * 4;
      } else {
        x = Math.round(x);
        y = Math.round(y);
        w = Math.round(w);
        h = Math.round(h);
      }

      updateLayer(layer.id, { x, y, width: w, height: h });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Quick-add live broadcast element helper
  const quickAddText = (
    name: string,
    binding: TextBindingKey,
    opts?: Partial<CustomLayer>
  ) => {
    addLayer({
      name,
      type: "text",
      binding,
      x: opts?.x ?? 400,
      y: opts?.y ?? 200,
      width: opts?.width ?? 180,
      height: opts?.height ?? 64,
      fontFamily: opts?.fontFamily ?? "barlow",
      fontSize: opts?.fontSize ?? 42,
      fontWeight: opts?.fontWeight ?? 900,
      color: opts?.color ?? "#FFFFFF",
      textAlign: opts?.textAlign ?? "center",
      textShadow: true,
      bgColor: opts?.bgColor ?? "transparent",
      borderRadius: opts?.borderRadius ?? 8,
      hideWhenEmpty: opts?.hideWhenEmpty ?? false,
      staticText: opts?.staticText,
    });
  };

  const quickAddLogo = (name: string, binding: LogoBindingKey) => {
    addLayer({
      name,
      type: "logo",
      binding,
      x: 320,
      y: 180,
      width: 96,
      height: 96,
      objectFit: "contain",
    });
  };

  const quickAddWidget = (
    name: string,
    binding: WidgetBindingKey,
    dims?: { x?: number; y?: number; width?: number; height?: number }
  ) => {
    addLayer({
      name,
      type: "widget",
      binding,
      x: dims?.x ?? 520,
      y: dims?.y ?? 860,
      width: dims?.width ?? 360,
      height: dims?.height ?? 40,
    });
  };

  const layersTopDown = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const layersBottomUp = [...layers].sort((a, b) => a.zIndex - b.zIndex);

  const activeSceneMeta =
    sceneMetaList.find((m) => m.id === sceneId) ?? sceneMetaList[0];

  const activeSportMeta =
    SPORT_CATALOG.find((s) => s.slug === activeSport) ?? SPORT_CATALOG[0];

  // Sport-tailored 1-click Live Broadcast Data & Widget chips
  const quickLayerChips: Array<[string, () => void, boolean?]> = useMemo(() => {
    const commonEnd: Array<[string, () => void, boolean?]> = [
      ["Team A Name", () => quickAddText("Team A Name", "home_name", { width: 280, height: 52, fontSize: 32, textAlign: "left" })],
      ["Team A Short", () => quickAddText("Team A Short", "home_short", { width: 110, height: 52, fontSize: 32 })],
      ["Team A Logo", () => quickAddLogo("Team A Logo", "home_logo")],
      ["Team B Name", () => quickAddText("Team B Name", "away_name", { width: 280, height: 52, fontSize: 32, textAlign: "right" })],
      ["Team B Short", () => quickAddText("Team B Short", "away_short", { width: 110, height: 52, fontSize: 32 })],
      ["Team B Logo", () => quickAddLogo("Team B Logo", "away_logo")],
      ["Event Badge", () => quickAddText("Event Badge", "event_badge", { width: 240, height: 40, fontSize: 22, color: "#090D16", bgColor: "#FACC15" })],
      ["Event Title", () => quickAddText("Event Title", "event_title", { width: 640, height: 54, fontSize: 40, textAlign: "left" })],
      ["Event Sub", () => quickAddText("Event Subtitle", "event_subtitle", { width: 640, height: 38, fontSize: 22, color: "#CBD5E1", textAlign: "left", hideWhenEmpty: true })],
      ["Tournament Logo", () => quickAddLogo("Tournament Logo", "tournament_logo")],
      ["Sponsor Logo", () => quickAddLogo("Sponsor Logo", "sponsor_logo")],
    ];

    if (activeSport === "cricket") {
      return [
        ["Runs/Wkts", () => quickAddText("Runs / Wickets", "cricket_score_wickets", { width: 170, height: 60, fontSize: 48, bgColor: "#1E293B" }), true],
        ["Overs", () => quickAddText("Overs", "cricket_overs", { width: 140, height: 44, fontSize: 26, fontFamily: "mono", color: "#FACC15" }), true],
        ["Bat Short", () => quickAddText("Batting Short", "cricket_batting_short", { width: 110, height: 44, fontSize: 28, uppercase: true }), true],
        ["Striker", () => quickAddText("Striker", "cricket_striker", { width: 340, height: 42, fontSize: 26, textAlign: "left" }), true],
        ["Non-Striker", () => quickAddText("Non-Striker", "cricket_non_striker", { width: 340, height: 38, fontSize: 22, color: "#CBD5E1", textAlign: "left" }), true],
        ["Bowler", () => quickAddText("Bowler", "cricket_bowler", { width: 380, height: 42, fontSize: 26, textAlign: "right" }), true],
        ["Over Dots Widget", () => quickAddWidget("Over Ball Dots", "cricket_over_dots", { x: 860, y: 980, width: 360, height: 40 }), true],
        ["CRR", () => quickAddText("CRR", "cricket_crr", { width: 160, height: 38, fontSize: 22, color: "#38BDF8" }), true],
        ["RRR", () => quickAddText("RRR", "cricket_rrr", { width: 160, height: 38, fontSize: 22, color: "#F97316", hideWhenEmpty: true }), true],
        ["Target / Chase", () => quickAddText("Target Info", "cricket_target", { width: 360, height: 38, fontSize: 23, color: "#38BDF8" }), true],
        ["Partnership", () => quickAddText("Partnership", "cricket_partnership", { width: 220, height: 36, fontSize: 20, color: "#FACC15" }), true],
        ["Innings", () => quickAddText("Innings", "cricket_innings_label", { width: 180, height: 34, fontSize: 20, color: "#94A3B8" }), true],
        ...commonEnd,
      ];
    }

    if (activeSport === "padel" || activeSport === "badminton" || activeSport === "volleyball") {
      return [
        ["Sets A", () => quickAddText("Sets A", "sets_home", { width: 72, height: 52, fontSize: 38, bgColor: "#1E293B" }), true],
        ["Sets B", () => quickAddText("Sets B", "sets_away", { width: 72, height: 52, fontSize: 38, bgColor: "#1E293B", x: 490 }), true],
        ...(activeSport === "padel"
          ? ([
              ["Games A", () => quickAddText("Games A", "games_home", { width: 76, height: 52, fontSize: 38, color: "#38BDF8" }), true],
              ["Games B", () => quickAddText("Games B", "games_away", { width: 76, height: 52, fontSize: 38, color: "#38BDF8", x: 490 }), true],
            ] as Array<[string, () => void, boolean?]>)
          : []),
        ["Points A", () => quickAddText("Points A", "points_home", { width: 110, height: 54, fontSize: 42, color: "#FACC15" }), true],
        ["Points B", () => quickAddText("Points B", "points_away", { width: 110, height: 54, fontSize: 42, color: "#FACC15", x: 520 }), true],
        ["Serve Dot A", () => quickAddWidget("Serve Dot A", "serve_indicator_home", { x: 80, y: 60, width: 28, height: 28 }), true],
        ["Serve Dot B", () => quickAddWidget("Serve Dot B", "serve_indicator_away", { x: 80, y: 120, width: 28, height: 28 }), true],
        ["Set History", () => quickAddText("Set History", "set_history", { width: 280, height: 36, fontSize: 20, fontFamily: "mono", color: "#CBD5E1", hideWhenEmpty: true }), true],
        ["Alert Badge", () => quickAddText("Alert Badge", "sport_alert_badge", { width: 240, height: 36, fontSize: 20, color: "#090D16", bgColor: "#FACC15", hideWhenEmpty: true }), true],
        ...(activeSport === "volleyball"
          ? ([
              ["Timeouts A", () => quickAddText("Volleyball TO A", "volleyball_timeouts_home", { width: 92, height: 34, fontSize: 20, color: "#38BDF8" }), true],
              ["Timeouts B", () => quickAddText("Volleyball TO B", "volleyball_timeouts_away", { width: 92, height: 34, fontSize: 20, color: "#38BDF8" }), true],
            ] as Array<[string, () => void, boolean?]>)
          : []),
        ...commonEnd,
      ];
    }

    if (activeSport === "basketball") {
      return [
        ["Score A", () => quickAddText("Score A", "home_score", { width: 110, height: 68, fontSize: 52, bgColor: "#1E293B" }), true],
        ["Score B", () => quickAddText("Score B", "away_score", { width: 110, height: 68, fontSize: 52, bgColor: "#1E293B", x: 520 }), true],
        ["Quarter", () => quickAddText("Quarter", "bball_quarter", { width: 110, height: 36, fontSize: 26, color: "#F97316" }), true],
        ["Game Clock", () => quickAddText("Game Clock", "bball_clock", { width: 190, height: 52, fontSize: 38, fontFamily: "mono", color: "#FACC15" }), true],
        ["24s Shot Clock", () => quickAddText("Shot Clock", "shot_clock", { width: 96, height: 64, fontSize: 42, fontFamily: "mono", color: "#FFFFFF", bgColor: "#B91C1C" }), true],
        ["Foul Pips A", () => quickAddWidget("Foul Pips A", "bball_foul_pips_home", { x: 460, y: 990, width: 150, height: 24 }), true],
        ["Foul Pips B", () => quickAddWidget("Foul Pips B", "bball_foul_pips_away", { x: 1300, y: 990, width: 150, height: 24 }), true],
        ["Timeout Bars A", () => quickAddWidget("Timeout Bars A", "bball_timeout_pips_home", { x: 460, y: 1020, width: 150, height: 16 }), true],
        ["Timeout Bars B", () => quickAddWidget("Timeout Bars B", "bball_timeout_pips_away", { x: 1300, y: 1020, width: 150, height: 16 }), true],
        ["Possession Arrow", () => quickAddWidget("Possession Arrow", "bball_possession_arrow", { x: 860, y: 948, width: 100, height: 32 }), true],
        ["Bonus A", () => quickAddText("Bonus A", "bonus_home", { width: 96, height: 30, fontSize: 18, color: "#FFFFFF", bgColor: "#E11D48", hideWhenEmpty: true }), true],
        ["Bonus B", () => quickAddText("Bonus B", "bonus_away", { width: 96, height: 30, fontSize: 18, color: "#FFFFFF", bgColor: "#E11D48", hideWhenEmpty: true }), true],
        ["Fouls A", () => quickAddText("Fouls A", "fouls_home", { width: 90, height: 32, fontSize: 20, color: "#FACC15" }), true],
        ["Fouls B", () => quickAddText("Fouls B", "fouls_away", { width: 90, height: 32, fontSize: 20, color: "#FACC15" }), true],
        ...commonEnd,
      ];
    }

    // Default Football / Soccer
    return [
      ["Score A", () => quickAddText("Score A", "home_score", { width: 84, height: 64, fontSize: 48, bgColor: "#1E293B" })],
      ["Score B", () => quickAddText("Score B", "away_score", { width: 84, height: 64, fontSize: 48, bgColor: "#1E293B", x: 500 })],
      ["Time", () => quickAddText("Match Clock", "clock", { width: 160, height: 58, fontSize: 34, fontFamily: "mono", color: "#FACC15" })],
      ["Extra (+)", () => quickAddText("Extra / Stoppage", "stoppage", { width: 88, height: 48, fontSize: 26, fontFamily: "mono", bgColor: "#EF4444", hideWhenEmpty: true })],
      ["Phase", () => quickAddText("Phase", "phase_short", { width: 96, height: 44, fontSize: 24, color: "#38BDF8" })],
      ["Pen A", () => quickAddText("Pen Score A", "home_penalties", { width: 72, height: 54, fontSize: 38, color: "#FACC15", bgColor: "#1E293B" })],
      ["Pen B", () => quickAddText("Pen Score B", "away_penalties", { width: 72, height: 54, fontSize: 38, color: "#FACC15", bgColor: "#1E293B" })],
      ["Pen Dots A", () => quickAddWidget("Pen Dots A", "home_penalty_dots")],
      ["Pen Dots B", () => quickAddWidget("Pen Dots B", "away_penalty_dots")],
      ["Event Min", () => quickAddText("Event Minute", "event_minute", { width: 130, height: 56, fontSize: 38, fontFamily: "mono", color: "#FACC15" })],
      ["Event Logo", () => quickAddLogo("Event Team Logo", "event_team_logo")],
      ...commonEnd,
    ];
  }, [activeSport, addLayer]);

  return (
    <div className="space-y-4">
      {/* Sport Selector + Scene Selector Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-3">
        {onChangeSportSlug && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                Designing For Sport:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SPORT_CATALOG.map((sp) => {
                  const active = activeSport === sp.slug;
                  return (
                    <button
                      key={sp.slug}
                      type="button"
                      onClick={() => onChangeSportSlug(sp.slug)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? "bg-amber-500 text-slate-950 border-amber-400"
                          : "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800"
                      }`}
                    >
                      {sp.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <span className="text-[11px] text-slate-400">
              Live preview data, widgets &amp; starter blueprints adapt to{" "}
              <strong className="text-white">{activeSportMeta.name}</strong>
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold uppercase tracking-widest text-white">
              Select {activeSportMeta.shortLabel} Broadcast Title to Design
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              — {activeSceneMeta.description}
            </span>
          </div>

          <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={sceneConfig.enabled}
              onChange={(e) =>
                updateScene((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="rounded border-slate-600 text-emerald-500"
            />
            <span className="text-xs font-bold text-white">
              Use Custom Design for {activeSceneMeta.shortLabel}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                sceneConfig.enabled
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {sceneConfig.enabled ? "ACTIVE" : "PRESET"}
            </span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {sceneMetaList.map((meta) => {
            const cfg = layout.customScenes?.[meta.id];
            const isCustomOn = Boolean(cfg?.enabled && cfg.layers.length > 0);
            const active = sceneId === meta.id;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  setSceneId(meta.id);
                  setSelectedLayerId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  active
                    ? "bg-sky-500 text-slate-950 border-sky-400"
                    : "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800"
                }`}
              >
                {isCustomOn && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? "bg-slate-950" : "bg-emerald-400"
                    }`}
                  />
                )}
                <span>{meta.shortLabel}</span>
                {cfg && cfg.layers.length > 0 && (
                  <span
                    className={`text-[10px] px-1 rounded ${
                      active ? "bg-slate-950/20" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {cfg.layers.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Action + Add Live Layer Toolbar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Upload Custom PNG Graphic Plate */}
            <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/15 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploading ? "Uploading PNG..." : "Upload Custom PNG Template"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadPngPlate(f, true);
                  e.target.value = "";
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => {
                const bp = createSportStarterBlueprint(sceneId, activeSport);
                updateScene(() => ({ enabled: true, layers: bp }));
                setSelectedLayerId(bp[0]?.id ?? null);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Load {activeSportMeta.shortLabel} {activeSceneMeta.shortLabel} Blueprint
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                addLayer({
                  name: "Color Box / Bar",
                  type: "shape",
                  x: 300,
                  y: 220,
                  width: 320,
                  height: 70,
                  bgColor: "#0B1120E6",
                  colorBinding: "custom",
                  borderColor: "#38BDF8",
                  borderWidth: 2,
                  borderRadius: 10,
                })
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Shape / Box</span>
            </button>

            <button
              type="button"
              onClick={() =>
                quickAddText("Custom Text", "static", {
                  staticText: "LIVE MATCH",
                  width: 280,
                  fontSize: 34,
                })
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Custom Text</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSnapToGrid((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                snapToGrid
                  ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Snap 8px</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                showGuides
                  ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              Guides
            </button>
            {layers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  updateScene((prev) => ({ ...prev, layers: [] }));
                  setSelectedLayerId(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-bold"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Live Broadcast Data Layer Chips (Sport-Aware!) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mr-1">
            + Add {activeSportMeta.shortLabel} Layer:
          </span>

          {quickLayerChips.map(([label, handler, isSportHighlight]) => (
            <button
              key={label}
              type="button"
              onClick={handler}
              className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                isSportHighlight
                  ? "bg-amber-500/10 hover:bg-amber-500/25 border-amber-400/40 text-amber-200"
                  : "bg-slate-950 hover:bg-sky-500/20 border-slate-800 hover:border-sky-400/40 text-slate-300 hover:text-sky-200"
              }`}
            >
              + {label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Pane Studio Workspace: Layer Stack | Interactive 1920x1080 Canvas | Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[240px_1fr_300px] gap-4 items-start">
        {/* LEFT PANE: Layer Stack */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5 max-h-[680px] flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
              Layers ({layers.length})
            </span>
            <span className="text-[10px] text-slate-500">Top = Front</span>
          </div>

          <div className="space-y-1.5 overflow-y-auto studio-scroll pr-1 flex-1">
            {layersTopDown.length === 0 ? (
              <div className="py-10 px-3 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl space-y-2">
                <ImageIcon className="w-6 h-6 mx-auto text-slate-600" />
                <p>
                  Upload a custom PNG template or click{" "}
                  <strong className="text-slate-300">Load Starter Blueprint</strong>{" "}
                  to start building layers.
                </p>
              </div>
            ) : (
              layersTopDown.map((layer) => {
                const selected = layer.id === selectedLayerId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={`p-2 rounded-xl border cursor-pointer transition-colors space-y-1.5 ${
                      selected
                        ? "bg-sky-500/15 border-sky-400/60"
                        : "bg-slate-950 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-white truncate">
                        {layer.name}
                      </span>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                        {layer.type}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderLayer(layer.id, "up");
                          }}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                          title="Bring Forward"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderLayer(layer.id, "down");
                          }}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                          title="Send Backward"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayer(layer.id, { visible: !layer.visible });
                          }}
                          className={`p-1 rounded hover:bg-slate-800 ${
                            layer.visible ? "text-slate-300" : "text-slate-600"
                          }`}
                          title="Show / Hide Layer"
                        >
                          {layer.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayer(layer.id, { locked: !layer.locked });
                          }}
                          className={`p-1 rounded hover:bg-slate-800 ${
                            layer.locked ? "text-amber-400" : "text-slate-500"
                          }`}
                          title="Lock / Unlock Layer"
                        >
                          {layer.locked ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Unlock className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateLayer(layer);
                          }}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                          title="Duplicate Layer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteLayer(layer.id);
                          }}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-300"
                          title="Delete Layer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER PANE: Interactive 1920x1080 Drag & Drop Canvas */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5 shadow-2xl">
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span className="font-bold uppercase tracking-wider text-slate-300">
              1920×1080 Drag &amp; Drop Stage · {activeSceneMeta.label}
            </span>
            <span className="font-mono">
              {selectedLayer
                ? `X:${selectedLayer.x}  Y:${selectedLayer.y}  W:${selectedLayer.width}  H:${selectedLayer.height}`
                : "Click a layer to drag or resize · Arrow keys nudge 1px (Shift=10px)"}
            </span>
          </div>

          <div
            ref={stageRef}
            onPointerDown={() => setSelectedLayerId(null)}
            className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-700 select-none"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #0f172a 25%, #1e293b 25%, #1e293b 50%, #0f172a 50%, #0f172a 75%, #1e293b 75%, #1e293b 100%)",
              backgroundSize: "24px 24px",
            }}
          >
            {/* Scaled 1920x1080 Coordinate Space */}
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{
                width: 1920,
                height: 1080,
                transform: `scale(${stageScale})`,
              }}
            >
              {/* Optional Broadcast Center & Safe-Title Guides */}
              {showGuides && (
                <div className="absolute inset-0 pointer-events-none z-[1]">
                  <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-sky-400/20" />
                  <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-sky-400/20" />
                  <div className="absolute inset-[54px] border border-dashed border-white/15" />
                </div>
              )}

              {/* Render Interactive Layers */}
              {layersBottomUp.map((layer) => {
                if (!layer.visible) return null;
                const isSelected = layer.id === selectedLayerId;

                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => startMoveDrag(e, layer)}
                    className={`absolute group ${
                      layer.locked ? "cursor-not-allowed" : "cursor-move"
                    }`}
                    style={{
                      left: `${layer.x}px`,
                      top: `${layer.y}px`,
                      width: `${layer.width}px`,
                      height: `${layer.height}px`,
                      opacity: Math.max(0, Math.min(1, layer.opacity)),
                      transform: layer.rotation
                        ? `rotate(${layer.rotation}deg)`
                        : undefined,
                      zIndex: layer.zIndex + 10,
                    }}
                  >
                    <CustomLayerView
                      layer={layer}
                      match={match}
                      clock={PREVIEW_CLOCK}
                      layout={layout}
                      banner={sampleBanner}
                    />

                    {/* Hover Outline */}
                    <div
                      className={`absolute inset-0 pointer-events-none transition-colors ${
                        isSelected
                          ? "ring-[3px] ring-sky-400"
                          : "group-hover:ring-2 group-hover:ring-sky-300/60"
                      }`}
                    />

                    {/* Selection Label & 8 Resize Handles */}
                    {isSelected && (
                      <>
                        <div className="absolute -top-8 left-0 px-2 py-0.5 rounded bg-sky-500 text-slate-950 text-[16px] font-black whitespace-nowrap pointer-events-none shadow">
                          {layer.name} ({layer.width}×{layer.height})
                        </div>

                        {!layer.locked &&
                          (
                            [
                              ["nw", "-top-2 -left-2 cursor-nwse-resize"],
                              ["n", "-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize"],
                              ["ne", "-top-2 -right-2 cursor-nesw-resize"],
                              ["e", "top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize"],
                              ["se", "-bottom-2 -right-2 cursor-nwse-resize"],
                              ["s", "-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize"],
                              ["sw", "-bottom-2 -left-2 cursor-nesw-resize"],
                              ["w", "top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize"],
                            ] as Array<[ResizeHandle, string]>
                          ).map(([handle, posClass]) => (
                            <div
                              key={handle}
                              onPointerDown={(e) =>
                                startResizeDrag(e, layer, handle)
                              }
                              className={`absolute w-4 h-4 rounded-full bg-white border-[3px] border-sky-500 shadow ${posClass}`}
                            />
                          ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Layer Properties Inspector */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3.5 max-h-[680px] overflow-y-auto studio-scroll">
          <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            Layer Inspector
          </div>

          {!selectedLayer ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Select any layer on the canvas or layer stack to edit its live data binding, font, color, size, or PNG image.
            </div>
          ) : (
            <div className="space-y-3.5 text-xs">
              {/* Layer Name */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Layer Name
                </label>
                <input
                  type="text"
                  value={selectedLayer.name}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, { name: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              {/* Live Data Binding Selector */}
              {selectedLayer.type === "text" && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-sky-300 mb-1">
                      Live Data Binding
                    </label>
                    <select
                      value={selectedLayer.binding || "static"}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          binding: e.target.value as TextBindingKey,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    >
                      {sortedTextBindings.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          [{opt.group}] {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedLayer.binding === "static" && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Static Text (EN / Arabic)
                      </label>
                      <input
                        type="text"
                        dir="auto"
                        value={selectedLayer.staticText || ""}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            staticText: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {selectedLayer.type === "logo" && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-sky-300 mb-1">
                    Dynamic Logo Source
                  </label>
                  <select
                    value={selectedLayer.binding || "home_logo"}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        binding: e.target.value as LogoBindingKey,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {LOGO_BINDING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedLayer.type === "widget" && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-sky-300 mb-1">
                    Live Widget Source
                  </label>
                  <select
                    value={selectedLayer.binding || "home_penalty_dots"}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        binding: e.target.value as WidgetBindingKey,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {sortedWidgetBindings.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedLayer.type === "image" && (
                <div className="space-y-2">
                  <label className="cursor-pointer flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {selectedLayer.imageUrl ? "Replace PNG Image" : "Upload PNG Image"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await onUploadAsset(f, "backgrounds");
                        if (url) updateLayer(selectedLayer.id, { imageUrl: url });
                      }}
                    />
                  </label>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Image Fit
                    </label>
                    <select
                      value={selectedLayer.objectFit || "contain"}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          objectFit: e.target.value as "contain" | "cover" | "fill",
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="contain">Contain (Preserve Aspect)</option>
                      <option value="cover">Cover</option>
                      <option value="fill">Stretch Exact Box</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Position & Size (1920x1080 px) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    Position &amp; Size (1920×1080)
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer(selectedLayer.id, {
                          x: Math.round((1920 - selectedLayer.width) / 2),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-300"
                    >
                      Center X
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer(selectedLayer.id, {
                          y: Math.round((1080 - selectedLayer.height) / 2),
                        })
                      }
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-300"
                    >
                      Center Y
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      ["x", "X"],
                      ["y", "Y"],
                      ["width", "W"],
                      ["height", "H"],
                    ] as const
                  ).map(([field, lbl]) => (
                    <div key={field}>
                      <label className="block text-[9px] font-bold text-slate-500">
                        {lbl}
                      </label>
                      <input
                        type="number"
                        value={selectedLayer[field]}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            [field]: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white text-center"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400">
                      Opacity ({Math.round(selectedLayer.opacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={selectedLayer.opacity}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          opacity: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400">
                      Rotate ({selectedLayer.rotation}°)
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={selectedLayer.rotation}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Typography Controls (Text Layers) */}
              {selectedLayer.type === "text" && (
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Typography
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] text-slate-500">
                        Font
                      </label>
                      <select
                        value={selectedLayer.fontFamily || "barlow"}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            fontFamily: e.target.value as CustomLayer["fontFamily"],
                          })
                        }
                        className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="barlow">Barlow</option>
                        <option value="cairo">Cairo (Arabic)</option>
                        <option value="inter">Inter</option>
                        <option value="mono">Mono</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500">
                        Size (px)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={260}
                        value={selectedLayer.fontSize ?? 32}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            fontSize: Number(e.target.value) || 32,
                          })
                        }
                        className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-end">
                    <div>
                      <label className="block text-[9px] text-slate-500">
                        Text Color
                      </label>
                      <input
                        type="color"
                        value={selectedLayer.color || "#FFFFFF"}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, { color: e.target.value })
                        }
                        className="w-full h-8 rounded bg-slate-950 border border-slate-700 p-0.5 cursor-pointer"
                      />
                    </div>
                    <div className="flex rounded-lg bg-slate-950 border border-slate-700 p-0.5">
                      {(
                        [
                          ["left", AlignLeft],
                          ["center", AlignCenter],
                          ["right", AlignRight],
                        ] as const
                      ).map(([align, Icon]) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() =>
                            updateLayer(selectedLayer.id, { textAlign: align })
                          }
                          className={`flex-1 py-1.5 rounded flex items-center justify-center ${
                            (selectedLayer.textAlign || "center") === align
                              ? "bg-sky-500/25 text-sky-200"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.uppercase)}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            uppercase: e.target.checked,
                          })
                        }
                      />
                      <span>UPPER</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.textShadow)}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            textShadow: e.target.checked,
                          })
                        }
                      />
                      <span>Shadow</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.hideWhenEmpty)}
                        onChange={(e) =>
                          updateLayer(selectedLayer.id, {
                            hideWhenEmpty: e.target.checked,
                          })
                        }
                      />
                      <span>Hide if empty</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Background Fill, Dynamic Team Color & Border */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Box Fill, Team Color &amp; Border
                </div>

                <div>
                  <label className="block text-[9px] text-slate-500 mb-0.5">
                    Fill Color Mode
                  </label>
                  <select
                    value={selectedLayer.colorBinding || "custom"}
                    onChange={(e) =>
                      updateLayer(selectedLayer.id, {
                        colorBinding: e.target.value as DynamicColorBinding,
                      })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="custom">Custom Color / Transparent</option>
                    <option value="home_primary">Team A Primary Color (Live)</option>
                    <option value="home_secondary">Team A Secondary Color</option>
                    <option value="away_primary">Team B Primary Color (Live)</option>
                    <option value="away_secondary">Team B Secondary Color</option>
                    <option value="event_team_primary">Event Team Primary Color</option>
                  </select>
                </div>

                {(selectedLayer.colorBinding || "custom") === "custom" && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={
                        selectedLayer.bgColor &&
                        selectedLayer.bgColor.startsWith("#")
                          ? selectedLayer.bgColor.slice(0, 7)
                          : "#0B1120"
                      }
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          bgColor: e.target.value,
                        })
                      }
                      className="w-10 h-8 rounded bg-slate-950 border border-slate-700 p-0.5 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={selectedLayer.bgColor || ""}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, { bgColor: e.target.value })
                      }
                      placeholder="transparent or #0B1120E8"
                      className="flex-1 px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-[11px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateLayer(selectedLayer.id, { bgColor: "transparent" })
                      }
                      className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300"
                    >
                      None
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="block text-[9px] text-slate-500">
                      Radius
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={selectedLayer.borderRadius ?? 0}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          borderRadius: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-500">
                      Border px
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={selectedLayer.borderWidth ?? 0}
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          borderWidth: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-slate-500">
                      Border Col
                    </label>
                    <input
                      type="color"
                      value={
                        selectedLayer.borderColor &&
                        selectedLayer.borderColor.startsWith("#")
                          ? selectedLayer.borderColor.slice(0, 7)
                          : "#38BDF8"
                      }
                      onChange={(e) =>
                        updateLayer(selectedLayer.id, {
                          borderColor: e.target.value,
                        })
                      }
                      className="w-full h-[26px] rounded bg-slate-950 border border-slate-700 p-0.5 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
