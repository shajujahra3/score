"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Keyboard,
  Maximize2,
  Minimize2,
  Palette,
  Radio,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useMatchStream } from "@/hooks/useMatchStream";
import { useSyncedClock } from "@/hooks/useSyncedClock";
import type {
  BackgroundMode,
  CustomBannerKind,
  HydratedMatch,
  LineupEntryDTO,
  MatchEventDTO,
  PenaltyKickResultType,
  TemplateDTO,
} from "@/lib/types";
import { BroadcastCanvas } from "@/components/overlay/BroadcastCanvas";
import { ClockPanel } from "./ClockPanel";
import { QuickScorePanel } from "./QuickScorePanel";
import { PlayerFinder } from "./PlayerFinder";
import { SubstitutionPanel } from "./SubstitutionPanel";
import { PenaltyPanel } from "./PenaltyPanel";
import { CricketStudioPanel } from "./sports/CricketStudioPanel";
import { SetBasedStudioPanel } from "./sports/SetBasedStudioPanel";
import { BasketballStudioPanel } from "./sports/BasketballStudioPanel";
import { EventLogPanel } from "./EventLogPanel";
import { CustomBannersPanel } from "./CustomBannersPanel";
import { HotkeySettingsModal } from "./HotkeySettingsModal";
import {
  DEFAULT_HOTKEY_MAP,
  keyboardEventToCombo,
  loadHotkeys,
  saveHotkeys,
  type HotkeyActionId,
  type HotkeyMap,
} from "@/lib/hotkeys";
import { CONTROLLER_TOKEN_HEADER } from "@/lib/auth-token";

interface MatchSummary {
  id: number;
  title: string;
  status: string;
  homeScore: number;
  awayScore: number;
  homeTeam: { shortName: string; name: string };
  awayTeam: { shortName: string; name: string };
}

interface StudioConsoleProps {
  initialMatchId: number | "live";
  controlToken?: string;
  controllerMode?: boolean;
  onAccessRevoked?: (reason: string) => void;
}

export function StudioConsole({
  initialMatchId,
  controlToken,
  controllerMode = false,
  onAccessRevoked,
}: StudioConsoleProps) {
  const router = useRouter();
  const { match, connected, loading, serverTimeOffsetMs, setMatchDirect } =
    useMatchStream(initialMatchId);
  const clock = useSyncedClock(match, serverTimeOffsetMs);

  const [allMatches, setAllMatches] = useState<MatchSummary[]>([]);
  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hotkeysEnabled, setHotkeysEnabled] = useState(false);
  const [hotkeysModalOpen, setHotkeysModalOpen] = useState(false);
  const [hotkeys, setHotkeys] = useState<HotkeyMap>(DEFAULT_HOTKEY_MAP);
  const [recentUnassignedGoal, setRecentUnassignedGoal] =
    useState<MatchEventDTO | null>(null);
  const [preselectedSubOut, setPreselectedSubOut] =
    useState<LineupEntryDTO | null>(null);
  const [confirmDeleteMatch, setConfirmDeleteMatch] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setHotkeys(loadHotkeys());
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const updateHotkeys = useCallback((next: HotkeyMap) => {
    setHotkeys(next);
    saveHotkeys(next);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    if (controllerMode) return;
    Promise.all([
      fetch("/api/matches", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/templates", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([mData, tData]) => {
        if (Array.isArray(mData.matches)) setAllMatches(mData.matches);
        if (Array.isArray(tData.templates)) setTemplates(tData.templates);
      })
      .catch(() => {
        // non-fatal
      });
  }, [match?.id, controllerMode]);

  const mutate = useCallback(
    async (
      url: string,
      method: "POST" | "PATCH" | "DELETE" | "PUT",
      body?: unknown
    ): Promise<{ match?: HydratedMatch; event?: MatchEventDTO } | null> => {
      setBusy(true);
      try {
        const headers: Record<string, string> = {};
        if (body) headers["Content-Type"] = "application/json";
        if (controlToken) headers[CONTROLLER_TOKEN_HEADER] = controlToken;

        const res = await fetch(url, {
          method,
          headers: Object.keys(headers).length > 0 ? headers : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (res.status === 403 && errData.accessDenied && onAccessRevoked) {
            onAccessRevoked(
              errData.error ||
                "Your temporary control link was disabled by the administrator."
            );
            return null;
          }
          showToast(errData.error || `Request failed (${res.status})`);
          return null;
        }
        const data = await res.json();
        if (data.match) {
          setMatchDirect(data.match);
        }
        return data;
      } catch {
        showToast("Network error contacting Studio API");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [setMatchDirect, showToast, controlToken, onAccessRevoked]
  );

  const handleClockAction = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/clock`, "POST", payload);
    },
    [match, mutate]
  );

  const handleOverlayAction = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/overlay`, "POST", payload);
    },
    [match, mutate]
  );

  const handleQuickGoal = useCallback(
    async (
      teamId: number,
      variant: "GOAL" | "PENALTY_GOAL" | "OWN_GOAL" = "GOAL"
    ) => {
      if (!match) return;
      const res = await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: variant,
        teamId,
        triggerBanner: true,
      });
      if (res?.event) {
        setRecentUnassignedGoal(res.event);
        showToast("Goal logged! You can assign the scorer right below.");
      }
    },
    [match, mutate, showToast]
  );

  const handleManualScoreAdjust = useCallback(
    async (homeScore: number, awayScore: number) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: "SCORE_OVERRIDE",
        homeScore,
        awayScore,
        triggerBanner: false,
      });
    },
    [match, mutate]
  );

  const handleAssignGoalScorer = useCallback(
    async (
      eventId: number,
      playerId: number | null,
      assistPlayerId: number | null
    ) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events/${eventId}`, "PATCH", {
        playerId,
        secondaryPlayerId: assistPlayerId,
        refreshBanner: true,
      });
      showToast("Scorer updated on live overlay!");
    },
    [match, mutate, showToast]
  );

  const handlePlayerGoal = useCallback(
    async (entry: LineupEntryDTO) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: "GOAL",
        teamId: entry.teamId,
        playerId: entry.playerId,
        triggerBanner: true,
      });
      showToast(`GOAL: #${entry.jerseyNumber} ${entry.player.displayName || entry.player.name}`);
    },
    [match, mutate, showToast]
  );

  const handlePlayerYellow = useCallback(
    async (entry: LineupEntryDTO) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: "YELLOW_CARD",
        teamId: entry.teamId,
        playerId: entry.playerId,
        autoPromoteSecondYellow: true,
        triggerBanner: true,
      });
    },
    [match, mutate]
  );

  const handlePlayerRed = useCallback(
    async (entry: LineupEntryDTO) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: "RED_CARD",
        teamId: entry.teamId,
        playerId: entry.playerId,
        triggerBanner: true,
      });
    },
    [match, mutate]
  );

  const handleSubstitute = useCallback(
    async (payload: {
      teamId: number;
      playerInId: number;
      playerOutId: number;
    }) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events`, "POST", {
        eventType: "SUBSTITUTION",
        teamId: payload.teamId,
        playerId: payload.playerInId,
        secondaryPlayerId: payload.playerOutId,
        triggerBanner: true,
      });
      showToast("Substitution logged & broadcast banner triggered.");
    },
    [match, mutate, showToast]
  );

  const handleAddKick = useCallback(
    async (payload: {
      teamId: number;
      playerId: number | null;
      result: PenaltyKickResultType;
    }) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/penalties`, "POST", payload);
    },
    [match, mutate]
  );

  const handleDeleteKick = useCallback(
    async (kickId: number) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/penalties/${kickId}`, "DELETE");
    },
    [match, mutate]
  );

  const handleUndoLast = useCallback(async () => {
    if (!match) return;
    await mutate(`/api/matches/${match.id}/undo`, "POST");
    showToast("Undid last match event.");
  }, [match, mutate, showToast]);

  const handleSportAction = useCallback(
    async (action: Record<string, unknown>) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/sport-action`, "POST", action);
    },
    [match, mutate]
  );

  const handleUpdateEvent = useCallback(
    async (
      eventId: number,
      payload: {
        playerId?: number | null;
        secondaryPlayerId?: number | null;
        minute?: number;
        stoppageMinute?: number;
        notes?: string | null;
      }
    ) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events/${eventId}`, "PATCH", {
        ...payload,
        refreshBanner: true,
      });
      showToast("Event updated.");
    },
    [match, mutate, showToast]
  );

  const handleDeleteEvent = useCallback(
    async (eventId: number) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/events/${eventId}`, "DELETE");
      showToast("Event deleted & score recalculated.");
    },
    [match, mutate, showToast]
  );

  const handleDeleteCurrentMatch = useCallback(async () => {
    if (!match) return;
    if (!confirmDeleteMatch) {
      setConfirmDeleteMatch(true);
      setTimeout(() => setConfirmDeleteMatch(false), 4500);
      return;
    }
    const deletedId = match.id;
    const res = await mutate(`/api/matches/${deletedId}`, "DELETE");
    setConfirmDeleteMatch(false);
    if (res) {
      const remaining = allMatches.filter((m) => m.id !== deletedId);
      setAllMatches(remaining);
      showToast("Match deleted.");
      if (remaining.length > 0) {
        router.push(`/studio/${remaining[0].id}`);
      } else {
        router.push("/teams");
      }
    }
  }, [match, confirmDeleteMatch, mutate, allMatches, showToast, router]);

  const handleTriggerCustomBanner = useCallback(
    async (payload: {
      kind: CustomBannerKind;
      badge: string;
      title: string;
      subtitle?: string;
      accentColor?: string;
      durationMs: number;
      pinned: boolean;
    }) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/overlay`, "POST", {
        customBanner: payload,
      });
      showToast(`Banner live: ${payload.title}`);
    },
    [match, mutate, showToast]
  );

  const handleTriggerSponsorBanner = useCallback(
    async (payload: {
      sponsorId?: number;
      sponsorName: string;
      logoUrl: string;
      badge?: string;
      tagline?: string;
      bannerMode: "CARD" | "FULL_IMAGE";
      accentColor?: string;
      durationMs: number;
      pinned: boolean;
    }) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}/overlay`, "POST", {
        sponsorBanner: payload,
      });
      showToast(`Sponsor banner live: ${payload.sponsorName}`);
    },
    [match, mutate, showToast]
  );

  const handleUpdateMatchDurations = useCallback(
    async (payload: {
      halfDurationMinutes: number;
      extraTimeDurationMinutes: number;
    }) => {
      if (!match) return;
      await mutate(`/api/matches/${match.id}`, "PATCH", payload);
      showToast(
        `Match durations saved: ${payload.halfDurationMinutes}m half · ${payload.extraTimeDurationMinutes}m ET`
      );
    },
    [match, mutate, showToast]
  );

  // Guarded customizable keyboard shortcuts
  useEffect(() => {
    if (!hotkeysEnabled || hotkeysModalOpen || !match) return;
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

      const combo = keyboardEventToCombo(e);
      if (!combo) return;

      const matchedAction = (Object.keys(hotkeys) as HotkeyActionId[]).find(
        (actionId) => hotkeys[actionId] === combo
      );
      if (!matchedAction) return;

      e.preventDefault();
      switch (matchedAction) {
        case "CLOCK_TOGGLE":
          handleClockAction({
            action: match.clockRunning ? "pause" : "resume",
          });
          break;
        case "STOPPAGE_PLUS_ONE":
          handleClockAction({
            action: "set_stoppage",
            stoppageMinutes: Math.min(99, (match.stoppageMinutes || 0) + 1),
          });
          break;
        case "HOME_GOAL":
          handleQuickGoal(match.homeTeamId, "GOAL");
          break;
        case "AWAY_GOAL":
          handleQuickGoal(match.awayTeamId, "GOAL");
          break;
        case "UNDO_LAST":
          handleUndoLast();
          break;
        case "TOGGLE_SCOREBUG": {
          const currentlyVisible =
            match.overlayState.showScorebugOverride !== null &&
            match.overlayState.showScorebugOverride !== undefined
              ? match.overlayState.showScorebugOverride
              : Boolean(match.template?.layoutJson.visibility.scorebug ?? true);
          handleOverlayAction({ showScorebugOverride: !currentlyVisible });
          break;
        }
        case "CLEAN_FEED":
          handleOverlayAction({
            showScorebugOverride: false,
            clearBanner: true,
            lineupMode: "NONE",
            statusSlate: "NONE",
            showPenaltyTracker: false,
          });
          break;
        case "CLEAR_BANNERS":
          handleOverlayAction({
            clearBanner: true,
            lineupMode: "NONE",
            statusSlate: "NONE",
          });
          break;
        case "LINEUP_HOME":
          handleOverlayAction({
            lineupMode:
              match.overlayState.lineupMode === "HOME" ? "NONE" : "HOME",
          });
          break;
        case "LINEUP_AWAY":
          handleOverlayAction({
            lineupMode:
              match.overlayState.lineupMode === "AWAY" ? "NONE" : "AWAY",
          });
          break;
        case "LINEUP_BOTH":
          handleOverlayAction({
            lineupMode:
              match.overlayState.lineupMode === "BOTH" ? "NONE" : "BOTH",
          });
          break;
        case "SLATE_HALF_TIME":
          handleOverlayAction({
            statusSlate:
              match.overlayState.statusSlate === "HALF_TIME"
                ? "NONE"
                : "HALF_TIME",
          });
          break;
        case "SLATE_FULL_TIME":
          handleOverlayAction({
            statusSlate:
              match.overlayState.statusSlate === "FULL_TIME"
                ? "NONE"
                : "FULL_TIME",
          });
          break;
        case "TOGGLE_PENALTY_BUG":
          handleOverlayAction({
            showPenaltyTracker: !match.overlayState.showPenaltyTracker,
          });
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    hotkeysEnabled,
    hotkeysModalOpen,
    hotkeys,
    match,
    handleClockAction,
    handleQuickGoal,
    handleUndoLast,
    handleOverlayAction,
  ]);

  const copyOverlayUrl = (mode: "transparent" | "green" | "black" | "live") => {
    if (!match || typeof window === "undefined") return;
    const origin = window.location.origin;
    const url =
      mode === "live"
        ? `${origin}/overlay/live?bg=transparent`
        : `${origin}/overlay/${match.id}?bg=${mode}`;
    navigator.clipboard.writeText(url);
    setCopiedKey(mode);
    showToast(`Copied OBS URL: ${url}`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const setLiveBgOverride = (mode: BackgroundMode) => {
    handleOverlayAction({
      backgroundOverride:
        mode === "transparent"
          ? null
          : {
              mode,
              color: mode === "green" ? "#00FF00" : "#000000",
            },
    });
  };

  if (loading) {
    return (
      <div className="max-w-[1680px] mx-auto px-6 py-16 text-center text-slate-400">
        Connecting to broadcast studio stream...
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <div className="text-2xl font-display font-bold text-white">
          No Active Match Found
        </div>
        <p className="text-sm text-slate-400">
          Create teams and launch a match from the Teams &amp; Lineups console (or run{" "}
          <code className="text-sky-300">npm run db:setup</code> to seed sample soccer teams and a live match).
        </p>
        <Link
          href="/teams"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold"
        >
          Go to Teams &amp; Match Setup
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1680px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 border border-sky-500/50 text-sky-200 text-xs font-semibold shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top Operator Control Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Match Switcher (Admin) or Match Title Badge (Shared Controller) */}
          {controllerMode ? (
            <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white">
              {match.homeTeam.shortName} {match.homeScore}-{match.awayScore}{" "}
              {match.awayTeam.shortName} · {match.title}
            </div>
          ) : (
            <>
              <select
                value={match.id}
                onChange={(e) => {
                  setConfirmDeleteMatch(false);
                  router.push(`/studio/${e.target.value}`);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-semibold text-white max-w-[300px]"
              >
                {allMatches.length === 0 ? (
                  <option value={match.id}>
                    {match.homeTeam.shortName} vs {match.awayTeam.shortName} —{" "}
                    {match.title}
                  </option>
                ) : (
                  allMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.status}] {m.homeTeam.shortName} {m.homeScore}-
                      {m.awayScore} {m.awayTeam.shortName} · {m.title}
                    </option>
                  ))
                )}
              </select>

              {/* Delete Match Button (2-step safe confirm — Admin only) */}
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteCurrentMatch}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  confirmDeleteMatch
                    ? "bg-rose-600 border-rose-400 text-white"
                    : "bg-slate-800 hover:bg-rose-600/20 border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300"
                }`}
                title="Delete this match"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmDeleteMatch ? "Confirm Delete?" : "Delete"}</span>
              </button>
            </>
          )}

          {/* Go Live Status Toggle */}
          {!controllerMode && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                mutate(`/api/matches/${match.id}`, "PATCH", {
                  status: match.status === "LIVE" ? "PAUSED" : "LIVE",
                  makeExclusiveLive: true,
                })
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-colors ${
                match.status === "LIVE"
                  ? "bg-rose-600/20 border-rose-500/50 text-rose-300"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${match.status === "LIVE" ? "animate-pulse" : ""}`}
              />
              <span>{match.status === "LIVE" ? "ON AIR (LIVE)" : "GO LIVE"}</span>
            </button>
          )}

          {/* Realtime SSE indicator */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
              connected
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-rose-500/15 text-rose-300"
            }`}
          >
            {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{connected ? "SSE Synced" : "Reconnecting"}</span>
          </div>

          {/* Template Quick Switcher (Admin only) */}
          {!controllerMode && templates.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={match.templateId ?? ""}
                onChange={(e) =>
                  mutate(`/api/matches/${match.id}`, "PATCH", {
                    templateId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Right Controls: Copy OBS URLs, Background Mode, Preview & Hotkeys */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl bg-slate-950 border border-slate-800 p-0.5 text-[11px] font-bold">
            {(
              [
                ["transparent", "Transparent"],
                ["green", "Green"],
                ["black", "Black"],
                ["live", "/overlay/live"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => copyOverlayUrl(key)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                title={`Copy ${label} OBS Browser Source URL`}
              >
                {copiedKey === key ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 text-sky-400" />
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Live Background Override */}
          <div className="flex items-center rounded-xl bg-slate-950 border border-slate-800 p-0.5 text-[11px] font-bold">
            {(
              [
                ["transparent", "Alpha"],
                ["green", "Chroma"],
                ["black", "Black"],
              ] as Array<[BackgroundMode, string]>
            ).map(([mode, label]) => {
              const active =
                (mode === "transparent" && !match.overlayState.backgroundOverride) ||
                match.overlayState.backgroundOverride?.mode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLiveBgOverride(mode)}
                  className={`px-2 py-1 rounded-lg transition-colors ${
                    active
                      ? "bg-sky-500/20 text-sky-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center rounded-xl bg-slate-950 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setHotkeysEnabled((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                hotkeysEnabled
                  ? "bg-amber-500/20 text-amber-200"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Toggle live keyboard shortcuts ON/OFF"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>{hotkeysEnabled ? "Keys ON" : "Keys OFF"}</span>
            </button>
            <button
              type="button"
              onClick={() => setHotkeysModalOpen(true)}
              className="px-2 py-1 rounded-lg text-[11px] font-bold text-sky-300 hover:bg-slate-800 transition-colors"
              title="View & customize keyboard shortcuts"
            >
              List / Edit
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200"
          >
            {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Preview</span>
          </button>

          {/* Small Fullscreen Button for Control Panel */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Control Panel"}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Live Broadcast Program Monitor */}
      {showPreview && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
              Live Program Monitor (16:9 · 1920x1080 Broadcast Stage)
            </span>
            <Link
              href={`/overlay/${match.id}?bg=black`}
              target="_blank"
              className="text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              Open Fullscreen Overlay →
            </Link>
          </div>
          <div
            className="relative w-full aspect-video max-h-[340px] mx-auto rounded-xl overflow-hidden border border-slate-800"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 30%, #1e293b 0%, #090d16 100%)",
            }}
          >
            <BroadcastCanvas
              match={match}
              serverTimeOffsetMs={serverTimeOffsetMs}
              contained
            />
          </div>
        </div>
      )}

      {/* Main Operator Workspace (Sport-Aware Dispatch) */}
      {match.sportSlug !== "soccer" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start">
          <div className="space-y-4">
            {match.sportSlug === "cricket" ? (
              <CricketStudioPanel
                match={match}
                busy={busy}
                onSportAction={handleSportAction}
                onUndo={handleUndoLast}
              />
            ) : match.sportSlug === "basketball" ? (
              <BasketballStudioPanel
                match={match}
                busy={busy}
                serverTimeOffsetMs={serverTimeOffsetMs}
                onSportAction={handleSportAction}
                onUndo={handleUndoLast}
              />
            ) : (
              <SetBasedStudioPanel
                match={match}
                busy={busy}
                onSportAction={handleSportAction}
                onUndo={handleUndoLast}
              />
            )}

            <CustomBannersPanel
              match={match}
              busy={busy}
              onTriggerCustomBanner={handleTriggerCustomBanner}
              onTriggerSponsorBanner={handleTriggerSponsorBanner}
              onHideBanner={() => handleOverlayAction({ clearBanner: true })}
            />
          </div>

          <EventLogPanel
            match={match}
            busy={busy}
            onUndoLast={handleUndoLast}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 xl:grid-cols-[330px_1fr_340px] gap-4 items-start">
        {/* Column 1: Clock & Broadcast Slates */}
        <ClockPanel
          match={match}
          clock={clock}
          busy={busy}
          onClockAction={handleClockAction}
          onOverlayAction={handleOverlayAction}
          onUpdateMatchDurations={handleUpdateMatchDurations}
        />

        {/* Column 2: Quick Goals, Fast Player Finder, Subs, Penalties */}
        <div className="space-y-4">
          <QuickScorePanel
            match={match}
            busy={busy}
            recentUnassignedGoal={recentUnassignedGoal}
            onQuickGoal={handleQuickGoal}
            onManualScoreAdjust={handleManualScoreAdjust}
            onAssignGoalScorer={handleAssignGoalScorer}
            onDismissRecentGoal={() => setRecentUnassignedGoal(null)}
          />

          <PlayerFinder
            match={match}
            busy={busy}
            onPlayerGoal={handlePlayerGoal}
            onPlayerYellow={handlePlayerYellow}
            onPlayerRed={handlePlayerRed}
            onSelectForSubOut={(entry) => setPreselectedSubOut(entry)}
          />

          <CustomBannersPanel
            match={match}
            busy={busy}
            onTriggerCustomBanner={handleTriggerCustomBanner}
            onTriggerSponsorBanner={handleTriggerSponsorBanner}
            onHideBanner={() => handleOverlayAction({ clearBanner: true })}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SubstitutionPanel
              match={match}
              busy={busy}
              preselectedOut={preselectedSubOut}
              onClearPreselectedOut={() => setPreselectedSubOut(null)}
              onSubstitute={handleSubstitute}
            />

            <PenaltyPanel
              match={match}
              busy={busy}
              onAddKick={handleAddKick}
              onDeleteKick={handleDeleteKick}
            />
          </div>
        </div>

        {/* Column 3: Chronological Event Log & Undo */}
        <EventLogPanel
          match={match}
          busy={busy}
          onUndoLast={handleUndoLast}
          onUpdateEvent={handleUpdateEvent}
          onDeleteEvent={handleDeleteEvent}
        />
      </div>
      )}

      <HotkeySettingsModal
        open={hotkeysModalOpen}
        onClose={() => setHotkeysModalOpen(false)}
        enabled={hotkeysEnabled}
        onToggleEnabled={setHotkeysEnabled}
        hotkeys={hotkeys}
        onChangeHotkeys={updateHotkeys}
      />
    </div>
  );
}
