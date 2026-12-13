"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type {
  SponsorDTO,
  TemplateLayout,
  ThemePresetType,
} from "@/lib/types";
import { getBroadcastSurface, getFontClass } from "./broadcast-theme";

interface SponsorStripProps {
  sponsors: SponsorDTO[];
  layout: TemplateLayout;
  themePreset: ThemePresetType;
  forceVisible?: boolean;
}

export function SponsorStrip({
  sponsors,
  layout,
  themePreset,
  forceVisible,
}: SponsorStripProps) {
  const [index, setIndex] = useState(0);

  const visible =
    (forceVisible !== undefined
      ? forceVisible
      : layout.visibility.sponsorStrip &&
        layout.sponsorSettings.showRotatingStrip) && sponsors.length > 0;

  const current = sponsors[index % Math.max(1, sponsors.length)];
  const durationSec = Math.max(
    3,
    current?.displayDurationSec || layout.sponsorSettings.rotationIntervalSec || 10
  );

  useEffect(() => {
    if (!visible || sponsors.length <= 1) return;
    const timer = setTimeout(() => {
      setIndex((prev) => (prev + 1) % sponsors.length);
    }, durationSec * 1000);
    return () => clearTimeout(timer);
  }, [visible, sponsors.length, durationSec, index]);

  if (!visible || !current) return null;

  const surface = getBroadcastSurface(themePreset, layout);
  const fontClass = getFontClass(layout.fontFamily);

  return (
    <div
      className={`absolute bottom-[42px] right-[54px] z-20 pointer-events-none ${fontClass}`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 28, clipPath: "inset(0 0 0 100%)" }}
          animate={{ opacity: 1, x: 0, clipPath: "inset(0 0 0 0%)" }}
          exit={{ opacity: 0, x: -24, clipPath: "inset(0 100% 0 0)" }}
          transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
          className="flex items-center gap-3 px-4 py-2 broadcast-glass border"
          style={surface.panelStyle}
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-70">
            PARTNER
          </span>
          <img
            src={current.logoUrl}
            alt={current.name}
            className="h-[36px] max-w-[165px] object-contain"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
