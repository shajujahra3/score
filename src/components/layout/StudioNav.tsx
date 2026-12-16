"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  LogOut,
  Palette,
  Radio,
  Shield,
  Sliders,
  Users,
} from "lucide-react";
import { ShareAccessModal } from "./ShareAccessModal";

const BASE_NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/games", label: "Multi-Game", icon: LayoutGrid },
  { href: "/studio", label: "Operator Studio", icon: Sliders },
  { href: "/teams", label: "Teams & Lineups", icon: Users },
  { href: "/templates", label: "Templates & Sponsors", icon: Palette },
];

export function StudioNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<{
    id?: number;
    username: string;
    displayName: string;
    role?: "SUPER_ADMIN" | "PRODUCER" | "OPERATOR";
  } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) {
          setAdminUser(d.user);
        }
      })
      .catch(() => {
        // non-fatal
      });
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  const navItems =
    adminUser?.role === "SUPER_ADMIN"
      ? [...BASE_NAV_ITEMS, { href: "/admin/users", label: "Users", icon: Shield }]
      : BASE_NAV_ITEMS;

  const overlayHref =
    adminUser && adminUser.role !== "SUPER_ADMIN"
      ? `/overlay/u/${encodeURIComponent(adminUser.username)}/live?bg=black`
      : "/overlay/live?bg=black";

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
                <Radio className="w-4 h-4 text-white" />
              </div>
              <div className="leading-none">
                <span className="font-display font-black text-xl tracking-[0.08em] text-white">
                  Score inshot
                </span>
                <span className="hidden xl:inline-block ml-2 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
                  BROADCAST STUDIO
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden md:inline">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-semibold transition-colors"
              title="Share temporary score controller URL or change password"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share Control</span>
            </button>

            <Link
              href={overlayHref}
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold tracking-wide transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="hidden sm:inline">Active Overlay</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            {adminUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-200 text-xs font-semibold transition-colors"
                title={`Signed in as ${adminUser.username} (${adminUser.role || "ADMIN"}) — Click to Sign Out`}
              >
                <span className="hidden lg:inline text-slate-300">
                  {adminUser.username}
                </span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <ShareAccessModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        currentUsername={adminUser?.username}
        onAccountUpdated={(username) =>
          setAdminUser((prev) =>
            prev ? { ...prev, username } : { username, displayName: username }
          )
        }
      />
    </>
  );
}
