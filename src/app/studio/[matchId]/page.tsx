import React from "react";
import { StudioNav } from "@/components/layout/StudioNav";
import { StudioConsole } from "@/components/studio/StudioConsole";

export default async function StudioMatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const id = Number(matchId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <StudioConsole
        initialMatchId={Number.isInteger(id) && id > 0 ? id : "live"}
      />
    </div>
  );
}
