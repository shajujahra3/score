import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  MonitorPlay,
  Palette,
  Radio,
  Sliders,
  Tv,
  Users,
} from "lucide-react";
import { StudioNav } from "@/components/layout/StudioNav";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-10">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/60 p-8 sm:p-10 shadow-2xl">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-bold uppercase tracking-[0.2em]">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Score inshot · Multi-Sport Ready Broadcast Engine</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-black uppercase tracking-wide text-white leading-tight">
              Score inshot — Live Broadcast Scoreboard &amp; Overlay Studio
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">
              Control live match clocks, stoppage time, one-click goals, cards,
              substitutions, lineups, and penalty shootouts from a low-latency
              operator console—pushed in real time over Server-Sent Events to
              hardware-accelerated 1080p/4K OBS &amp; vMix browser sources.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors shadow-lg shadow-sky-500/25"
              >
                <Sliders className="w-4 h-4" />
                <span>Open Operator Studio</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/overlay/live?bg=black"
                target="_blank"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition-colors"
              >
                <MonitorPlay className="w-4 h-4 text-emerald-400" />
                <span>Launch Active Overlay</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Core Modules */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            href="/studio"
            className="group rounded-2xl border border-slate-800 bg-slate-900/70 hover:bg-slate-900 hover:border-sky-500/40 p-6 transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Sliders className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white group-hover:text-sky-300 transition-colors">
              Operator Studio
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Server-synced clock, stoppage time, phase progression (ET &amp;
              Penalties), one-click goals, jersey/name player finder,
              substitutions, and one-click undo.
            </p>
          </Link>

          <Link
            href="/teams"
            className="group rounded-2xl border border-slate-800 bg-slate-900/70 hover:bg-slate-900 hover:border-emerald-500/40 p-6 transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white group-hover:text-emerald-300 transition-colors">
              Bulk Teams &amp; Lineups
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Create multiple teams and squads simultaneously via multi-row form
              or CSV/JSON import, upload crests, set starting XIs, and launch
              matches live.
            </p>
          </Link>

          <Link
            href="/templates"
            className="group rounded-2xl border border-slate-800 bg-slate-900/70 hover:bg-slate-900 hover:border-amber-500/40 p-6 transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Palette className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white group-hover:text-amber-300 transition-colors">
              Templates &amp; Sponsors
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Customize FIFA-inspired presets, positioning, typography, element
              visibility, and sponsor logos with live 1080p animation test
              triggers.
            </p>
          </Link>
        </section>

        {/* OBS / vMix Browser Source Quick Guide */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-300">
            <Tv className="w-4 h-4 text-sky-400" />
            <span>OBS / vMix Browser Source URLs (1920 × 1080)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 mb-1">Active Live Match (Transparent Alpha)</div>
              <div className="text-emerald-300">/overlay/live?bg=transparent</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 mb-1">Chroma-Key Green Screen</div>
              <div className="text-emerald-300">/overlay/live?bg=green</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 mb-1">Specific Match + Solid Black</div>
              <div className="text-sky-300">/overlay/1?bg=black</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 mb-1">Custom Hex Background + Scale Override</div>
              <div className="text-sky-300">/overlay/live?bg=hex:0B1120&amp;scale=1.1</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
