"use client";

import { useEffect } from "react";

const RELOAD_KEY = "score_chunk_reload_at";

function isChunkLoadFailure(msg: string): boolean {
  return (
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk") ||
    msg.includes("Failed to fetch dynamically imported module")
  );
}

/**
 * Automatically recovers open Studio / Overlay tabs once when a new production
 * deploy replaces hashed Next.js JS chunks in `.next/static/chunks`.
 */
export function ChunkErrorRecovery() {
  useEffect(() => {
    const triggerSafeReload = () => {
      try {
        const last = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
        // Guard against reload loops (max 1 automatic reload per 30 seconds)
        if (Date.now() - last < 30_000) return;
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      } catch {
        // ignore storage errors in restricted contexts
      }
      window.location.reload();
    };

    const onError = (event: ErrorEvent) => {
      const msg = String(event.message || event.error?.message || event.error?.name || "");
      if (isChunkLoadFailure(msg)) {
        triggerSafeReload();
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg = String(
        typeof reason === "string"
          ? reason
          : reason?.message || reason?.name || ""
      );
      if (isChunkLoadFailure(msg)) {
        triggerSafeReload();
      }
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
