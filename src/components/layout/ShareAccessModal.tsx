"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from "lucide-react";

interface ShareLinkRow {
  id: number;
  token: string;
  label: string;
  matchId: number | null;
  isEnabled: boolean;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  match: {
    id: number;
    title: string;
    status: string;
    homeTeam: { shortName: string };
    awayTeam: { shortName: string };
  } | null;
}

interface MatchOption {
  id: number;
  title: string;
  status: string;
  homeTeam: { shortName: string };
  awayTeam: { shortName: string };
}

interface ShareAccessModalProps {
  open: boolean;
  onClose: () => void;
  currentUsername?: string;
  onAccountUpdated?: (username: string) => void;
}

export function ShareAccessModal({
  open,
  onClose,
  currentUsername,
  onAccountUpdated,
}: ShareAccessModalProps) {
  const [tab, setTab] = useState<"links" | "account">("links");
  const [links, setLinks] = useState<ShareLinkRow[]>([]);
  const [matches, setMatches] = useState<MatchOption[]>([]);
  const [label, setLabel] = useState("Score Controller");
  const [matchId, setMatchId] = useState<string>("");
  const [expiresInHours, setExpiresInHours] = useState<string>("6");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Credentials form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState(currentUsername || "");
  const [newPassword, setNewPassword] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [lRes, mRes] = await Promise.all([
        fetch("/api/share-links", { cache: "no-store" }),
        fetch("/api/matches", { cache: "no-store" }),
      ]);
      if (lRes.ok) {
        const lData = await lRes.json();
        setLinks(Array.isArray(lData.links) ? lData.links : []);
      }
      if (mRes.ok) {
        const mData = await mRes.json();
        setMatches(Array.isArray(mData.matches) ? mData.matches : []);
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadData();
      setNewUsername(currentUsername || "");
      setStatusMsg(null);
    }
  }, [open, loadData, currentUsername]);

  const createLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/share-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim() || "Score Controller",
          matchId: matchId ? Number(matchId) : null,
          expiresInHours: expiresInHours ? Number(expiresInHours) : null,
        }),
      });
      if (res.ok) {
        await loadData();
        setStatusMsg("Temporary score controller URL created!");
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleLink = async (link: ShareLinkRow) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/share-links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: !link.isEnabled }),
      });
      if (res.ok) {
        await loadData();
        setStatusMsg(
          link.isEnabled
            ? `Disabled "${link.label}" — score controller access revoked immediately.`
            : `Re-enabled "${link.label}".`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const regenerateLink = async (link: ShareLinkRow) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/share-links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerateToken: true, isEnabled: true }),
      });
      if (res.ok) {
        await loadData();
        setStatusMsg(`Rotated token for "${link.label}" (old URL invalidated).`);
      }
    } finally {
      setBusy(false);
    }
  };

  const deleteLink = async (id: number) => {
    setBusy(true);
    try {
      await fetch(`/api/share-links/${id}`, { method: "DELETE" });
      await loadData();
      setStatusMsg("Share link deleted.");
    } finally {
      setBusy(false);
    }
  };

  const copyUrl = (link: ShareLinkRow) => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/control/${link.token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(link.id);
    setStatusMsg(`Copied controller URL: ${url}`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const updateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim() || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Update failed");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      if (data.user?.username && onAccountUpdated) {
        onAccountUpdated(data.user.username);
      }
      setStatusMsg("Main Admin credentials updated successfully!");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Controller Temp URLs &amp; Admin Security
              </h2>
              <p className="text-xs text-slate-400">
                Share a direct control panel link with a score controller and disable it anytime.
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

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("links")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
              tab === "links"
                ? "bg-sky-500/20 text-sky-200 border border-sky-500/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Direct Controller Temp URLs ({links.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("account")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
              tab === "account"
                ? "bg-amber-500/20 text-amber-200 border border-amber-500/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Admin Username &amp; Password</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4">
          {statusMsg && (
            <div className="px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-200 text-xs font-semibold">
              {statusMsg}
            </div>
          )}

          {tab === "links" && (
            <>
              {/* Create New Temp Link */}
              <form
                onSubmit={createLink}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
              >
                <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                  Create New Score Controller Link
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Controller Label
                    </label>
                    <input
                      type="text"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="e.g. Pitch-Side Operator"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Match Access Scope
                    </label>
                    <select
                      value={matchId}
                      onChange={(e) => setMatchId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="">Active Live Match (Auto)</option>
                      {matches.map((m) => (
                        <option key={m.id} value={m.id}>
                          #{m.id} {m.homeTeam.shortName} vs {m.awayTeam.shortName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Auto-Expire
                    </label>
                    <select
                      value={expiresInHours}
                      onChange={(e) => setExpiresInHours(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="2">2 Hours</option>
                      <option value="6">6 Hours</option>
                      <option value="24">24 Hours</option>
                      <option value="168">7 Days</option>
                      <option value="">Never (Manual Disable)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generate Direct Control URL</span>
                </button>
              </form>

              {/* Existing Links */}
              <div className="space-y-2.5">
                {links.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                    No temporary controller URLs yet. Generate one above to share direct match control without giving out your admin password.
                  </div>
                ) : (
                  links.map((link) => {
                    const isExpired =
                      link.expiresAt &&
                      new Date(link.expiresAt).getTime() < Date.now();
                    const active = link.isEnabled && !isExpired;
                    const path = `/control/${link.token}`;

                    return (
                      <div
                        key={link.id}
                        className={`p-3.5 rounded-xl border space-y-2 ${
                          active
                            ? "bg-slate-950 border-slate-800"
                            : "bg-slate-950/60 border-rose-500/30 opacity-85"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">
                              {link.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                active
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : isExpired
                                    ? "bg-amber-500/20 text-amber-300"
                                    : "bg-rose-500/20 text-rose-300"
                              }`}
                            >
                              {active
                                ? "Enabled"
                                : isExpired
                                  ? "Expired"
                                  : "Disabled"}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {link.match
                                ? `${link.match.homeTeam.shortName} vs ${link.match.awayTeam.shortName}`
                                : "Active Live Match"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => toggleLink(link)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                link.isEnabled
                                  ? "bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200"
                                  : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-200"
                              }`}
                            >
                              {link.isEnabled ? "Disable" : "Enable"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => regenerateLink(link)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                              title="Regenerate token (invalidates old URL)"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deleteLink(link.id)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300"
                              title="Delete link"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-sky-300 truncate">
                            {path}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyUrl(link)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 shrink-0"
                          >
                            {copiedId === link.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-sky-400" />
                            )}
                            <span>Copy</span>
                          </button>
                          <a
                            href={path}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
                            title="Open controller URL in new tab"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>

                        <div className="flex flex-wrap gap-3 text-[10px] text-slate-500">
                          <span>
                            Expires:{" "}
                            {link.expiresAt
                              ? new Date(link.expiresAt).toLocaleString()
                              : "Manual disable only"}
                          </span>
                          {link.lastUsedAt && (
                            <span>
                              Last active:{" "}
                              {new Date(link.lastUsedAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {tab === "account" && (
            <form
              onSubmit={updateCredentials}
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
            >
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                Update Main Administrator Credentials
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Current Password (Required)
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    New Password (leave blank to keep current)
                  </label>
                  <input
                    type="password"
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Save Credentials
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
