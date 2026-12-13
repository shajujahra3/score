"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useMatchStream } from "@/hooks/useMatchStream";
import { BroadcastCanvas } from "@/components/overlay/BroadcastCanvas";

function OverlayMatchInner() {
  const params = useParams<{ matchId: string }>();
  const searchParams = useSearchParams();
  const matchId = Number(params.matchId);
  const bgParam = searchParams.get("bg");
  const scaleRaw = searchParams.get("scale");
  const scaleParam = scaleRaw ? Number(scaleRaw) : null;

  const { match, serverTimeOffsetMs } = useMatchStream(
    Number.isInteger(matchId) && matchId > 0 ? matchId : null
  );

  if (!match) {
    // Keep clean transparent canvas in OBS while connecting or if match not ready
    return (
      <div
        className="w-screen h-screen overflow-hidden"
        style={{
          background:
            bgParam === "green"
              ? "#00FF00"
              : bgParam === "black"
                ? "#000000"
                : "transparent",
        }}
      />
    );
  }

  return (
    <BroadcastCanvas
      match={match}
      serverTimeOffsetMs={serverTimeOffsetMs}
      bgParam={bgParam}
      scaleParam={scaleParam}
    />
  );
}

export default function MatchOverlayPage() {
  return (
    <Suspense fallback={<div className="w-screen h-screen bg-transparent" />}>
      <OverlayMatchInner />
    </Suspense>
  );
}
