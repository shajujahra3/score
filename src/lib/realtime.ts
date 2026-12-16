import { EventEmitter } from "events";
import type { HydratedMatch } from "@/lib/types";
import {
  getHydratedMatch,
  getLiveMatchId,
  getUserLiveMatchId,
} from "@/lib/match-service";

export interface RealtimePayload {
  type: "snapshot" | "state_update" | "live_match_changed";
  match: HydratedMatch | null;
  timestamp: string;
}

class RealtimeHub {
  private emitter: EventEmitter;

  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(500);
  }

  subscribeMatch(
    matchId: number,
    listener: (payload: RealtimePayload) => void
  ): () => void {
    const channel = `match:${matchId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  subscribeLive(listener: (payload: RealtimePayload) => void): () => void {
    this.emitter.on("live", listener);
    return () => {
      this.emitter.off("live", listener);
    };
  }

  subscribeUserLive(
    userId: number,
    listener: (payload: RealtimePayload) => void
  ): () => void {
    const channel = `user:${userId}:live`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  async broadcastMatchUpdate(matchId: number): Promise<HydratedMatch | null> {
    const hydrated = await getHydratedMatch(matchId);
    const payload: RealtimePayload = {
      type: "state_update",
      match: hydrated,
      timestamp: new Date().toISOString(),
    };
    this.emitter.emit(`match:${matchId}`, payload);

    // Notify global active live overlay if this match is the global live match
    const liveId = await getLiveMatchId();
    if (liveId === matchId) {
      this.emitter.emit("live", payload);
    }

    // Notify per-user live overlay if this match is the owner's live match
    if (hydrated?.ownerId) {
      const userLiveId = await getUserLiveMatchId(hydrated.ownerId);
      if (userLiveId === matchId) {
        this.emitter.emit(`user:${hydrated.ownerId}:live`, payload);
      }
    }

    return hydrated;
  }

  async broadcastLiveMatchSwitch(matchId?: number | null): Promise<void> {
    const targetId = matchId ?? (await getLiveMatchId());
    const hydrated = targetId ? await getHydratedMatch(targetId) : null;
    const payload: RealtimePayload = {
      type: "live_match_changed",
      match: hydrated,
      timestamp: new Date().toISOString(),
    };
    this.emitter.emit("live", payload);

    if (hydrated?.ownerId) {
      this.emitter.emit(`user:${hydrated.ownerId}:live`, payload);
    }
  }

  async broadcastUserLiveSwitch(userId: number, matchId?: number | null): Promise<void> {
    const targetId = matchId ?? (await getUserLiveMatchId(userId));
    const hydrated = targetId ? await getHydratedMatch(targetId) : null;
    const payload: RealtimePayload = {
      type: "live_match_changed",
      match: hydrated,
      timestamp: new Date().toISOString(),
    };
    this.emitter.emit(`user:${userId}:live`, payload);
  }

  async broadcastTemplateRefresh(templateId: number): Promise<void> {
    const { prisma } = await import("@/lib/prisma");
    const affected = await prisma.match.findMany({
      where: { templateId },
      select: { id: true },
    });
    await Promise.all(affected.map((m) => this.broadcastMatchUpdate(m.id)));
  }

  async broadcastAllActiveMatches(): Promise<void> {
    const { prisma } = await import("@/lib/prisma");
    const active = await prisma.match.findMany({
      where: { status: { in: ["LIVE", "PAUSED", "SCHEDULED"] } },
      select: { id: true },
      take: 30,
    });
    await Promise.all(active.map((m) => this.broadcastMatchUpdate(m.id)));
  }
}

const globalForRealtime = globalThis as unknown as {
  realtimeHub: RealtimeHub | undefined;
};

export const realtimeHub =
  globalForRealtime.realtimeHub ?? (globalForRealtime.realtimeHub = new RealtimeHub());
