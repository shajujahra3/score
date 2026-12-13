import React from "react";
import { StudioNav } from "@/components/layout/StudioNav";
import { TemplatesWorkspace } from "@/components/templates/TemplatesWorkspace";

export default function TemplatesPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <StudioNav />
      <TemplatesWorkspace />
    </div>
  );
}
