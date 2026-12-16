"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  ListChecks,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import type { PlayerDTO, TeamDTO, TemplateDTO } from "@/lib/types";
import { SPORT_CATALOG } from "@/sports/registry";
import { TeamEditorModal } from "./TeamEditorModal";

interface TeamWithPlayers extends TeamDTO {
  sport?: { id: number; slug: string; name: string };
  players: PlayerDTO[];
}

interface MatchListItem {
  id: number;
  title: string;
  venue: string | null;
  status: string;
  phase: string;
  homeScore: number;
  awayScore: number;
  homeTeamId?: number;
  awayTeamId?: number;
  homeTeam: { id?: number; name: string; shortName: string; primaryColor: string };
  awayTeam: { id?: number; name: string; shortName: string; primaryColor: string };
}

interface DraftPlayer {
  jerseyNumber: number;
  name: string;
  position: string;
  isStarter: boolean;
}

interface DraftTeam {
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  logoUrl: string;
  players: DraftPlayer[];
}

const SAMPLE_CSV = `team_name,short_name,primary_color,secondary_color,jersey_number,player_name,position,is_starter
Al-Qadsia SC,QAD,#F59E0B,#111827,1,Khaled Al-Rashidi,GK,true
Al-Qadsia SC,QAD,#F59E0B,#111827,4,Khaled Ibrahim,DEF,true
Al-Qadsia SC,QAD,#F59E0B,#111827,10,Bader Al-Mutawa,FWD,true
Al-Qadsia SC,QAD,#F59E0B,#111827,9,Eid Al-Rashidi,FWD,true
Al-Arabi SC,ARA,#16A34A,#052E16,1,Sulaiman Abdulghafoor,GK,true
Al-Arabi SC,ARA,#16A34A,#052E16,7,Bandar Al-Salama,MID,true
Al-Arabi SC,ARA,#16A34A,#052E16,9,Hamza Khabba,FWD,true
Al-Arabi SC,ARA,#16A34A,#052E16,14,Ali Khalaf,MID,false`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      name: "Real Madrid CF",
      shortName: "RMA",
      primaryColor: "#E2E8F0",
      secondaryColor: "#1E293B",
      textColor: "#0F172A",
      players: [
        { jerseyNumber: 1, name: "Thibaut Courtois", position: "GK", isStarter: true },
        { jerseyNumber: 5, name: "Jude Bellingham", position: "MID", isStarter: true },
        { jerseyNumber: 7, name: "Vinicius Junior", position: "FWD", isStarter: true },
        { jerseyNumber: 9, name: "Kylian Mbappe", position: "FWD", isStarter: true },
        { jerseyNumber: 10, name: "Luka Modric", position: "MID", isStarter: false },
      ],
    },
    {
      name: "Manchester City",
      shortName: "MCI",
      primaryColor: "#38BDF8",
      secondaryColor: "#0C4A6E",
      textColor: "#FFFFFF",
      players: [
        { jerseyNumber: 31, name: "Ederson Moraes", position: "GK", isStarter: true },
        { jerseyNumber: 16, name: "Rodri Hernandez", position: "MID", isStarter: true },
        { jerseyNumber: 17, name: "Kevin De Bruyne", position: "MID", isStarter: true },
        { jerseyNumber: 9, name: "Erling Haaland", position: "FWD", isStarter: true },
        { jerseyNumber: 47, name: "Phil Foden", position: "FWD", isStarter: false },
      ],
    },
  ],
  null,
  2
);

function createEmptyTeam(): DraftTeam {
  return {
    name: "",
    shortName: "",
    primaryColor: "#1D4ED8",
    secondaryColor: "#0F172A",
    textColor: "#FFFFFF",
    logoUrl: "",
    players: [
      { jerseyNumber: 1, name: "", position: "GK", isStarter: true },
      { jerseyNumber: 9, name: "", position: "FWD", isStarter: true },
      { jerseyNumber: 10, name: "", position: "MID", isStarter: true },
    ],
  };
}

function parseCsvToDraftTeams(csvText: string): DraftTeam[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const col = (name: string) => headers.indexOf(name);

  const teamMap = new Map<string, DraftTeam>();

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim());
    const teamName = cells[col("team_name")] || cells[0];
    if (!teamName) continue;
    const shortName = (
      cells[col("short_name")] || teamName.slice(0, 3)
    ).toUpperCase().slice(0, 6);
    const primaryColor = cells[col("primary_color")] || "#1D4ED8";
    const secondaryColor = cells[col("secondary_color")] || "#0F172A";

    const key = `${teamName}__${shortName}`;
    if (!teamMap.has(key)) {
      teamMap.set(key, {
        name: teamName,
        shortName,
        primaryColor,
        secondaryColor,
        textColor: "#FFFFFF",
        logoUrl: "",
        players: [],
      });
    }

    const playerName = cells[col("player_name")] || "";
    if (playerName) {
      const jerseyNumber = Number(cells[col("jersey_number")]) || 0;
      const position = (cells[col("position")] || "MID").toUpperCase();
      const isStarterRaw = (cells[col("is_starter")] || "true").toLowerCase();
      teamMap.get(key)!.players.push({
        jerseyNumber,
        name: playerName,
        position,
        isStarter: isStarterRaw !== "false" && isStarterRaw !== "0",
      });
    }
  }

  return Array.from(teamMap.values());
}

export function TeamsWorkspace() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "directory" | "bulk" | "match" | "matches"
  >("directory");
  const [teams, setTeams] = useState<TeamWithPlayers[]>([]);
  const [matchesList, setMatchesList] = useState<MatchListItem[]>([]);
  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [editingTeam, setEditingTeam] = useState<TeamWithPlayers | null>(null);

  // Bulk form state
  const [bulkMode, setBulkMode] = useState<"form" | "paste">("form");
  const [draftTeams, setDraftTeams] = useState<DraftTeam[]>([
    createEmptyTeam(),
    createEmptyTeam(),
  ]);
  const [pasteInput, setPasteInput] = useState("");
  const [pasteFormat, setPasteFormat] = useState<"csv" | "json">("csv");
  const [parsedPreview, setParsedPreview] = useState<DraftTeam[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  // Match creator & sport selector state
  const [selectedSport, setSelectedSport] = useState<string>("soccer");
  const [homeTeamId, setHomeTeamId] = useState<string>("");
  const [awayTeamId, setAwayTeamId] = useState<string>("");
  const [matchTitle, setMatchTitle] = useState("League Matchday Live");
  const [matchVenue, setMatchVenue] = useState("");
  const [templateId, setTemplateId] = useState<string>("");
  const [halfDuration, setHalfDuration] = useState("45");
  const [extraTimeDuration, setExtraTimeDuration] = useState("15");
  const [goLiveNow, setGoLiveNow] = useState(true);
  const [homeStarterIds, setHomeStarterIds] = useState<number[]>([]);
  const [awayStarterIds, setAwayStarterIds] = useState<number[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, tplRes, mRes] = await Promise.all([
        fetch(`/api/teams?sport=${encodeURIComponent(selectedSport)}`, {
          cache: "no-store",
        }),
        fetch("/api/templates", { cache: "no-store" }),
        fetch(`/api/matches?sport=${encodeURIComponent(selectedSport)}`, {
          cache: "no-store",
        }),
      ]);
      const tData = await tRes.json();
      const tplData = await tplRes.json();
      const mData = await mRes.json();
      const loadedTeams: TeamWithPlayers[] = Array.isArray(tData.teams)
        ? tData.teams
        : [];
      const loadedTemplates: TemplateDTO[] = Array.isArray(tplData.templates)
        ? tplData.templates
        : [];
      const loadedMatches: MatchListItem[] = Array.isArray(mData.matches)
        ? mData.matches
        : [];

      setTeams(loadedTeams);
      setTemplates(loadedTemplates);
      setMatchesList(loadedMatches);

      if (loadedTeams.length >= 2) {
        const hasHome = loadedTeams.some((t) => String(t.id) === homeTeamId);
        const hasAway = loadedTeams.some((t) => String(t.id) === awayTeamId);
        if (!hasHome || !hasAway) {
          setHomeTeamId(String(loadedTeams[0].id));
          setAwayTeamId(String(loadedTeams[1].id));
          setHomeStarterIds(loadedTeams[0].players.slice(0, 11).map((p) => p.id));
          setAwayStarterIds(loadedTeams[1].players.slice(0, 11).map((p) => p.id));
        }
      } else {
        setHomeTeamId(loadedTeams[0] ? String(loadedTeams[0].id) : "");
        setAwayTeamId("");
      }
      if (loadedTemplates.length > 0 && !templateId) {
        const def = loadedTemplates.find((t) => t.isDefault) ?? loadedTemplates[0];
        setTemplateId(String(def.id));
      }
    } catch {
      setMessage("Unable to load teams. Ensure MySQL is running and migrated.");
    } finally {
      setLoading(false);
    }
  }, [selectedSport, homeTeamId, awayTeamId, templateId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep starter defaults synced when user selects different teams in Match Creator
  const selectedHome = teams.find((t) => String(t.id) === homeTeamId);
  const selectedAway = teams.find((t) => String(t.id) === awayTeamId);

  const handleSelectHome = (val: string) => {
    setHomeTeamId(val);
    const t = teams.find((item) => String(item.id) === val);
    setHomeStarterIds(t ? t.players.slice(0, 11).map((p) => p.id) : []);
  };

  const handleSelectAway = (val: string) => {
    setAwayTeamId(val);
    const t = teams.find((item) => String(item.id) === val);
    setAwayStarterIds(t ? t.players.slice(0, 11).map((p) => p.id) : []);
  };

  const uploadLogo = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "teams");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url || null;
  };

  const handleExistingTeamLogoUpload = async (teamId: number, file: File) => {
    setBusy(true);
    try {
      const url = await uploadLogo(file);
      if (!url) {
        setMessage("Logo upload failed.");
        return;
      }
      await fetch(`/api/teams/${teamId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: url }),
      });
      await loadData();
      setMessage("Team crest updated.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTeam = async (teamId: number) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/teams/${teamId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage(err.error || "Failed to delete team");
        return;
      }
      await loadData();
      setMessage("Team deleted.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMatch = async (matchId: number) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/matches/${matchId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage(err.error || "Failed to delete match");
        return;
      }
      await loadData();
      setMessage(`Match #${matchId} deleted.`);
    } finally {
      setBusy(false);
    }
  };

  const handleParsePaste = (text: string, format: "csv" | "json") => {
    setPasteInput(text);
    setParseError(null);
    if (!text.trim()) {
      setParsedPreview([]);
      return;
    }
    try {
      if (format === "csv") {
        setParsedPreview(parseCsvToDraftTeams(text));
      } else {
        const raw = JSON.parse(text);
        const list = Array.isArray(raw) ? raw : raw.teams;
        if (!Array.isArray(list)) throw new Error("JSON must be an array of teams");
        setParsedPreview(
          list.map((t) => ({
            name: String(t.name || ""),
            shortName: String(t.shortName || t.short_name || "")
              .toUpperCase()
              .slice(0, 6),
            primaryColor: String(t.primaryColor || t.primary_color || "#1D4ED8"),
            secondaryColor: String(
              t.secondaryColor || t.secondary_color || "#0F172A"
            ),
            textColor: String(t.textColor || t.text_color || "#FFFFFF"),
            logoUrl: String(t.logoUrl || t.logo_url || ""),
            players: Array.isArray(t.players)
              ? t.players.map((p: Record<string, unknown>) => ({
                  jerseyNumber: Number(p.jerseyNumber ?? p.jersey_number ?? 0),
                  name: String(p.name || ""),
                  position: String(p.position || "MID").toUpperCase(),
                  isStarter: p.isStarter !== false && p.is_starter !== false,
                }))
              : [],
          }))
        );
      }
    } catch (err) {
      setParsedPreview([]);
      setParseError(err instanceof Error ? err.message : "Invalid input format");
    }
  };

  const submitBulkTeams = async (teamsToImport: DraftTeam[]) => {
    const cleaned = teamsToImport
      .filter((t) => t.name.trim())
      .map((t) => {
        const trimmedName = t.name.trim();
        const rawShort = t.shortName.trim() || trimmedName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3);
        const safeShort = (rawShort.length >= 2 ? rawShort : trimmedName.slice(0, 3).padEnd(2, "X"))
          .toUpperCase()
          .slice(0, 6);
        return {
          name: trimmedName,
          shortName: safeShort,
          primaryColor: t.primaryColor || "#1D4ED8",
          secondaryColor: t.secondaryColor || "#0F172A",
          textColor: t.textColor || "#FFFFFF",
          logoUrl: t.logoUrl || null,
          players: t.players
            .filter((p) => p.name.trim())
            .map((p) => ({
              jerseyNumber: Math.max(0, Math.min(99, Number(p.jerseyNumber) || 0)),
              name: p.name.trim(),
              position: (p.position || "MID").toUpperCase(),
              isStarter: p.isStarter,
            })),
        };
      });

    if (cleaned.length === 0) {
      setMessage("Add at least one team with a Team Name.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/teams/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sportSlug: selectedSport, teams: cleaned }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage(
          typeof err.error === "string" ? err.error : "Bulk import failed"
        );
        return;
      }
      const data = await res.json();
      setMessage(`Successfully imported ${data.createdCount} team(s)!`);
      setDraftTeams([createEmptyTeam()]);
      setPasteInput("");
      setParsedPreview([]);
      await loadData();
      setActiveTab("directory");
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!homeTeamId || !awayTeamId || homeTeamId === awayTeamId) {
      setMessage("Select two different teams for Home and Away.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sportSlug: selectedSport,
          title: matchTitle.trim() || `Live ${selectedSport} Match`,
          venue: matchVenue.trim() || null,
          homeTeamId: Number(homeTeamId),
          awayTeamId: Number(awayTeamId),
          templateId: templateId ? Number(templateId) : null,
          halfDurationMinutes: Number(halfDuration) || 45,
          extraTimeDurationMinutes: Number(extraTimeDuration) || 15,
          goLiveNow,
          homeStarterIds,
          awayStarterIds,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage(err.error || "Failed to create match");
        return;
      }
      const data = await res.json();
      if (data.match?.id) {
        router.push(`/studio/${data.match.id}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleStarter = (
    list: number[],
    setList: React.Dispatch<React.SetStateAction<number[]>>,
    playerId: number
  ) => {
    if (list.includes(playerId)) {
      setList(list.filter((id) => id !== playerId));
    } else {
      setList([...list, playerId]);
    }
  };

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase tracking-wide text-white">
            Teams, Bulk Rosters &amp; Match Setup
          </h1>
          <p className="text-sm text-slate-400">
            Import multiple teams at once, upload logos, manage squads, and launch live matches into the Operator Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-900 p-1 border border-slate-800">
          {(
            [
              ["directory", "Teams Directory", Users],
              ["bulk", "Bulk Import Teams", FileSpreadsheet],
              ["match", "Start New Match", Play],
              ["matches", `Matches (${matchesList.length})`, ListChecks],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                activeTab === id
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sport Switcher Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/70 border border-slate-800 p-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2">
          Sport:
        </span>
        {SPORT_CATALOG.map((sp) => (
          <button
            key={sp.slug}
            type="button"
            onClick={() => setSelectedSport(sp.slug)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              selectedSport === sp.slug
                ? "bg-sky-500 text-slate-950"
                : "bg-slate-950 text-slate-300 border border-slate-800 hover:text-white"
            }`}
          >
            {sp.name}
          </button>
        ))}
      </div>

      {message && (
        <div className="px-4 py-3 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-200 text-sm flex items-center justify-between">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-xs font-bold uppercase text-sky-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: DIRECTORY */}
      {activeTab === "directory" && (
        <div className="space-y-4">
          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading teams...</div>
          ) : teams.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center space-y-3">
              <div className="text-lg font-bold text-white">No teams yet</div>
              <p className="text-sm text-slate-400">
                Use Bulk Import to add multiple teams and rosters at once.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("bulk")}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold"
              >
                Bulk Import Teams
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-14 h-14 rounded-xl border border-white/15 flex items-center justify-center overflow-hidden shrink-0"
                        style={{ backgroundColor: team.secondaryColor }}
                      >
                        {team.logoUrl ? (
                          <img
                            src={team.logoUrl}
                            alt={team.shortName}
                            className="w-11 h-11 object-contain"
                          />
                        ) : (
                          <span className="font-display font-black text-lg text-white">
                            {team.shortName}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                            {team.name}
                          </h3>
                          <span
                            className="px-2 py-0.5 rounded text-xs font-black tracking-wider"
                            style={{
                              backgroundColor: team.primaryColor,
                              color: team.textColor,
                            }}
                          >
                            {team.shortName}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {team.players.length} squad players
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTeam(team)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-xs font-bold transition-colors"
                        title="Edit team name, colors, players, positions, numbers & On-Pitch/Bench"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Team</span>
                      </button>
                      <label className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleExistingTeamLogoUpload(team.id, f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteTeam(team.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300"
                        title="Delete Team"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Roster Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto studio-scroll pr-1">
                    {team.players.map((p) => (
                      <div
                        key={p.id}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs flex items-center gap-2"
                      >
                        <span className="font-mono font-bold text-amber-300">
                          #{p.jerseyNumber}
                        </span>
                        <span className="truncate text-slate-200 flex-1">
                          {p.displayName || p.name}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {p.position}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BULK IMPORT */}
      {activeTab === "bulk" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkMode("form")}
              className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                bulkMode === "form"
                  ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                  : "bg-slate-900 border-slate-800 text-slate-400"
              }`}
            >
              Multi-Row Visual Builder
            </button>
            <button
              type="button"
              onClick={() => setBulkMode("paste")}
              className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                bulkMode === "paste"
                  ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                  : "bg-slate-900 border-slate-800 text-slate-400"
              }`}
            >
              CSV / JSON Paste &amp; File Upload
            </button>
          </div>

          {bulkMode === "form" ? (
            <div className="space-y-4">
              {draftTeams.map((team, tIdx) => (
                <div
                  key={tIdx}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
                      Team #{tIdx + 1}
                    </span>
                    {draftTeams.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftTeams(draftTeams.filter((_, i) => i !== tIdx))
                        }
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Remove Team
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Team Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Kuwait SC"
                        value={team.name}
                        onChange={(e) => {
                          const next = [...draftTeams];
                          next[tIdx] = { ...next[tIdx], name: e.target.value };
                          setDraftTeams(next);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        3-Letter Code
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="KUW"
                        value={team.shortName}
                        onChange={(e) => {
                          const next = [...draftTeams];
                          next[tIdx] = {
                            ...next[tIdx],
                            shortName: e.target.value.toUpperCase(),
                          };
                          setDraftTeams(next);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase text-white"
                      />
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Primary
                        </label>
                        <input
                          type="color"
                          value={team.primaryColor}
                          onChange={(e) => {
                            const next = [...draftTeams];
                            next[tIdx] = {
                              ...next[tIdx],
                              primaryColor: e.target.value,
                            };
                            setDraftTeams(next);
                          }}
                          className="w-full h-[38px] rounded-xl bg-slate-950 border border-slate-700 p-1"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                          Secondary
                        </label>
                        <input
                          type="color"
                          value={team.secondaryColor}
                          onChange={(e) => {
                            const next = [...draftTeams];
                            next[tIdx] = {
                              ...next[tIdx],
                              secondaryColor: e.target.value,
                            };
                            setDraftTeams(next);
                          }}
                          className="w-full h-[38px] rounded-xl bg-slate-950 border border-slate-700 p-1"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Logo File
                      </label>
                      <label className="flex items-center justify-center gap-1.5 h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{team.logoUrl ? "Uploaded ✓" : "Upload Crest"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadLogo(f);
                            if (url) {
                              const next = [...draftTeams];
                              next[tIdx] = { ...next[tIdx], logoUrl: url };
                              setDraftTeams(next);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Players Rows */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Squad Players
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...draftTeams];
                          next[tIdx] = {
                            ...next[tIdx],
                            players: [
                              ...next[tIdx].players,
                              {
                                jerseyNumber: next[tIdx].players.length + 1,
                                name: "",
                                position: "MID",
                                isStarter: next[tIdx].players.length < 11,
                              },
                            ],
                          };
                          setDraftTeams(next);
                        }}
                        className="flex items-center gap-1 text-xs font-bold text-sky-400 hover:text-sky-300"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Player Row</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {team.players.map((p, pIdx) => (
                        <div
                          key={pIdx}
                          className="grid grid-cols-[75px_1fr_95px_90px_36px] gap-2 items-center"
                        >
                          <input
                            type="number"
                            min={0}
                            max={99}
                            value={p.jerseyNumber}
                            onChange={(e) => {
                              const next = [...draftTeams];
                              const players = [...next[tIdx].players];
                              players[pIdx] = {
                                ...players[pIdx],
                                jerseyNumber: Number(e.target.value),
                              };
                              next[tIdx] = { ...next[tIdx], players };
                              setDraftTeams(next);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                            placeholder="#"
                          />
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => {
                              const next = [...draftTeams];
                              const players = [...next[tIdx].players];
                              players[pIdx] = {
                                ...players[pIdx],
                                name: e.target.value,
                              };
                              next[tIdx] = { ...next[tIdx], players };
                              setDraftTeams(next);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                            placeholder="Player full name"
                          />
                          <select
                            value={p.position}
                            onChange={(e) => {
                              const next = [...draftTeams];
                              const players = [...next[tIdx].players];
                              players[pIdx] = {
                                ...players[pIdx],
                                position: e.target.value,
                              };
                              next[tIdx] = { ...next[tIdx], players };
                              setDraftTeams(next);
                            }}
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            <option value="GK">GK</option>
                            <option value="DEF">DEF</option>
                            <option value="MID">MID</option>
                            <option value="FWD">FWD</option>
                          </select>
                          <label className="flex items-center gap-1.5 text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={p.isStarter}
                              onChange={(e) => {
                                const next = [...draftTeams];
                                const players = [...next[tIdx].players];
                                players[pIdx] = {
                                  ...players[pIdx],
                                  isStarter: e.target.checked,
                                };
                                next[tIdx] = { ...next[tIdx], players };
                                setDraftTeams(next);
                              }}
                            />
                            <span>Starter</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...draftTeams];
                              next[tIdx] = {
                                ...next[tIdx],
                                players: next[tIdx].players.filter(
                                  (_, idx) => idx !== pIdx
                                ),
                              };
                              setDraftTeams(next);
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDraftTeams([...draftTeams, createEmptyTeam()])}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-slate-200"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Another Team</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submitBulkTeams(draftTeams)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save All Teams ({draftTeams.length}) to MySQL</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasteFormat("csv");
                      handleParsePaste(pasteInput, "csv");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      pasteFormat === "csv"
                        ? "bg-sky-600 text-white"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    CSV Format
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPasteFormat("json");
                      handleParsePaste(pasteInput, "json");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      pasteFormat === "json"
                        ? "bg-sky-600 text-white"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    JSON Format
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const sample = pasteFormat === "csv" ? SAMPLE_CSV : SAMPLE_JSON;
                      handleParsePaste(sample, pasteFormat);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300"
                  >
                    Load Sample {pasteFormat.toUpperCase()}
                  </button>

                  <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept=".csv,.json,.txt"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const text = await f.text();
                        const fmt = f.name.endsWith(".json") ? "json" : "csv";
                        setPasteFormat(fmt);
                        handleParsePaste(text, fmt);
                      }}
                    />
                  </label>
                </div>
              </div>

              <textarea
                rows={10}
                value={pasteInput}
                onChange={(e) => handleParsePaste(e.target.value, pasteFormat)}
                placeholder={
                  pasteFormat === "csv"
                    ? "team_name,short_name,primary_color,secondary_color,jersey_number,player_name,position,is_starter"
                    : '[{"name":"Team A","shortName":"TMA","players":[{"jerseyNumber":9,"name":"Player One","position":"FWD"}]}]'
                }
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-slate-200"
              />

              {parseError && (
                <div className="text-xs font-semibold text-rose-400">
                  Parse error: {parseError}
                </div>
              )}

              {parsedPreview.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Validated Preview: {parsedPreview.length} Team(s),{" "}
                    {parsedPreview.reduce((acc, t) => acc + t.players.length, 0)}{" "}
                    Players Ready
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {parsedPreview.map((t, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: t.primaryColor }}
                          />
                          <span className="font-bold text-sm text-white">
                            {t.name} ({t.shortName})
                          </span>
                          <span className="text-xs text-slate-400 ml-auto">
                            {t.players.length} players
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {t.players
                            .map((p) => `#${p.jerseyNumber} ${p.name}`)
                            .join(", ")}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => submitBulkTeams(parsedPreview)}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm"
                  >
                    Import {parsedPreview.length} Team(s) into Database
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: START MATCH & LINEUPS */}
      {activeTab === "match" && (
        <form
          onSubmit={handleLaunchMatch}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Match Title / Competition
              </label>
              <input
                type="text"
                required
                value={matchTitle}
                onChange={(e) => setMatchTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Venue (Optional)
              </label>
              <input
                type="text"
                value={matchVenue}
                onChange={(e) => setMatchVenue(e.target.value)}
                placeholder="Stadium name"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Overlay Template
              </label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Home Team
              </label>
              <select
                required
                value={homeTeamId}
                onChange={(e) => handleSelectHome(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="">Select Home Team...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Away Team
              </label>
              <select
                required
                value={awayTeamId}
                onChange={(e) => handleSelectAway(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="">Select Away Team...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.shortName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Half Duration (min)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={halfDuration}
                onChange={(e) => setHalfDuration(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Extra Time Half (min)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={extraTimeDuration}
                onChange={(e) => setExtraTimeDuration(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>

          {/* Starting XI Pickers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[
              {
                label: "Home Starting XI",
                team: selectedHome,
                starters: homeStarterIds,
                setStarters: setHomeStarterIds,
              },
              {
                label: "Away Starting XI",
                team: selectedAway,
                starters: awayStarterIds,
                setStarters: setAwayStarterIds,
              },
            ].map((side) => (
              <div
                key={side.label}
                className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {side.label} {side.team ? `— ${side.team.name}` : ""}
                  </span>
                  <span className="text-xs font-mono font-bold text-sky-400">
                    {side.starters.length} Starters Selected
                  </span>
                </div>
                {!side.team ? (
                  <div className="text-xs text-slate-500 py-4">
                    Select a team to configure starting lineup.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto studio-scroll">
                    {side.team.players.map((p) => {
                      const checked = side.starters.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                            checked
                              ? "bg-emerald-500/15 border-emerald-500/40 text-white"
                              : "bg-slate-900 border-slate-800 text-slate-400"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleStarter(side.starters, side.setStarters, p.id)
                            }
                          />
                          <span className="font-mono font-bold text-amber-300">
                            #{p.jerseyNumber}
                          </span>
                          <span className="truncate flex-1">
                            {p.displayName || p.name}
                          </span>
                          <span className="text-[10px] font-bold opacity-70">
                            {p.position}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={goLiveNow}
                onChange={(e) => setGoLiveNow(e.target.checked)}
              />
              <span>Set as Active LIVE Match immediately (updates /overlay/live)</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-sm shadow-lg shadow-sky-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Create Match &amp; Open Studio Console</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: MANAGE / DELETE MATCHES */}
      {activeTab === "matches" && (
        <div className="space-y-3">
          {matchesList.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center space-y-3">
              <div className="text-lg font-bold text-white">No matches created yet</div>
              <button
                type="button"
                onClick={() => setActiveTab("match")}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold"
              >
                Create Your First Match
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchesList.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          m.status === "LIVE"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {m.status} · {m.phase}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        Match #{m.id}
                      </span>
                    </div>

                    <div className="font-display text-2xl font-black uppercase text-white flex items-center gap-3">
                      <span>{m.homeTeam.shortName}</span>
                      <span className="px-3 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-amber-300 tabular-nums">
                        {m.homeScore} - {m.awayScore}
                      </span>
                      <span>{m.awayTeam.shortName}</span>
                    </div>

                    <div className="text-xs text-slate-400">
                      {m.title}
                      {m.venue ? ` · ${m.venue}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => router.push(`/studio/${m.id}`)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Open Studio</span>
                      </button>
                      <a
                        href={`/overlay/${m.id}?bg=black`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                      >
                        <span>Overlay</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteMatch(m.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 border border-rose-500/35 text-rose-300 hover:text-white text-xs font-bold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Match</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Team & Squad Editor Modal */}
      <TeamEditorModal
        team={editingTeam}
        matches={matchesList}
        onClose={() => setEditingTeam(null)}
        onSaved={async (msg) => {
          setEditingTeam(null);
          setMessage(msg);
          await loadData();
        }}
      />
    </div>
  );
}
