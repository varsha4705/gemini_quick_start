import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";

export const announcementsRouter = Router();

// GET /api/announcements — requires auth
announcementsRouter.get("/", requireAuth, async (_req, res) => {
  try {
    const { data: rows, error } = await db.from("announcements").select("*");

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const announcements = (rows ?? [])
      .map(a => ({
        id:       a.id,
        title:    a.title,
        content:  a.content,
        author:   a.author,
        date:     new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        category: a.category,
        pinned:   a.is_pinned,
        priority: a.priority,
        _pinned:  a.is_pinned ? 1 : 0,
        _created: new Date(a.created_at).getTime(),
      }))
      .sort((a, b) => b._pinned - a._pinned || b._created - a._created)
      .map(({ _pinned, _created, ...rest }) => rest);

    res.json(announcements);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
