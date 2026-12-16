import { prisma } from "@/lib/prisma";
import { getHydratedMatch, getUserLiveMatchId } from "@/lib/match-service";
import { realtimeHub, type RealtimePayload } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const user = await prisma.adminUser.findUnique({
    where: { username: username.trim().toLowerCase() },
    select: { id: true, isEnabled: true },
  });

  if (!user || !user.isEnabled) {
    return new Response("User not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const sendPing = () => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        const liveId = await getUserLiveMatchId(user.id);
        const match = liveId ? await getHydratedMatch(liveId) : null;
        send("snapshot", {
          type: "snapshot",
          match,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        console.error("User live SSE initial snapshot error:", err);
        send("snapshot", {
          type: "snapshot",
          match: null,
          timestamp: new Date().toISOString(),
        });
      }

      const listener = (payload: RealtimePayload) => {
        send(payload.type, payload);
      };

      const unsubscribe = realtimeHub.subscribeUserLive(user.id, listener);
      const heartbeat = setInterval(sendPing, 15000);

      request.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
