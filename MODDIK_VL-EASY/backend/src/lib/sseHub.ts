/**
 * Lightweight SSE (Server-Sent Events) hub for real-time push.
 *
 * Channels are keyed by a string (e.g. "chat:<collegeId>", "feed:global").
 * Each channel holds a Set of Express Response objects.
 */

import type { Response } from "express";

class SSEHub {
  private channels = new Map<string, Set<Response>>();

  /** Subscribe a response to a channel. Sets SSE headers and handles cleanup. */
  subscribe(channel: string, res: Response): void {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // disable nginx buffering
    });
    res.write(":ok\n\n"); // initial comment to confirm connection

    if (!this.channels.has(channel)) {
      this.channels.set(channel, new Set());
    }
    this.channels.get(channel)!.add(res);

    // Keep-alive ping every 30s to prevent proxy/load-balancer timeouts
    const keepAlive = setInterval(() => {
      res.write(":ping\n\n");
    }, 30_000);

    // Cleanup on client disconnect
    res.on("close", () => {
      clearInterval(keepAlive);
      const subs = this.channels.get(channel);
      if (subs) {
        subs.delete(res);
        if (subs.size === 0) this.channels.delete(channel);
      }
    });
  }

  /** Broadcast a named event with JSON data to all subscribers on a channel. */
  broadcast(channel: string, event: string, data: unknown): void {
    const subs = this.channels.get(channel);
    if (!subs || subs.size === 0) return;

    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of subs) {
      res.write(payload);
    }
  }
}

export const sseHub = new SSEHub();
