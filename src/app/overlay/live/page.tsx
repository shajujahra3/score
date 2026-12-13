"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useMatchStream } from "@/hooks/useMatchStream";
import { BroadcastCanvas } from "@/components/overlay/BroadcastCanvas";

function LiveOverlayInner() {
  const searchParams = useSearchParams();
  const bgParam = searchParams.get("bg");
  const scaleRaw = searchParams.get("scale");
  const scaleParam = scaleRaw ? Number(scaleRaw) : null;

  const { match, serverTimeOffsetMs } = useMatchStream("live");

  if (!match) {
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

export default function LiveOverlayPage() {
  return (
    <Suspense fallback={<div className="w-screen h-screen bg-transparent" />}>
      <LiveOverlayInner />
    </Suspense>
  );
}
