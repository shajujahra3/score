"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2, Upload, Users, X } from "lucide-react";
import type { HydratedMatch, PlayerDTO, TeamDTO } from "@/lib/types";
import { getSportCatalogMeta } from "@/sports/registry";

interface TeamWithPlayers extends TeamDTO {
  sport?: { id: number; slug: string; name: string };
  players: PlayerDTO[];
}

interface MatchSummary {
  id: number;
  title: string;
  status: string;
  homeTeamId?: number;
  awayTeamId?: number;
  homeTeam: { id?: number; name: string; shortName: string };
  awayTeam: { id?: number; name: string; shortName: string };
}

interface EditablePlayerRow {
  id?: number;
  tempKey: string;
  jerseyNumber: number;
  name: string;
  displayName: string;
  position: string;
  isOnPitch: boolean;
  isStarter: boolean;
}

interface TeamEditorModalProps {
  team: TeamWithPlayers | null;
  matches: MatchSummary[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const POSITIONS = ["GK", "DEF", "MID", "FWD"];

export function TeamEditorModal({
  team,
  matches,
  onClose,
  onSaved,
}: TeamEditorModalProps) {
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#1D4ED8");
  const [secondaryColor, setSecondaryColor] = useState("#0F172A");
  const [textColor, setTextColor] = useState("#FFFFFF");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [players, setPlayers] = useState<EditablePlayerRow[]>([]);
  const [syncMatchId, setSyncMatchId] = useState<number | null>(null);
  const [loadingLineup, setLoadingLineup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sportPositions = useMemo(() => {
    const meta = getSportCatalogMeta(team?.sport?.slug || "soccer");
    return [...meta.positions];
  }, [team?.sport?.slug]);

  // Matches that include this team
  const teamMatches = useMemo(() => {
    if (!team) return [];
    return matches.filter(
      (m) =>
        m.homeTeamId === team.id ||
        m.awayTeamId === team.id ||
        m.homeTeam.id === team.id ||
        m.awayTeam.id === team.id ||
        m.homeTeam.shortName === team.shortName ||
        m.awayTeam.shortName === team.shortName
    );
  }, [team, matches]);

  // Initialize form whenever team changes
  useEffect(() => {
    if (!team) return;
    setName(team.name);
    setShortName(team.shortName);
    setPrimaryColor(team.primaryColor || "#1D4ED8");
    setSecondaryColor(team.secondaryColor || "#0F172A");
    setTextColor(team.textColor || "#FFFFFF");
    setLogoUrl(team.logoUrl ?? null);
    setError(null);

    const sorted = [...team.players].sort(
      (a, b) => a.jerseyNumber - b.jerseyNumber || a.id - b.id
    );
    setPlayers(
      sorted.map((p, idx) => ({
        id: p.id,
        tempKey: `p-${p.id}`,
        jerseyNumber: p.jerseyNumber,
        name: p.name,
        displayName: p.displayName || "",
        position: p.position || "MID",
        isOnPitch: idx < 11,
        isStarter: idx < 11,
      }))
    );

    const preferredMatch =
      teamMatches.find((m) => m.status === "LIVE") ?? teamMatches[0] ?? null;
    setSyncMatchId(preferredMatch ? preferredMatch.id : null);
  }, [team, teamMatches]);

  // Load real On Pitch / Bench status when syncing with a match
  useEffect(() => {
    if (!team || !syncMatchId) return;
    let active = true;
    setLoadingLineup(true);
    fetch(`/api/matches/${syncMatchId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { match?: HydratedMatch }) => {
        if (!active || !data.match) return;
        const lineupByPlayer = new Map(
          data.match.lineups
            .filter((l) => l.teamId === team.id)
            .map((l) => [l.playerId, l])
        );
        setPlayers((prev) =>
          prev.map((row) => {
            if (!row.id) return row;
            const entry = lineupByPlayer.get(row.id);
            if (!entry) return { ...row, isOnPitch: false, isStarter: false };
            return {
              ...row,
              jerseyNumber: entry.jerseyNumber,
              isOnPitch: entry.isOnPitch,
              isStarter: entry.isStarter,
            };
          })
        );
      })
      .catch(() => {
        // non-fatal
      })
      .finally(() => {
        if (active) setLoadingLineup(false);
      });

    return () => {
      active = false;
    };
  }, [team, syncMatchId]);

  if (!team) return null;

  const onPitchCount = players.filter((p) => p.isOnPitch).length;
  const benchCount = players.length - onPitchCount;

  const uploadLogo = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "teams");
    setBusy(true);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setLogoUrl(data.url);
      } else {
        setError(data.error || "Logo upload failed");
      }
    } finally {
      setBusy(false);
    }
  };

  const addPlayer = () => {
    const usedNums = new Set(players.map((p) => p.jerseyNumber));
    let nextNum = 1;
    while (usedNums.has(nextNum) && nextNum < 99) nextNum++;
    setPlayers((prev) => [
      ...prev,
      {
        tempKey: `new-${Date.now()}-${Math.random()}`,
        jerseyNumber: nextNum,
        name: "",
        displayName: "",
        position: "MID",
        isOnPitch: prev.filter((p) => p.isOnPitch).length < 11,
        isStarter: prev.filter((p) => p.isOnPitch).length < 11,
      },
    ]);
  };

  const updatePlayer = (
    tempKey: string,
    patch: Partial<EditablePlayerRow>
  ) => {
    setPlayers((prev) =>
      prev.map((p) => (p.tempKey === tempKey ? { ...p, ...patch } : p))
    );
  };

  const removePlayer = (tempKey: string) => {
    setPlayers((prev) => prev.filter((p) => p.tempKey !== tempKey));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedShort = shortName.trim().toUpperCase();
    if (!trimmedName) {
      setError("Team name is required.");
      return;
    }
    if (trimmedShort.length < 2 || trimmedShort.length > 6) {
      setError("Short name must be 2–6 characters.");
      return;
    }

    const validPlayers = players
      .filter((p) => p.name.trim())
      .map((p) => ({
        ...(p.id ? { id: p.id } : {}),
        jerseyNumber: Math.max(0, Math.min(99, Number(p.jerseyNumber) || 0)),
        name: p.name.trim(),
        displayName: p.displayName.trim() || null,
        position: (p.position || "MID").toUpperCase(),
        isOnPitch: p.isOnPitch,
        isStarter: p.isOnPitch,
      }));

    setBusy(true);
    try {
      const res = await fetch(`/api/teams/${team.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          shortName: trimmedShort,
          logoUrl,
          primaryColor,
          secondaryColor,
          textColor,
          syncMatchId,
          players: validPlayers,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(
          typeof err.error === "string"
            ? err.error
            : "Failed to save team changes."
        );
        return;
      }
      onSaved(
        syncMatchId
          ? `Saved "${trimmedName}" (${validPlayers.length} players) and synced On-Pitch / Bench lineup to live overlay!`
          : `Saved "${trimmedName}" (${validPlayers.length} players).`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center overflow-hidden shrink-0"
              style={{ backgroundColor: secondaryColor }}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={shortName}
                  className="w-8 h-8 object-contain"
                />
              ) : (
                <Users className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Edit Team &amp; Squad Members</span>
                <span
                  className="px-2 py-0.5 rounded text-[11px] font-black tracking-wider"
                  style={{ backgroundColor: primaryColor, color: textColor }}
                >
                  {shortName || "TAG"}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Update team name, colors, logo, player numbers, positions, and On-Pitch vs Bench status.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-5 flex-1">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Team Details & Colors */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-sky-400">
              Team Info, Colors &amp; Crest
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Team Name
                </label>
                <input
                  type="text"
                  dir="auto"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                  placeholder="e.g. Kuwait SC / نادي الكويت"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Short (2-6)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono font-bold uppercase text-white"
                  placeholder="KUW"
                />
              </div>

              <div className="sm:col-span-3 grid grid-cols-3 gap-2">
                <div className="text-center">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-full h-9 rounded-lg bg-slate-900 border border-slate-700 p-0.5 cursor-pointer"
                  />
                  <span className="text-[10px] text-slate-400 font-bold">
                    Primary
                  </span>
                </div>
                <div className="text-center">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-full h-9 rounded-lg bg-slate-900 border border-slate-700 p-0.5 cursor-pointer"
                  />
                  <span className="text-[10px] text-slate-400 font-bold">
                    Secondary
                  </span>
                </div>
                <div className="text-center">
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-full h-9 rounded-lg bg-slate-900 border border-slate-700 p-0.5 cursor-pointer"
                  />
                  <span className="text-[10px] text-slate-400 font-bold">
                    Text
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2 flex items-center gap-1.5">
                <label className="flex-1 cursor-pointer flex items-center justify-center gap-1 h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadLogo(f);
                    }}
                  />
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl(null)}
                    className="h-9 px-2 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                    title="Remove team logo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Match Lineup Sync Bar (On Pitch / Bench) */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                On-Pitch / Bench Sync:
              </span>
              {teamMatches.length > 0 ? (
                <select
                  value={syncMatchId ?? ""}
                  onChange={(e) =>
                    setSyncMatchId(e.target.value ? Number(e.target.value) : null)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {teamMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.status}] {m.homeTeam.shortName} vs {m.awayTeam.shortName} · {m.title}
                    </option>
                  ))}
                  <option value="">Roster Only (No Match Lineup Sync)</option>
                </select>
              ) : (
                <span className="text-xs text-slate-400">
                  Not in a match yet (saving updates team squad)
                </span>
              )}
              {loadingLineup && (
                <span className="text-[11px] text-sky-400">Loading lineup...</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                {onPitchCount} On Pitch
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300">
                {benchCount} Bench
              </span>
              <button
                type="button"
                onClick={() =>
                  setPlayers((prev) =>
                    prev.map((p, idx) => ({
                      ...p,
                      isOnPitch: idx < 11,
                      isStarter: idx < 11,
                    }))
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                title="Set first 11 players On Pitch and rest on Bench"
              >
                First 11 XI
              </button>
            </div>
          </div>

          {/* Squad Members Editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                Team Members ({players.length})
              </div>
              <button
                type="button"
                onClick={addPlayer}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Player</span>
              </button>
            </div>

            {/* Header Row */}
            <div className="hidden sm:grid sm:grid-cols-[68px_1fr_1fr_92px_118px_36px] gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <span>No. #</span>
              <span>Full Name</span>
              <span>Display Name</span>
              <span>Position</span>
              <span>Pitch / Bench</span>
              <span />
            </div>

            <div className="space-y-1.5">
              {players.map((p) => (
                <div
                  key={p.tempKey}
                  className="grid grid-cols-1 sm:grid-cols-[68px_1fr_1fr_92px_118px_36px] gap-2 items-center p-2 rounded-xl bg-slate-950 border border-slate-800"
                >
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={p.jerseyNumber}
                    onChange={(e) =>
                      updatePlayer(p.tempKey, {
                        jerseyNumber: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-amber-300 text-center"
                    placeholder="#"
                  />

                  <input
                    type="text"
                    dir="auto"
                    value={p.name}
                    onChange={(e) =>
                      updatePlayer(p.tempKey, { name: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    placeholder="Player Full Name"
                  />

                  <input
                    type="text"
                    dir="auto"
                    value={p.displayName}
                    onChange={(e) =>
                      updatePlayer(p.tempKey, { displayName: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300"
                    placeholder="Short Broadcast Name"
                  />

                  <select
                    value={p.position}
                    onChange={(e) =>
                      updatePlayer(p.tempKey, { position: e.target.value })
                    }
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                  >
                    {sportPositions.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                    {!(sportPositions as readonly string[]).includes(p.position) && (
                      <option value={p.position}>{p.position}</option>
                    )}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      updatePlayer(p.tempKey, {
                        isOnPitch: !p.isOnPitch,
                        isStarter: !p.isOnPitch,
                      })
                    }
                    className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                      p.isOnPitch
                        ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30"
                        : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                    }`}
                  >
                    {p.isOnPitch ? "ON PITCH" : "BENCH"}
                  </button>

                  <button
                    type="button"
                    onClick={() => removePlayer(p.tempKey)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 flex items-center justify-center"
                    title="Remove player"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-lg shadow-sky-500/20"
          >
            <Save className="w-4 h-4" />
            <span>
              {busy
                ? "Saving..."
                : syncMatchId
                  ? "Save Team & Sync Live Lineup"
                  : "Save Team & Players"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
