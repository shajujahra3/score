"use client";

import React, { use, useEffect, useState } from "react";
import { Radio, ShieldAlert } from "lucide-react";
import { StudioConsole } from "@/components/studio/StudioConsole";

interface VerifiedLink {
  id: number;
  label: string;
  matchId: number | null;
  expiresAt: string | null;
}

export default function DirectControllerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [loading, setLoading] = useState(true);
  const [linkInfo, setLinkInfo] = useState<VerifiedLink | null>(null);
  const [deniedReason, setDeniedReason] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      try {
        const res = await fetch(
          `/api/share-links/verify/${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.valid) {
          setLinkInfo(null);
          setDeniedReason(
            data.reason || "This direct control link is disabled or invalid."
          );
        } else {
          setLinkInfo(data.link);
          setDeniedReason(null);
        }
      } catch {
        if (active) {
          setDeniedReason("Unable to verify control link with server.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    verify();
    // Periodically check if main admin disabled the link (every 15s)
    const timer = setInterval(verify, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">
        Verifying score controller access link...
      </div>
    );
  }

  if (deniedReason || !linkInfo) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-slate-900 p-7 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-black uppercase tracking-wide text-white">
            Controller Access Disabled
          </h1>
          <p className="text-sm text-slate-300">{deniedReason}</p>
          <p className="text-xs text-slate-500">
            Ask the main broadcast administrator to re-enable this temporary link or generate a new one.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Compact Shared Controller Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-13 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center">
              <Radio className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-black text-lg tracking-[0.1em] text-white">
              Score inshot
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
              Direct Score Controller · {linkInfo.label}
            </span>
          </div>
          {linkInfo.expiresAt && (
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Session valid until {new Date(linkInfo.expiresAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      </header>

      <StudioConsole
        initialMatchId={linkInfo.matchId ?? "live"}
        controlToken={token}
        controllerMode
        onAccessRevoked={(reason) => setDeniedReason(reason)}
      />
    </div>
  );
}
