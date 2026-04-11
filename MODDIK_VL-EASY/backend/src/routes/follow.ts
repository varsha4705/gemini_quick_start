import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";

export const followRouter = Router();

// ── Public endpoints (no auth required) ─────────────────────────────

// GET /api/follow/counts/:userId — get follower/following counts for a user
followRouter.get("/counts/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const [followersRes, followingRes] = await Promise.all([
      db.from("follows").select("id").eq("following_id", userId),
      db.from("follows").select("id").eq("follower_id", userId),
    ]);
    res.json({
      followers: followersRes.data?.length ?? 0,
      following: followingRes.data?.length ?? 0,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/follow/followers/:userId — list followers of a user
followRouter.get("/followers/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const { data, error } = await db.from("follows").select("follower_id").eq("following_id", userId);
    if (error) throw error;

    const followerIds = (data || []).map((d: any) => d.follower_id);
    const profiles = await Promise.all(
      followerIds.map(async (id: string) => {
        const { data: p } = await db.from("profiles").select("name, avatar_url, headline").eq("id", id).single();
        return { id, name: p?.name ?? "Unknown", avatarUrl: p?.avatar_url ?? null, headline: p?.headline ?? "" };
      })
    );
    res.json(profiles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/follow/following/:userId — list users that a user follows
followRouter.get("/following/:userId", async (req, res) => {
  try {
    const userId = req.params.userId;
    const { data, error } = await db.from("follows").select("following_id").eq("follower_id", userId);
    if (error) throw error;

    const followingIds = (data || []).map((d: any) => d.following_id);
    const profiles = await Promise.all(
      followingIds.map(async (id: string) => {
        const { data: p } = await db.from("profiles").select("name, avatar_url, headline").eq("id", id).single();
        return { id, name: p?.name ?? "Unknown", avatarUrl: p?.avatar_url ?? null, headline: p?.headline ?? "" };
      })
    );
    res.json(profiles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── Authenticated endpoints ─────────────────────────────────────────
followRouter.use(requireAuth);

// POST /api/follow/:userId — follow a user
followRouter.post("/:userId", async (req, res) => {
  try {
    const followerId = req.user!.id;
    const followingId = req.params.userId;

    if (followerId === followingId) {
      res.status(400).json({ error: "Cannot follow yourself" });
      return;
    }

    // Check if target user exists
    const { data: targetData, error: targetError } = await db
      .from("profiles")
      .select("id")
      .eq("id", followingId)
      .single();

    if (targetError || !targetData) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const followDocId = `${followerId}_${followingId}`;

    // Check if already following
    const { data: existingData } = await db.from("follows").select("id").eq("id", followDocId).single();

    if (existingData) {
      res.status(409).json({ error: "Already following this user" });
      return;
    }

    const { error: insertError } = await db.from("follows").insert({
      id: followDocId,
      follower_id: followerId,
      following_id: followingId,
      created_at: new Date().toISOString(),
    });

    if (insertError) throw insertError;

    res.json({ success: true, following: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/follow/:userId — unfollow a user
followRouter.delete("/:userId", async (req, res) => {
  try {
    const followerId = req.user!.id;
    const followingId = req.params.userId;

    const followDocId = `${followerId}_${followingId}`;

    // Check if follow exists
    const { data: existingData } = await db.from("follows").select("id").eq("id", followDocId).single();

    if (!existingData) {
      res.status(404).json({ error: "Not following this user" });
      return;
    }

    const { error } = await db.from("follows").delete().eq("id", followDocId);
    if (error) throw error;

    res.json({ success: true, following: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/follow/status/:userId — check if current user follows target
followRouter.get("/status/:userId", async (req, res) => {
  try {
    const followerId = req.user!.id;
    const followingId = req.params.userId;
    const followDocId = `${followerId}_${followingId}`;
    const { data } = await db.from("follows").select("id").eq("id", followDocId).single();
    res.json({ following: !!data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
