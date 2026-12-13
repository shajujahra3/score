import type React from "react";
import type { MotionProps } from "framer-motion";
import type {
  AnimationStyle,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";

export function getFontClass(
  fontFamily: TemplateLayout["fontFamily"],
  isRtl: boolean = false
): string {
  if (isRtl) return "font-arabic";
  if (fontFamily === "cairo") return "font-arabic";
  if (fontFamily === "mono") return "font-mono";
  if (fontFamily === "inter") return "font-sans";
  return "font-display";
}

export interface BroadcastSurfaceTokens {
  panelStyle: React.CSSProperties;
  headerBg: string;
  badgeStyle: React.CSSProperties;
  highlightLine: string;
  radiusPx: number;
  skewClass: string;
  showSheen: boolean;
}

export function getBroadcastSurface(
  themePreset: ThemePresetType,
  layout: TemplateLayout,
  overrideAccent?: string
): BroadcastSurfaceTokens {
  const accent = overrideAccent || layout.accentColor;
  const borderAccent = overrideAccent || layout.borderColor || layout.accentColor;

  switch (themePreset) {
    case "CHAMPIONS_DARK":
      return {
        panelStyle: {
          background: `linear-gradient(135deg, #04081CF5 0%, ${layout.surfaceColor}F7 55%, #1E1B4BF2 100%)`,
          borderColor: `${borderAccent}88`,
          boxShadow: `0 22px 60px rgba(0,0,0,0.68), 0 0 32px ${borderAccent}33, inset 0 1px 0 rgba(255,255,255,0.22)`,
          color: layout.textColor,
          borderRadius: `${layout.cornerRadius + 2}px`,
        },
        headerBg: `linear-gradient(90deg, ${accent}38 0%, rgba(15,23,42,0.72) 100%)`,
        badgeStyle: {
          background: `linear-gradient(135deg, ${accent} 0%, ${layout.clockColor} 100%)`,
          color: "#050816",
        },
        highlightLine: `linear-gradient(90deg, transparent 0%, ${accent} 25%, ${layout.clockColor} 50%, ${accent} 75%, transparent 100%)`,
        radiusPx: layout.cornerRadius + 2,
        skewClass: "",
        showSheen: true,
      };

    case "CLEAN_MINIMAL":
      return {
        panelStyle: {
          background: `${layout.surfaceColor}EB`,
          borderColor: `${borderAccent}55`,
          boxShadow: "0 18px 46px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.12)",
          color: layout.textColor,
          borderRadius: `${layout.cornerRadius}px`,
        },
        headerBg: "rgba(255,255,255,0.05)",
        badgeStyle: {
          backgroundColor: accent,
          color: "#090D16",
        },
        highlightLine: accent,
        radiusPx: layout.cornerRadius,
        skewClass: "",
        showSheen: false,
      };

    case "BROADCAST_BOLD":
      return {
        panelStyle: {
          background: `linear-gradient(105deg, #09090BFA 0%, ${layout.surfaceColor}FA 70%, #18181BF5 100%)`,
          borderColor: `${borderAccent}CC`,
          boxShadow: `0 24px 62px rgba(0,0,0,0.75), inset 0 2px 0 ${borderAccent}`,
          color: layout.textColor,
          borderRadius: `${Math.max(2, layout.cornerRadius - 2)}px`,
        },
        headerBg: `linear-gradient(90deg, ${accent} 0%, ${accent}CC 100%)`,
        badgeStyle: {
          backgroundColor: "#09090B",
          color: layout.clockColor,
        },
        highlightLine: `linear-gradient(90deg, ${accent} 0%, ${layout.clockColor} 100%)`,
        radiusPx: Math.max(2, layout.cornerRadius - 2),
        skewClass: "-skew-x-3",
        showSheen: true,
      };

    case "FIFA_MODERN":
    default:
      return {
        panelStyle: {
          background: `linear-gradient(135deg, ${layout.surfaceColor}F5 0%, #111D38F2 65%, #070C1AF7 100%)`,
          borderColor: `${borderAccent}66`,
          boxShadow: `0 24px 64px rgba(0,0,0,0.62), 0 0 24px ${borderAccent}22, inset 0 1px 0 rgba(255,255,255,0.2)`,
          color: layout.textColor,
          borderRadius: `${layout.cornerRadius + 3}px`,
        },
        headerBg: "rgba(0,0,0,0.34)",
        badgeStyle: {
          backgroundColor: layout.clockColor,
          color: "#090D16",
        },
        highlightLine: `linear-gradient(90deg, ${accent} 0%, ${layout.clockColor} 55%, transparent 100%)`,
        radiusPx: layout.cornerRadius + 3,
        skewClass: "",
        showSheen: true,
      };
  }
}

/**
 * Dedicated styling tokens for Lower-Third banners using the user's custom
 * Lower-Third color palette (bgColor, bgSecondaryColor, textColor, subtitleColor,
 * badgeBgColor, badgeTextColor, borderColor).
 */
export function getLowerThirdSurface(
  themePreset: ThemePresetType,
  layout: TemplateLayout,
  overrideAccent?: string
): BroadcastSurfaceTokens & { subtitleColor: string; accent: string } {
  const lt = layout.lowerThird;
  const accent = overrideAccent || lt.borderColor || layout.accentColor;
  const base = getBroadcastSurface(themePreset, layout, accent);

  const bgGradient =
    themePreset === "CLEAN_MINIMAL"
      ? `${lt.bgColor}F2`
      : `linear-gradient(130deg, ${lt.bgColor}F7 0%, ${lt.bgSecondaryColor}F5 70%, ${lt.bgColor}FA 100%)`;

  return {
    ...base,
    accent,
    subtitleColor: lt.subtitleColor,
    panelStyle: {
      ...base.panelStyle,
      background: bgGradient,
      borderColor: `${accent}AA`,
      color: lt.textColor,
      boxShadow: `0 24px 64px rgba(0,0,0,0.64), 0 0 28px ${accent}2A, inset 0 1px 0 rgba(255,255,255,0.18)`,
    },
    badgeStyle: {
      backgroundColor: overrideAccent || lt.badgeBgColor,
      color: lt.badgeTextColor,
    },
    highlightLine: `linear-gradient(90deg, ${accent} 0%, ${lt.badgeBgColor} 55%, transparent 100%)`,
  };
}

export function getLowerThirdMotion(
  style: AnimationStyle,
  isRtl: boolean = false
): Pick<MotionProps, "initial" | "animate" | "exit" | "transition"> {
  const dirSign = isRtl ? 1 : -1;

  switch (style) {
    case "cinematic":
      return {
        initial: {
          opacity: 0,
          y: 52,
          scale: 0.92,
          clipPath: "inset(0 50% 0 50%)",
        },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          clipPath: "inset(0 0% 0 0%)",
        },
        exit: {
          opacity: 0,
          y: 26,
          scale: 0.95,
          clipPath: "inset(0 35% 0 35%)",
        },
        transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
      };

    case "snappy":
      return {
        initial: { opacity: 0, x: dirSign * 90, scale: 0.96 },
        animate: { opacity: 1, x: 0, scale: 1 },
        exit: { opacity: 0, x: -dirSign * 90, scale: 0.96 },
        transition: { type: "spring", stiffness: 360, damping: 28, mass: 0.85 },
      };

    case "minimal":
      return {
        initial: { opacity: 0, y: 24 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: 16 },
        transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
      };

    case "broadcast":
    default:
      return {
        initial: {
          opacity: 0,
          x: dirSign * 44,
          clipPath: isRtl ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)",
        },
        animate: {
          opacity: 1,
          x: 0,
          clipPath: "inset(0 0% 0 0%)",
        },
        exit: {
          opacity: 0,
          x: -dirSign * 36,
          clipPath: isRtl ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)",
        },
        transition: { duration: 0.52, ease: [0.19, 1, 0.22, 1] },
      };
  }
}

export function getSlateMotion(style: AnimationStyle): Pick<
  MotionProps,
  "initial" | "animate" | "exit" | "transition"
> {
  switch (style) {
    case "cinematic":
      return {
        initial: { opacity: 0, scale: 0.88, y: 40, clipPath: "inset(18% 0 18% 0)" },
        animate: { opacity: 1, scale: 1, y: 0, clipPath: "inset(0% 0 0% 0)" },
        exit: { opacity: 0, scale: 0.93, y: 20 },
        transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
      };
    case "snappy":
      return {
        initial: { opacity: 0, y: 65, scale: 0.94 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 40, scale: 0.96 },
        transition: { type: "spring", stiffness: 320, damping: 26 },
      };
    case "minimal":
      return {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: 14 },
        transition: { duration: 0.35, ease: "easeOut" },
      };
    case "broadcast":
    default:
      return {
        initial: { opacity: 0, y: 44, clipPath: "inset(0 0 100% 0)" },
        animate: { opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" },
        exit: { opacity: 0, y: 24, clipPath: "inset(0 0 100% 0)" },
        transition: { duration: 0.54, ease: [0.19, 1, 0.22, 1] },
      };
  }
}

export function getScorebugMotion(style: AnimationStyle): Pick<
  MotionProps,
  "initial" | "animate" | "exit" | "transition"
> {
  switch (style) {
    case "cinematic":
      return {
        initial: { opacity: 0, y: -32, clipPath: "inset(0 50% 0 50%)" },
        animate: { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0%)" },
        exit: { opacity: 0, y: -24, clipPath: "inset(0 50% 0 50%)" },
        transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
      };
    case "snappy":
      return {
        initial: { opacity: 0, y: -40, scale: 0.92 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -32, scale: 0.94 },
        transition: { type: "spring", stiffness: 350, damping: 25 },
      };
    case "minimal":
      return {
        initial: { opacity: 0, y: -14 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -14 },
        transition: { duration: 0.3, ease: "easeOut" },
      };
    case "broadcast":
    default:
      return {
        initial: { opacity: 0, x: -36, clipPath: "inset(0 100% 0 0)" },
        animate: { opacity: 1, x: 0, clipPath: "inset(0 0% 0 0)" },
        exit: { opacity: 0, x: -32, clipPath: "inset(0 100% 0 0)" },
        transition: { duration: 0.45, ease: [0.19, 1, 0.22, 1] },
      };
  }
}
