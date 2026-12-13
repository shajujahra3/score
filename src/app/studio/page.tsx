import React from "react";
import { StudioNav } from "@/components/layout/StudioNav";
import { StudioConsole } from "@/components/studio/StudioConsole";

export default function StudioLivePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <StudioConsole initialMatchId="live" />
    </div>
  );
}
