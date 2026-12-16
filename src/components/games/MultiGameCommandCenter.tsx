"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  LayoutGrid,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Sliders,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const SPORT_META: Record<
  string,
  { label: string; short: string; badgeClass: string; defaultTitle: string }
> = {
  soccer: {
    label: "Football / Soccer",
    short: "FOOTBALL",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    defaultTitle: "Matchday Live",
  },
  cricket: {
    label: "Cricket",
    short: "CRICKET",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    defaultTitle: "T20 Championship",
  },
  padel: {
    label: "Padel",
    short: "PADEL",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    defaultTitle: "Padel Open · Court 1",
  },
  badminton: {
    label: "Badminton",
    short: "BADMINTON",
    badgeClass: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    defaultTitle: "Badminton Masters · Court 1",
  },
  volleyball: {
    label: "Volleyball",
    short: "VOLLEYBALL",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    defaultTitle: "Volleyball League",
  },
  basketball: {
    label: "Basketball",
    short: "BASKETBALL",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    defaultTitle: "Basketball Arena Live",
  },
};

interface MatchRow {
  id: number;
  title: string;
  venue: string | null;
  status: "SCHEDULED" | "LIVE" | "PAUSED" | "FINISHED";
  phase: string;
  homeScore: number;
  awayScore: number;
  sportStateJson?: Record<string, unknown> | null;
  sport: { id: number; slug: string; name: string };
  homeTeam: {
    id: number;
    name: string;
    shortName: string;
    primaryColor: string;
    logoUrl: string | null;
  };
  awayTeam: {
    id: number;
    name: string;
    shortName: string;
    primaryColor: string;
    logoUrl: string | null;
  };
  owner?: { id: number; username: string; displayName: string } | null;
  controllers?: Array<{
    userId: number;
    user: { id: number; username: string; displayName: string; role: string };
  }>;
}

interface TeamOption {
  id: number;
  name: string;
  shortName: string;
  sport: { slug: string; name: string };
}

interface TemplateOption {
  id: number;
  name: string;
  sport?: { slug: string };
}

interface CurrentUserInfo {
  id: number;
  username: string;
  displayName: string;
  role: "SUPER_ADMIN" | "PRODUCER" | "OPERATOR";
  allowedSports: string[];
  maxLiveGames: number;
}

function summarizeCardScore(m: MatchRow): string {
  const slug = m.sport.slug;
  const st = (m.sportStateJson || {}) as Record<string, unknown>;
  if (slug === "cricket") {
    const runs = Number(st.runs ?? m.homeScore ?? 0);
    const wickets = Number(st.wickets ?? 0);
    const legalBalls = Number(st.legalBalls ?? 0);
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
    const battingSide = st.battingSide === "away" ? m.awayTeam.shortName : m.homeTeam.shortName;
    return `${battingSide} ${runs}/${wickets} (${overs} ov)`;
  }
  if (slug === "padel") {
    const setsH = Number(st.setsHome ?? m.homeScore ?? 0);
    const setsA = Number(st.setsAway ?? m.awayScore ?? 0);
    const gH = Number(st.gamesHome ?? 0);
    const gA = Number(st.gamesAway ?? 0);
    return `Sets ${setsH}-${setsA} · Games ${gH}-${gA}`;
  }
  if (slug === "badminton" || slug === "volleyball") {
    const setsH = Number(st.setsHome ?? m.homeScore ?? 0);
    const setsA = Number(st.setsAway ?? m.awayScore ?? 0);
    const pH = Number(st.pointsHome ?? 0);
    const pA = Number(st.pointsAway ?? 0);
    return `Sets ${setsH}-${setsA} · Pts ${pH}-${pA}`;
  }
  if (slug === "basketball") {
    const q = Number(st.quarter ?? 1);
    const qLabel = q <= 4 ? `Q${q}` : `OT${q - 4}`;
    return `${m.homeScore} - ${m.awayScore} · ${qLabel}`;
  }
  return `${m.homeScore} - ${m.awayScore}`;
}

export function MultiGameCommandCenter() {
  const [user, setUser] = useState<CurrentUserInfo | null>(null);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [sportFilter, setSportFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create Game Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newSport, setNewSport] = useState("cricket");
  const [newTitle, setNewTitle] = useState("T20 Championship");
  const [newVenue, setNewVenue] = useState("");
  const [newHomeId, setNewHomeId] = useState<number>(0);
  const [newAwayId, setNewAwayId] = useState<number>(0);
  const [newTemplateId, setNewTemplateId] = useState<number>(0);
  const [goLiveNow, setGoLiveNow] = useState(true);
  // Sport config overrides
  const [cricketOvers, setCricketOvers] = useState(20);
  const [bestOfSets, setBestOfSets] = useState(3);
  const [goldenPoint, setGoldenPoint] = useState(true);
  const [targetPoints, setTargetPoints] = useState(21);
  const [quarterMinutes, setQuarterMinutes] = useState(10);
  const [creating, setCreating] = useState(false);

  // Assign Controllers Modal
  const [assignMatch, setAssignMatch] = useState<MatchRow | null>(null);
  const [assignedControllers, setAssignedControllers] = useState<
    Array<{
      id: number;
      userId: number;
      user: { id: number; username: string; displayName: string; role: string };
    }>
  >([]);
  const [availableUsers, setAvailableUsers] = useState<
    Array<{ id: number; username: string; displayName: string; role: string }>
  >([]);
  const [selectedUserId, setSelectedUserId] = useState<number>(0);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, mRes, tRes, tplRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/teams", { cache: "no-store" }),
        fetch("/api/templates", { cache: "no-store" }),
      ]);
      const [meData, mData, tData, tplData] = await Promise.all([
        meRes.json(),
        mRes.json(),
        tRes.json(),
        tplRes.json(),
      ]);
      if (meData.authenticated && meData.user) setUser(meData.user);
      setMatches(mData.matches || []);
      setTeams(tData.teams || []);
      setTemplates(tplData.templates || []);
    } catch {
      setError("Failed to refresh multi-game dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 8000);
    return () => clearInterval(timer);
  }, [loadAll]);

  const allowedSports = useMemo(() => {
    const all = Object.keys(SPORT_META);
    if (!user || user.role === "SUPER_ADMIN" || user.allowedSports.includes("*")) {
      return all;
    }
    return all.filter((s) => user.allowedSports.includes(s));
  }, [user]);

  const sportTeams = useMemo(
    () => teams.filter((t) => t.sport.slug === newSport),
    [teams, newSport]
  );

  const sportTemplates = useMemo(
    () => templates.filter((t) => !t.sport || t.sport.slug === newSport),
    [templates, newSport]
  );

  useEffect(() => {
    if (sportTeams.length >= 2) {
      if (!sportTeams.some((t) => t.id === newHomeId)) {
        setNewHomeId(sportTeams[0].id);
      }
      if (!sportTeams.some((t) => t.id === newAwayId) || newAwayId === newHomeId) {
        setNewAwayId(sportTeams[1].id);
      }
    } else {
      setNewHomeId(sportTeams[0]?.id ?? 0);
      setNewAwayId(0);
    }
  }, [sportTeams, newHomeId, newAwayId]);

  const filteredMatches = useMemo(() => {
    if (sportFilter === "all") return matches;
    return matches.filter((m) => m.sport.slug === sportFilter);
  }, [matches, sportFilter]);

  const liveCount = useMemo(
    () => matches.filter((m) => m.status === "LIVE").length,
    [matches]
  );

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleStatusChange = async (
    matchId: number,
    status: "LIVE" | "PAUSED" | "FINISHED"
  ) => {
    try {
      await fetch(`/api/matches/${matchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, makeExclusiveLive: false }),
      });
      await loadAll();
    } catch {
      setError("Failed to update match status");
    }
  };

  const handleDeleteMatch = async (m: MatchRow) => {
    if (!confirm(`Delete match "${m.title}" (${m.homeTeam.shortName} vs ${m.awayTeam.shortName})?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/matches/${m.id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Delete failed");
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHomeId || !newAwayId || newHomeId === newAwayId) {
      setError("Select two different teams for this sport (create teams in Teams & Lineups first if empty).");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const sportConfig: Record<string, unknown> = {};
      if (newSport === "cricket") {
        sportConfig.oversPerInnings = cricketOvers;
      } else if (newSport === "padel") {
        sportConfig.bestOfSets = bestOfSets;
        sportConfig.goldenPoint = goldenPoint;
      } else if (newSport === "badminton") {
        sportConfig.bestOfSets = bestOfSets;
        sportConfig.targetPoints = targetPoints;
      } else if (newSport === "volleyball") {
        sportConfig.bestOfSets = bestOfSets;
      } else if (newSport === "basketball") {
        sportConfig.quarterMinutes = quarterMinutes;
      }

      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sportSlug: newSport,
          title: newTitle.trim() || SPORT_META[newSport]?.defaultTitle || "Live Match",
          venue: newVenue.trim() || null,
          homeTeamId: newHomeId,
          awayTeamId: newAwayId,
          templateId: newTemplateId || null,
          goLiveNow,
          makeExclusiveLive: false,
          sportConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to launch game");
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to launch game");
    } finally {
      setCreating(false);
    }
  };

  const openAssignModal = async (m: MatchRow) => {
    setAssignMatch(m);
    try {
      const res = await fetch(`/api/matches/${m.id}/controllers`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setAssignedControllers(data.controllers || []);
        setAvailableUsers(data.availableUsers || []);
        setSelectedUserId(data.availableUsers?.[0]?.id ?? 0);
      }
    } catch {
      // ignore
    }
  };

  const handleAssignUser = async () => {
    if (!assignMatch || !selectedUserId) return;
    const res = await fetch(`/api/matches/${assignMatch.id}/controllers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: selectedUserId }),
    });
    if (res.ok) {
      await openAssignModal(assignMatch);
      await loadAll();
    }
  };

  const handleRemoveController = async (userId: number) => {
    if (!assignMatch) return;
    await fetch(`/api/matches/${assignMatch.id}/controllers?userId=${userId}`, {
      method: "DELETE",
    });
    await openAssignModal(assignMatch);
    await loadAll();
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <main className="max-w-[1680px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-widest mb-1">
            <LayoutGrid className="w-4 h-4" />
            Multi-Game & Multi-Court Broadcast Hub · {liveCount} Live Simultaneously
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white tracking-wide">
            Live Games, Sports & Assigned Operators
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Run Football, Cricket, Padel, Badminton, Volleyball & Basketball at the same time — each game has its own independent Studio & OBS/vMix Overlay URL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={() =>
                copyText(
                  "user-live",
                  `${origin}/overlay/u/${user.username}/live?bg=transparent`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-emerald-300"
            >
              {copiedId === "user-live" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedId === "user-live"
                ? "Copied My Live URL!"
                : `My Live Overlay (/u/${user.username})`}
            </button>
          )}

          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              const firstSport = allowedSports[0] || "soccer";
              setNewSport(firstSport);
              setNewTitle(SPORT_META[firstSport]?.defaultTitle || "Live Match");
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
          >
            <Plus className="w-4 h-4" />
            Launch New Game
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sport Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSportFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
            sportFilter === "all"
              ? "bg-sky-500/20 border-sky-500/50 text-sky-200"
              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
          }`}
        >
          All Sports ({matches.length})
        </button>
        {allowedSports.map((slug) => {
          const count = matches.filter((m) => m.sport.slug === slug).length;
          return (
            <button
              key={slug}
              type="button"
              onClick={() => setSportFilter(slug)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                sportFilter === slug
                  ? "bg-sky-500/20 border-sky-500/50 text-sky-200"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {SPORT_META[slug]?.label ?? slug} ({count})
            </button>
          );
        })}
      </div>

      {/* Matches Grid */}
      {filteredMatches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-3">
          <Radio className="w-10 h-10 text-slate-600 mx-auto" />
          <div className="text-slate-300 font-semibold">No games found for this filter</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &quot;Launch New Game&quot; to start a Cricket, Padel, Badminton, Volleyball, Basketball, or Football broadcast.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredMatches.map((m) => {
            const meta = SPORT_META[m.sport.slug] || SPORT_META.soccer;
            const overlayUrl = `${origin}/overlay/${m.id}?bg=transparent`;
            return (
              <div
                key={m.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                  m.status === "LIVE"
                    ? "bg-slate-900/90 border-emerald-500/35 shadow-lg shadow-emerald-950/20"
                    : "bg-slate-900/60 border-slate-800"
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Sport + Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-black tracking-widest px-2.5 py-0.5 rounded-full border uppercase ${meta.badgeClass}`}
                    >
                      {meta.short}
                    </span>

                    <div className="flex items-center gap-2">
                      {m.owner && (
                        <span className="text-[11px] text-slate-400 font-mono">
                          @{m.owner.username}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          m.status === "LIVE"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : m.status === "PAUSED"
                              ? "bg-amber-500/20 text-amber-300"
                              : m.status === "FINISHED"
                                ? "bg-slate-800 text-slate-400"
                                : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {m.status === "LIVE" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        )}
                        {m.status}
                      </span>
                    </div>
                  </div>

                  {/* Title & Venue */}
                  <div>
                    <div className="font-bold text-white text-base leading-snug">
                      {m.title}
                    </div>
                    {m.venue && (
                      <div className="text-xs text-slate-400 mt-0.5">{m.venue}</div>
                    )}
                  </div>

                  {/* Matchup Scoreboard Box */}
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800/90 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-6 rounded-sm shrink-0"
                          style={{ background: m.homeTeam.primaryColor }}
                        />
                        <span className="font-bold text-sm text-white truncate">
                          {m.homeTeam.name}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-500">vs</span>
                      <div className="flex items-center gap-2 min-w-0 justify-end">
                        <span className="font-bold text-sm text-white truncate text-right">
                          {m.awayTeam.name}
                        </span>
                        <span
                          className="w-2.5 h-6 rounded-sm shrink-0"
                          style={{ background: m.awayTeam.primaryColor }}
                        />
                      </div>
                    </div>
                    <div className="text-center font-display font-black text-lg text-sky-300 tracking-wide">
                      {summarizeCardScore(m)}
                    </div>
                  </div>

                  {/* Assigned Operators */}
                  {m.controllers && m.controllers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                      <span>Operators:</span>
                      {m.controllers.map((c) => (
                        <span
                          key={c.userId}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono"
                        >
                          @{c.user.username}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/studio/${m.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      Control Studio
                    </Link>

                    <Link
                      href={`/overlay/${m.id}?bg=black`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Overlay
                    </Link>

                    <button
                      type="button"
                      onClick={() => copyText(`ov-${m.id}`, overlayUrl)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Copy OBS Browser Source URL (transparent)"
                    >
                      {copiedId === `ov-${m.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {m.status !== "LIVE" ? (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(m.id, "LIVE")}
                        className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300"
                        title="Set LIVE (runs simultaneously alongside other live games)"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(m.id, "PAUSED")}
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300"
                        title="Pause match"
                      >
                        <Pause className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openAssignModal(m)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                      title="Assign operator users to control this game"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteMatch(m)}
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                      title="Delete game"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Launch New Game Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateGame}
            className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-black text-xl text-white">
                Launch New Live Game
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Select Sport
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {allowedSports.map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      setNewSport(slug);
                      setNewTitle(SPORT_META[slug]?.defaultTitle || "Live Match");
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                      newSport === slug
                        ? "bg-sky-500/20 border-sky-400 text-white"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {SPORT_META[slug]?.label ?? slug}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Match / Court Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Venue / Court (Optional)
                </label>
                <input
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="e.g. Court 1 / Main Arena"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
            </div>

            {sportTeams.length < 2 ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                You need at least 2 teams for{" "}
                <strong>{SPORT_META[newSport]?.label}</strong>. Go to{" "}
                <Link href="/teams" className="underline font-bold">
                  Teams & Lineups
                </Link>{" "}
                to add teams for this sport.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Side A / Home Team
                  </label>
                  <select
                    value={newHomeId}
                    onChange={(e) => setNewHomeId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  >
                    {sportTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Side B / Away Team
                  </label>
                  <select
                    value={newAwayId}
                    onChange={(e) => setNewAwayId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  >
                    {sportTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Sport-Specific Quick Settings */}
            {newSport === "cricket" && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Overs per Innings
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={cricketOvers}
                    onChange={(e) => setCricketOvers(Number(e.target.value) || 20)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div className="flex items-end gap-1.5">
                  {[10, 20, 50].map((ov) => (
                    <button
                      key={ov}
                      type="button"
                      onClick={() => setCricketOvers(ov)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                        cricketOvers === ov
                          ? "bg-amber-500/20 border-amber-400 text-amber-200"
                          : "bg-slate-900 border-slate-700 text-slate-400"
                      }`}
                    >
                      {ov === 50 ? "ODI 50" : `T${ov}`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {newSport === "padel" && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Best of Sets</label>
                  <select
                    value={bestOfSets}
                    onChange={(e) => setBestOfSets(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value={1}>1 Set</option>
                    <option value={3}>Best of 3 Sets</option>
                    <option value={5}>Best of 5 Sets</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200 pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={goldenPoint}
                    onChange={(e) => setGoldenPoint(e.target.checked)}
                    className="rounded"
                  />
                  Golden Point at 40-40
                </label>
              </div>
            )}

            {newSport === "badminton" && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Best of Games</label>
                  <select
                    value={bestOfSets}
                    onChange={(e) => setBestOfSets(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  >
                    <option value={1}>1 Game</option>
                    <option value={3}>Best of 3 Games</option>
                    <option value={5}>Best of 5 Games</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Points per Game</label>
                  <input
                    type="number"
                    min={11}
                    max={30}
                    value={targetPoints}
                    onChange={(e) => setTargetPoints(Number(e.target.value) || 21)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>
            )}

            {newSport === "volleyball" && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <label className="block text-xs text-slate-400 mb-1">Match Format</label>
                <select
                  value={bestOfSets}
                  onChange={(e) => setBestOfSets(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white"
                >
                  <option value={3}>Best of 3 Sets (25 / 25 / 15)</option>
                  <option value={5}>Best of 5 Sets (25 / 25 / 25 / 25 / 15)</option>
                </select>
              </div>
            )}

            {newSport === "basketball" && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <label className="block text-xs text-slate-400 mb-1">
                  Quarter Duration (Minutes)
                </label>
                <div className="flex gap-2">
                  {[8, 10, 12].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setQuarterMinutes(mins)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        quarterMinutes === mins
                          ? "bg-orange-500/20 border-orange-400 text-orange-200"
                          : "bg-slate-900 border-slate-700 text-slate-400"
                      }`}
                    >
                      {mins} min {mins === 10 ? "(FIBA)" : mins === 12 ? "(NBA)" : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sportTemplates.length > 0 && (
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Broadcast Template
                </label>
                <select
                  value={newTemplateId}
                  onChange={(e) => setNewTemplateId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value={0}>Default Sport Template</option>
                  {sportTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={goLiveNow}
                onChange={(e) => setGoLiveNow(e.target.checked)}
                className="rounded"
              />
              Set LIVE immediately (runs concurrently with other live games)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating || sportTeams.length < 2}
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs disabled:opacity-40"
              >
                {creating ? "Launching..." : "Launch Game"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Operators Modal */}
      {assignMatch && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-white text-base">
                  Assign Operators · {assignMatch.title}
                </h2>
                <p className="text-xs text-slate-400">
                  Assigned users can open this match in Operator Studio simultaneously.
                </p>
              </div>
              <button
                onClick={() => setAssignMatch(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(Number(e.target.value))}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName} (@{u.username} · {u.role})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAssignUser}
                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
              >
                Assign
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Currently Assigned ({assignedControllers.length})
              </div>
              {assignedControllers.length === 0 ? (
                <div className="text-xs text-slate-500 py-2">
                  No additional operators assigned yet.
                </div>
              ) : (
                assignedControllers.map((c) => (
                  <div
                    key={c.userId}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {c.user.displayName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        @{c.user.username} · {c.user.role}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveController(c.userId)}
                      className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
