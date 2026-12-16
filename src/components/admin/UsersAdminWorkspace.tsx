"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";

const SPORT_OPTIONS = [
  { slug: "soccer", label: "Football / Soccer" },
  { slug: "cricket", label: "Cricket" },
  { slug: "padel", label: "Padel" },
  { slug: "badminton", label: "Badminton" },
  { slug: "volleyball", label: "Volleyball" },
  { slug: "basketball", label: "Basketball" },
] as const;

interface ManagedUser {
  id: number;
  username: string;
  displayName: string;
  role: "SUPER_ADMIN" | "PRODUCER" | "OPERATOR";
  isEnabled: boolean;
  allowedSports: string[];
  maxLiveGames: number;
  createdAt: string;
  counts?: {
    ownedMatches: number;
    assignedMatches: number;
    teams: number;
    templates: number;
  };
}

export function UsersAdminWorkspace({
  currentAdminId,
}: {
  currentAdminId: number;
}) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"SUPER_ADMIN" | "PRODUCER" | "OPERATOR">(
    "OPERATOR"
  );
  const [maxLiveGames, setMaxLiveGames] = useState(5);
  const [selectedSports, setSelectedSports] = useState<string[]>(
    SPORT_OPTIONS.map((s) => s.slug)
  );
  const [creating, setCreating] = useState(false);

  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load users");
      setUsers(data.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleCreateSport = (slug: string) => {
    setSelectedSports((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !displayName.trim()) return;
    setCreating(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          displayName: displayName.trim(),
          password,
          role,
          maxLiveGames,
          allowedSports:
            role === "SUPER_ADMIN"
              ? ["*"]
              : selectedSports.length > 0
                ? selectedSports
                : ["soccer"],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      setUsername("");
      setDisplayName("");
      setPassword("");
      setRole("OPERATOR");
      setMaxLiveGames(5);
      setStatusMessage(`Created user "${data.user.username}" successfully.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setCreating(false);
    }
  };

  const updateUser = async (
    userId: number,
    patch: Record<string, unknown>,
    successMsg?: string
  ) => {
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      if (successMsg) setStatusMessage(successMsg);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleToggleUserSport = async (user: ManagedUser, slug: string) => {
    const current = user.allowedSports.includes("*")
      ? SPORT_OPTIONS.map((s) => s.slug)
      : [...user.allowedSports];
    const next = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug];
    if (next.length === 0) return;
    await updateUser(
      user.id,
      { allowedSports: next },
      `Updated allowed sports for ${user.username}.`
    );
  };

  const handleDeleteUser = async (user: ManagedUser) => {
    if (
      !confirm(
        `Delete user "${user.username}"? Their existing matches will remain in the database.`
      )
    ) {
      return;
    }
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setStatusMessage(`Deleted user "${user.username}".`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const copyUserLiveUrl = (user: ManagedUser) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/overlay/u/${user.username}/live?bg=transparent`;
    navigator.clipboard.writeText(url);
    setCopiedId(user.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <main className="max-w-[1500px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-widest mb-1">
            <Shield className="w-4 h-4" />
            Super Admin · Multi-User & Sport Permissions
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white tracking-wide">
            User Accounts, Roles & Sport Access
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create operator & producer accounts, restrict which sports each user can run, and share dedicated per-user live overlay URLs.
          </p>
        </div>

        <button
          onClick={loadUsers}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-sm font-medium text-slate-200"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {statusMessage}
        </div>
      )}

      <form
        onSubmit={handleCreateUser}
        className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-white font-semibold">
          <UserPlus className="w-4 h-4 text-sky-400" />
          Create New User Account
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. court1_ops"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Court 1 Operator"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 4 chars"
              required
              minLength={4}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "SUPER_ADMIN" | "PRODUCER" | "OPERATOR")
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value="OPERATOR">Operator (Own + Assigned Games)</option>
              <option value="PRODUCER">Producer (Own + Shared Games)</option>
              <option value="SUPER_ADMIN">Super Admin (Full Control)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Max Concurrent Live Games
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={maxLiveGames}
              onChange={(e) => setMaxLiveGames(Number(e.target.value) || 5)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
        </div>

        {role !== "SUPER_ADMIN" && (
          <div className="space-y-2">
            <label className="block text-xs text-slate-400">
              Allowed Sports for this User
            </label>
            <div className="flex flex-wrap gap-2">
              {SPORT_OPTIONS.map((sp) => {
                const active = selectedSports.includes(sp.slug);
                return (
                  <button
                    key={sp.slug}
                    type="button"
                    onClick={() => toggleCreateSport(sp.slug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-sky-500/20 border-sky-500/50 text-sky-200"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {sp.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {creating ? "Creating..." : "Create User"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
          <Users className="w-4 h-4 text-sky-400" />
          Registered Users ({users.length})
        </div>

        <div className="grid grid-cols-1 gap-3">
          {users.map((u) => {
            const isSelf = u.id === currentAdminId;
            return (
              <div
                key={u.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  u.isEnabled
                    ? "bg-slate-900/70 border-slate-800"
                    : "bg-slate-950/60 border-red-900/40 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white text-base">
                        {u.displayName}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        @{u.username}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          u.role === "SUPER_ADMIN"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : u.role === "PRODUCER"
                              ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                              : "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                        }`}
                      >
                        {u.role.replace("_", " ")}
                      </span>
                      {!u.isEnabled && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
                          DISABLED
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                          YOU
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400 flex flex-wrap gap-3">
                      <span>Owned Games: {u.counts?.ownedMatches ?? 0}</span>
                      <span>Assigned Games: {u.counts?.assignedMatches ?? 0}</span>
                      <span>Teams: {u.counts?.teams ?? 0}</span>
                      <span>Max Live: {u.maxLiveGames}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyUserLiveUrl(u)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-emerald-300"
                      title="Copy dedicated live auto-follow overlay URL for this user"
                    >
                      {copiedId === u.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === u.id ? "Copied Overlay URL" : "User Live Overlay"}
                    </button>

                    <select
                      value={u.role}
                      disabled={isSelf}
                      onChange={(e) =>
                        updateUser(
                          u.id,
                          { role: e.target.value },
                          `Updated role for ${u.username}.`
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 disabled:opacity-50"
                    >
                      <option value="OPERATOR">Operator</option>
                      <option value="PRODUCER">Producer</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setResetUserId(resetUserId === u.id ? null : u.id);
                        setResetPassword("");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Reset Password
                    </button>

                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() =>
                        updateUser(
                          u.id,
                          { isEnabled: !u.isEnabled },
                          `${u.username} ${u.isEnabled ? "disabled" : "enabled"}.`
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40 ${
                        u.isEnabled
                          ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                          : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                      }`}
                    >
                      {u.isEnabled ? (
                        <>
                          <UserX className="w-3.5 h-3.5" /> Disable
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5" /> Enable
                        </>
                      )}
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        title="Delete user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
                    Allowed Sports:
                  </span>
                  {u.role === "SUPER_ADMIN" ? (
                    <span className="text-xs text-amber-300/90 font-medium">
                      All Sports (Super Admin)
                    </span>
                  ) : (
                    SPORT_OPTIONS.map((sp) => {
                      const allowed =
                        u.allowedSports.includes("*") ||
                        u.allowedSports.includes(sp.slug);
                      return (
                        <button
                          key={sp.slug}
                          type="button"
                          onClick={() => handleToggleUserSport(u, sp.slug)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            allowed
                              ? "bg-sky-500/15 border-sky-500/40 text-sky-200"
                              : "bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {sp.label}
                        </button>
                      );
                    })
                  )}
                </div>

                {resetUserId === u.id && (
                  <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
                    <input
                      type="password"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      placeholder="New password (min 4 chars)"
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white w-60"
                    />
                    <button
                      type="button"
                      disabled={resetPassword.length < 4}
                      onClick={async () => {
                        await updateUser(
                          u.id,
                          { newPassword: resetPassword },
                          `Password reset for ${u.username}.`
                        );
                        setResetUserId(null);
                        setResetPassword("");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs disabled:opacity-40"
                    >
                      Save Password
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
