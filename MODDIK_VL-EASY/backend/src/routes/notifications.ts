import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

// GET /api/notifications
notificationsRouter.get("/", async (req, res) => {
  try {
    const { data: rows, error } = await db
      .from("notifications")
      .select("*")
      .eq("user_id", req.user!.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const notifications = (rows ?? []).map((n) => ({
      id: n.id,
      text: n.text,
      time: formatRelative(n.created_at),
      unread: n.unread ?? true,
      link: n.link || null,
    }));

    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

function formatRelative(dt: string | null): string {
  if (!dt) return "just now";
  const diff = Date.now() - new Date(dt).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(diff / 3_600_000);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(diff / 86_400_000);
  return `${days}d ago`;
}
