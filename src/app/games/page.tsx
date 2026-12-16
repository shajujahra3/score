import React from "react";
import { StudioNav } from "@/components/layout/StudioNav";
import { MultiGameCommandCenter } from "@/components/games/MultiGameCommandCenter";

export default function GamesPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <MultiGameCommandCenter />
    </div>
  );
}
