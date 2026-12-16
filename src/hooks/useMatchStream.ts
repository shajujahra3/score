"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HydratedMatch } from "@/lib/types";

interface UseMatchStreamResult {
  match: HydratedMatch | null;
  connected: boolean;
  loading: boolean;
  error: string | null;
  serverTimeOffsetMs: number;
  refresh: () => Promise<void>;
  setMatchDirect: (next: HydratedMatch) => void;
}

export function useMatchStream(
  matchIdOrLive: number | "live" | `user:${string}` | null
): UseMatchStreamResult {
  const [match, setMatch] = useState<HydratedMatch | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [serverTimeOffsetMs, setServerTimeOffsetMs] = useState(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyMatchPayload = useCallback((next: HydratedMatch | null) => {
    if (next?.serverTime) {
      const serverMs = new Date(next.serverTime).getTime();
      if (!Number.isNaN(serverMs)) {
        setServerTimeOffsetMs(serverMs - Date.now());
      }
    }
    setMatch(next);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    if (matchIdOrLive === null) return;
    try {
      const url =
        matchIdOrLive === "live"
          ? "/api/matches/live"
          : typeof matchIdOrLive === "string" && matchIdOrLive.startsWith("user:")
            ? `/api/matches/live/user/${encodeURIComponent(matchIdOrLive.slice(5))}`
            : `/api/matches/${matchIdOrLive}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 404) {
          setMatch(null);
          setLoading(false);
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { match: HydratedMatch | null };
      applyMatchPayload(data.match);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load match");
      setLoading(false);
    }
  }, [matchIdOrLive, applyMatchPayload]);

  useEffect(() => {
    if (matchIdOrLive === null) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let source: EventSource | null = null;
    let retryAttempt = 0;

    const connect = () => {
      if (cancelled) return;
      const streamUrl =
        matchIdOrLive === "live"
          ? "/api/matches/live/stream"
          : typeof matchIdOrLive === "string" && matchIdOrLive.startsWith("user:")
            ? `/api/matches/live/user/${encodeURIComponent(matchIdOrLive.slice(5))}/stream`
            : `/api/matches/${matchIdOrLive}/stream`;

      source = new EventSource(streamUrl);

      source.onopen = () => {
        if (cancelled) return;
        retryAttempt = 0;
        setConnected(true);
        setError(null);
      };

      const handleEvent = (ev: MessageEvent) => {
        if (cancelled) return;
        try {
          const parsed = JSON.parse(ev.data) as {
            match: HydratedMatch | null;
          };
          applyMatchPayload(parsed.match);
        } catch {
          // ignore malformed SSE payloads
        }
      };

      source.addEventListener("snapshot", handleEvent);
      source.addEventListener("state_update", handleEvent);
      source.addEventListener("live_match_changed", handleEvent);

      source.onerror = () => {
        if (cancelled) return;
        setConnected(false);
        source?.close();
        const delay = Math.min(8000, 750 * Math.pow(1.6, retryAttempt));
        retryAttempt += 1;
        retryTimerRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      cancelled = true;
      source?.close();
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [matchIdOrLive, applyMatchPayload]);

  return {
    match,
    connected,
    loading,
    error,
    serverTimeOffsetMs,
    refresh,
    setMatchDirect: applyMatchPayload,
  };
}
