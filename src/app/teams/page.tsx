import React from "react";
import { StudioNav } from "@/components/layout/StudioNav";
import { TeamsWorkspace } from "@/components/teams/TeamsWorkspace";

export default function TeamsPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <TeamsWorkspace />
    </div>
  );
}
