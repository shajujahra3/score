"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  CalendarClock,
  EyeOff,
  Image as ImageIcon,
  MapPin,
  Megaphone,
  Mic,
  Radio,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import type { CustomBannerKind, HydratedMatch, SponsorDTO } from "@/lib/types";

interface CustomBannersPanelProps {
  match: HydratedMatch;
  busy: boolean;
  onTriggerCustomBanner: (payload: {
    kind: CustomBannerKind;
    badge: string;
    title: string;
    subtitle?: string;
    accentColor?: string;
    durationMs: number;
    pinned: boolean;
  }) => Promise<void>;
  onTriggerSponsorBanner: (payload: {
    sponsorId?: number;
    sponsorName: string;
    logoUrl: string;
    badge?: string;
    tagline?: string;
    bannerMode: "CARD" | "FULL_IMAGE";
    accentColor?: string;
    durationMs: number;
    pinned: boolean;
  }) => Promise<void>;
  onHideBanner: () => Promise<void>;
}

interface SavedBannerPreset {
  id: string;
  kind: CustomBannerKind;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
}

const BANNER_KINDS: Array<{
  kind: CustomBannerKind;
  label: string;
  badge: string;
  accent: string;
  titlePlaceholder: string;
  subtitlePlaceholder: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    kind: "STADIUM",
    label: "Stadium",
    badge: "LIVE VENUE",
    accent: "#38BDF8",
    titlePlaceholder: "Jaber Al-Ahmad Stadium / ملعب جابر الأحمد الدولي",
    subtitlePlaceholder: "Kuwait City · Attendance 42,500 · 24°C",
    icon: MapPin,
  },
  {
    kind: "COMMENTATOR",
    label: "Commentator",
    badge: "LIVE COMMENTARY",
    accent: "#A855F7",
    titlePlaceholder: "Fahad Al-Otaibi / فهد العتيبي",
    subtitlePlaceholder: "Match Commentary · Booth A",
    icon: Mic,
  },
  {
    kind: "GUEST",
    label: "Guest / VIP",
    badge: "SPECIAL GUEST",
    accent: "#F59E0B",
    titlePlaceholder: "Bader Al-Mutawa / بدر المطوع",
    subtitlePlaceholder: "Studio Analyst & Former Captain",
    icon: UserCheck,
  },
  {
    kind: "NEXT_MATCH",
    label: "Next Match",
    badge: "UP NEXT",
    accent: "#10B981",
    titlePlaceholder: "Al-Qadsia SC vs Al-Arabi SC",
    subtitlePlaceholder: "Kick-Off 21:00 AST · Live on Channel 1",
    icon: CalendarClock,
  },
  {
    kind: "LIVESTREAM",
    label: "Watch Live",
    badge: "WATCH LIVESTREAM",
    accent: "#EF4444",
    titlePlaceholder: "Watch Live on YouTube & Twitch",
    subtitlePlaceholder: "youtube.com/@ScoreBroadcastLive · #MatchdayLive",
    icon: Radio,
  },
  {
    kind: "ANNOUNCEMENT",
    label: "Custom",
    badge: "BROADCAST INFO",
    accent: "#38BDF8",
    titlePlaceholder: "Enter headline (English or العربية)...",
    subtitlePlaceholder: "Optional subtitle or details...",
    icon: Megaphone,
  },
];

const STORAGE_KEY = "score_custom_banner_deck_v1";

export function CustomBannersPanel({
  match,
  busy,
  onTriggerCustomBanner,
  onTriggerSponsorBanner,
  onHideBanner,
}: CustomBannersPanelProps) {
  const [panelTab, setPanelTab] = useState<"text" | "sponsor">("text");

  // Text lower-third state
  const [kind, setKind] = useState<CustomBannerKind>("STADIUM");
  const [badge, setBadge] = useState("LIVE VENUE");
  const [title, setTitle] = useState(
    match.venue || "Jaber Al-Ahmad International Stadium"
  );
  const [subtitle, setSubtitle] = useState(match.title || "");
  const [accentColor, setAccentColor] = useState("#38BDF8");
  const [durationSec, setDurationSec] = useState<number>(10);
  const [savedDeck, setSavedDeck] = useState<SavedBannerPreset[]>([]);

  // Sponsor banner state
  const [allSponsors, setAllSponsors] = useState<SponsorDTO[]>(match.sponsors);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorBadge, setSponsorBadge] = useState("OFFICIAL SPONSOR");
  const [sponsorTagline, setSponsorTagline] = useState("");
  const [sponsorLogoUrl, setSponsorLogoUrl] = useState("");
  const [sponsorMode, setSponsorMode] = useState<"CARD" | "FULL_IMAGE">("CARD");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedDeck(parsed);
      }
    } catch {
      // ignore localStorage errors
    }
  }, []);

  useEffect(() => {
    fetch("/api/sponsors", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.sponsors)) setAllSponsors(d.sponsors);
      })
      .catch(() => {
        // fallback to match.sponsors
      });
  }, [match.id]);

  const persistDeck = (next: SavedBannerPreset[]) => {
    setSavedDeck(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const selectKind = (targetKind: CustomBannerKind) => {
    const meta = BANNER_KINDS.find((k) => k.kind === targetKind)!;
    setKind(targetKind);
    setBadge(meta.badge);
    setAccentColor(meta.accent);

    if (targetKind === "STADIUM") {
      setTitle(match.venue || "Jaber Al-Ahmad International Stadium");
      setSubtitle(match.title || "Kuwait City · Live Broadcast");
    } else if (targetKind === "NEXT_MATCH") {
      setTitle("Al-Qadsia SC vs Al-Arabi SC");
      setSubtitle("Kick-Off 21:00 AST · Live on Channel 1");
    } else if (targetKind === "LIVESTREAM") {
      setTitle("Watch Live on YouTube & Twitch");
      setSubtitle("youtube.com/@ScoreBroadcastLive · #MatchdayLive");
    } else if (targetKind === "COMMENTATOR") {
      setTitle("Fahad Al-Otaibi & Martin Tyler");
      setSubtitle("Match Commentary · Booth A");
    } else if (targetKind === "GUEST") {
      setTitle("Bader Al-Mutawa");
      setSubtitle("Studio Analyst & Former Captain");
    } else {
      setTitle("");
      setSubtitle("");
    }
  };

  const activeMeta = BANNER_KINDS.find((k) => k.kind === kind)!;

  const handleFire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onTriggerCustomBanner({
      kind,
      badge: badge.trim() || activeMeta.badge,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      accentColor,
      durationMs: durationSec === 0 ? 0 : durationSec * 1000,
      pinned: durationSec === 0,
    });
  };

  const handleFireSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sponsorLogoUrl || !sponsorName.trim()) return;
    await onTriggerSponsorBanner({
      sponsorName: sponsorName.trim(),
      logoUrl: sponsorLogoUrl,
      badge: sponsorBadge.trim() || "OFFICIAL SPONSOR",
      tagline: sponsorTagline.trim() || undefined,
      bannerMode: sponsorMode,
      accentColor,
      durationMs: durationSec === 0 ? 0 : durationSec * 1000,
      pinned: durationSec === 0,
    });
  };

  const handleQuickUploadSponsorBanner = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "sponsors");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      setSponsorLogoUrl(data.url);
      if (!sponsorName.trim()) {
        setSponsorName(file.name.replace(/\.[^.]+$/, ""));
      }
    }
  };

  const handleSaveToDeck = () => {
    if (!title.trim()) return;
    const preset: SavedBannerPreset = {
      id: `deck-${Date.now()}`,
      kind,
      badge: badge.trim() || activeMeta.badge,
      title: title.trim(),
      subtitle: subtitle.trim(),
      accentColor,
    };
    persistDeck([preset, ...savedDeck].slice(0, 12));
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-300">
            <Megaphone className="w-4 h-4" />
            <span>Custom &amp; Sponsor Lower-Thirds</span>
          </div>

          <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setPanelTab("text")}
              className={`px-2.5 py-1 rounded-md ${
                panelTab === "text"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Titles (Auto LTR/RTL)
            </button>
            <button
              type="button"
              onClick={() => setPanelTab("sponsor")}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 ${
                panelTab === "sponsor"
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Sponsor Banners</span>
            </button>
          </div>
        </div>

        {match.overlayState.activeBanner && (
          <button
            type="button"
            disabled={busy}
            onClick={onHideBanner}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[11px] font-bold"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hide Banner</span>
          </button>
        )}
      </div>

      {panelTab === "text" ? (
        <>
          {/* Category Quick Tabs */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {BANNER_KINDS.map((item) => {
              const Icon = item.icon;
              const active = kind === item.kind;
              return (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => selectKind(item.kind)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-colors ${
                    active
                      ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Form with auto LTR/RTL support */}
          <form onSubmit={handleFire} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr_54px] gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Tag / Badge (EN or AR)
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder={activeMeta.badge}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Main Title (Auto RTL if Arabic)
                </label>
                <input
                  type="text"
                  dir="auto"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={activeMeta.titlePlaceholder}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Accent
                </label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full h-[32px] rounded-xl bg-slate-950 border border-slate-700 p-0.5 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto_auto] gap-2 items-end">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Subtitle / Details (Optional)
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={activeMeta.subtitlePlaceholder}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Duration
                </label>
                <select
                  value={durationSec}
                  onChange={(e) => setDurationSec(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value={6}>Auto-hide 6s</option>
                  <option value={10}>Auto-hide 10s</option>
                  <option value={15}>Auto-hide 15s</option>
                  <option value={0}>Pin (Stay On Air)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleSaveToDeck}
                disabled={!title.trim()}
                className="flex items-center justify-center gap-1 h-[32px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold"
                title="Save to Quick-Fire Deck"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>

              <button
                type="submit"
                disabled={busy || !title.trim()}
                className="flex items-center justify-center gap-1.5 h-[32px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-black uppercase tracking-wider"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Show On Air</span>
              </button>
            </div>
          </form>

          {/* Saved Quick-Fire Deck */}
          {savedDeck.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Quick-Fire Saved Lower-Thirds (1-Click Air)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {savedDeck.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 pl-2.5 pr-1 py-1 text-xs"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.accentColor }}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        onTriggerCustomBanner({
                          kind: item.kind,
                          badge: item.badge,
                          title: item.title,
                          subtitle: item.subtitle || undefined,
                          accentColor: item.accentColor,
                          durationMs: durationSec === 0 ? 0 : durationSec * 1000,
                          pinned: durationSec === 0,
                        })
                      }
                      className="text-slate-200 hover:text-sky-300 font-semibold max-w-[200px] truncate"
                      title={`${item.badge}: ${item.title}`}
                    >
                      <span className="text-[10px] font-bold uppercase text-slate-400 mr-1.5">
                        {item.badge}
                      </span>
                      {item.title}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistDeck(savedDeck.filter((d) => d.id !== item.id))
                      }
                      className="p-1 text-slate-500 hover:text-rose-400"
                      title="Remove saved banner"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        /* SPONSOR BANNER LAUNCHER */
        <div className="space-y-3">
          {allSponsors.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Saved Sponsors (Click to Fire Lower-Third Banner)
              </div>
              <div className="flex flex-wrap gap-2">
                {allSponsors.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onTriggerSponsorBanner({
                        sponsorId: s.id,
                        sponsorName: s.name,
                        logoUrl: s.logoUrl,
                        badge: sponsorBadge.trim() || "OFFICIAL SPONSOR",
                        tagline: sponsorTagline.trim() || undefined,
                        bannerMode:
                          s.placement === "LOWER_THIRD" ? "FULL_IMAGE" : sponsorMode,
                        accentColor,
                        durationMs: durationSec === 0 ? 0 : durationSec * 1000,
                        pinned: durationSec === 0,
                      })
                    }
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 transition-colors"
                  >
                    <img
                      src={s.logoUrl}
                      alt={s.name}
                      className="h-6 max-w-[70px] object-contain"
                    />
                    <span className="text-xs font-bold text-slate-200">
                      {s.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleFireSponsor} className="space-y-2.5 pt-1 border-t border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Sponsor Name
                </label>
                <input
                  type="text"
                  dir="auto"
                  required
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="Sponsor Brand / اسم الراعي"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={sponsorBadge}
                  onChange={(e) => setSponsorBadge(e.target.value)}
                  placeholder="OFFICIAL SPONSOR / الراعي الرسمي"
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Display Mode
                </label>
                <select
                  value={sponsorMode}
                  onChange={(e) =>
                    setSponsorMode(e.target.value as "CARD" | "FULL_IMAGE")
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="CARD">Logo + Text Lower-Third</option>
                  <option value="FULL_IMAGE">Full-Width Banner PNG</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 items-end">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Tagline / Promo Text (Optional)
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={sponsorTagline}
                  onChange={(e) => setSponsorTagline(e.target.value)}
                  placeholder="Official Broadcast Partner · www.sponsor.com"
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <label className="cursor-pointer flex items-center justify-center gap-1.5 h-[32px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">
                {sponsorLogoUrl ? (
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{sponsorLogoUrl ? "Artwork Ready ✓" : "Upload PNG"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleQuickUploadSponsorBanner(f);
                  }}
                />
              </label>

              <button
                type="submit"
                disabled={busy || !sponsorLogoUrl || !sponsorName.trim()}
                className="flex items-center justify-center gap-1.5 h-[32px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black uppercase tracking-wider"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Air Sponsor</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
