"use client";

import { useEffect, useMemo, useState } from "react";
import type { HydratedMatch } from "@/lib/types";
import { getSportDefinition } from "@/sports/registry";
import type { FormattedMatchTime } from "@/sports/types";

export function useSyncedClock(
  match: HydratedMatch | null,
  serverTimeOffsetMs: number = 0
): FormattedMatchTime {
  const [tickNow, setTickNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!match?.clockRunning) return;
    setTickNow(Date.now());
    const interval = setInterval(() => {
      setTickNow(Date.now());
    }, 250);
    return () => clearInterval(interval);
  }, [match?.clockRunning, match?.clockStartedAt, match?.clockSeconds]);

  return useMemo(() => {
    if (!match) {
      return {
        totalSeconds: 0,
        displayClock: "00:00",
        minute: 1,
        stoppageMinute: 0,
        stoppageBadge: null,
        phaseShortLabel: "PRE",
        eventMinuteLabel: "1'",
      };
    }

    const sport = getSportDefinition(match.sportSlug);
    const syncedNowMs = tickNow + serverTimeOffsetMs;
    return sport.formatClock(
      {
        clockSeconds: match.clockSeconds,
        clockRunning: match.clockRunning,
        clockStartedAt: match.clockStartedAt,
        phase: match.phase,
        halfDurationMinutes: match.halfDurationMinutes,
        extraTimeDurationMinutes: match.extraTimeDurationMinutes,
        stoppageMinutes: match.stoppageMinutes,
      },
      syncedNowMs
    );
  }, [match, tickNow, serverTimeOffsetMs]);
}
