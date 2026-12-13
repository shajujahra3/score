"use client";

import React from "react";
import { motion } from "framer-motion";
import type { LogoOverlayConfig, TemplateLayout } from "@/lib/types";

function getPositionStyle(cfg: LogoOverlayConfig): React.CSSProperties {
  const x = Number.isFinite(cfg.offsetX) ? cfg.offsetX : 54;
  const y = Number.isFinite(cfg.offsetY) ? cfg.offsetY : 42;

  switch (cfg.position) {
    case "top-left":
      return { top: y, left: x };
    case "top-center":
      return { top: y, left: "50%", transform: "translateX(-50%)" };
    case "top-right":
      return { top: y, right: x };
    case "bottom-left":
      return { bottom: y, left: x };
    case "bottom-right":
    default:
      return { bottom: y, right: x };
  }
}

export function BackgroundImageLayer({ layout }: { layout: TemplateLayout }) {
  const bg = layout?.backgroundImage;
  if (!bg?.enabled || !bg?.url) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: Math.max(0, Math.min(1, bg.opacity ?? 1)) }}
      transition={{ duration: 0.45 }}
      className="absolute inset-0 z-10 pointer-events-none overflow-hidden"
    >
      <img
        src={bg.url}
        alt="Tournament Theme Background"
        className="w-full h-full"
        style={{
          objectFit: bg.fit || "cover",
        }}
      />
    </motion.div>
  );
}

export function BrandingLogosLayer({ layout }: { layout: TemplateLayout }) {
  const channel = layout?.channelLogo;
  const tournament = layout?.tournamentLogo;

  return (
    <>
      {/* Channel Watermark / Broadcast Bug */}
      {channel?.enabled && channel?.url && (
        <motion.div
          key={`channel-${channel.position}-${channel.url}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: Math.max(0, Math.min(1, channel.opacity ?? 0.9)), scale: 1 }}
          transition={{ duration: 0.4 }}
          className="absolute z-20 pointer-events-none"
          style={getPositionStyle(channel)}
        >
          <img
            src={channel.url}
            alt="Channel Logo"
            className="h-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
            style={{ width: `${Math.max(32, Math.min(520, channel.width ?? 140))}px` }}
          />
        </motion.div>
      )}

      {/* Tournament Logo Corner Overlay */}
      {tournament?.enabled && tournament?.url && !tournament?.showInlineScorebug && (
        <motion.div
          key={`tournament-${tournament.position}-${tournament.url}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{
            opacity: Math.max(0, Math.min(1, tournament.opacity ?? 0.95)),
            scale: 1,
          }}
          transition={{ duration: 0.4 }}
          className="absolute z-20 pointer-events-none"
          style={getPositionStyle(tournament)}
        >
          <img
            src={tournament.url}
            alt="Tournament Logo"
            className="h-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
            style={{
              width: `${Math.max(32, Math.min(520, tournament.width ?? 110))}px`,
            }}
          />
        </motion.div>
      )}
    </>
  );
}
