import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { sseHub } from "../lib/sseHub.js";

export const feedRouter = Router();
feedRouter.use(requireAuth);

// GET /api/feed/stream — SSE stream for real-time feed updates
feedRouter.get("/stream", (req, res) => {
  sseHub.subscribe("feed:global", res);
});

// GET /api/feed — get the global activity feed (recent achievements across all users)
feedRouter.get("/", async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 30, 50);

    // Fetch from activity_feed table (sorted by time)
    const { data: feedData, error } = await db
      .from("activity_feed")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit * 3); // Fetch more to allow for filtering

    if (error) throw error;

    let items: any[] = [];
    if (feedData && feedData.length > 0) {
      items = feedData;
    } else {
      items = await generateFeedFromExistingData(limit * 3);
    }

    // Deduplicate by user: only show the latest post per user
    const seenUsers = new Set<string>();
    const deduplicatedItems: any[] = [];

    for (const item of items) {
      if (!seenUsers.has(item.user_id)) {
        seenUsers.add(item.user_id);
        deduplicatedItems.push(item);
      }
      if (deduplicatedItems.length >= limit) break;
    }

    // Attach "is_following" status for the current user
    const uid = req.user?.id;
    if (uid) {
      for (const item of deduplicatedItems) {
        if (item.user_id === uid) {
          item.is_following = false;
        } else {
          // Check follow status
          const followId = `${uid}_${item.user_id}`;
          const { data: followData } = await db.from("follows").select("id").eq("id", followId).single();
          item.is_following = !!followData;
        }
      }
    }

    res.json(deduplicatedItems);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/feed/share — share an achievement to the feed
feedRouter.post("/share", async (req, res) => {
  try {
    const uid = req.user!.id;
    const { type, title, description, metadata } = req.body;

    if (!type || !title) {
      res.status(400).json({ error: "type and title required" });
      return;
    }

    // Get user profile for display
    const { data: profileData } = await db.from("profiles").select("*").eq("id", uid).single();
    const profile = profileData || {};

    const feedItem = {
      user_id: uid,
      user_name: profile.name || "Student",
      user_avatar: profile.avatar_url || null,
      user_headline: profile.headline || "",
      type, // course_complete, badge_earned, project_complete, xp_milestone, streak_milestone, level_up
      title,
      description: description || "",
      metadata: metadata || {},
      likes: [],
      likes_count: 0,
      comments_count: 0,
      created_at: new Date().toISOString(),
    };

    const { data, error } = await db.from("activity_feed").insert(feedItem).select().single();
    if (error) throw error;

    // Broadcast to all SSE subscribers
    sseHub.broadcast("feed:global", "post", data);

    // Notify all followers
    try {
      const { data: followersData } = await db
        .from("follows")
        .select("follower_id")
        .eq("following_id", uid);

      if (followersData && followersData.length > 0) {
        const notifications = followersData.map((doc: any) => ({
          user_id: doc.follower_id,
          text: `${profile.name || "A user"} shared a new post.`,
          link: `/dashboard/college/network?post=${data.id}`,
          created_at: new Date().toISOString(),
          unread: true,
        }));
        await db.from("notifications").insert(notifications);
      }
    } catch (notifErr) {
      console.error("Failed to notify followers:", notifErr);
    }

    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/feed/:id/like — toggle like on a feed item
feedRouter.post("/:id/like", async (req, res) => {
  try {
    const uid = req.user!.id;
    const { data: feedData, error: fetchError } = await db
      .from("activity_feed")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (fetchError || !feedData) {
      res.status(404).json({ error: "Feed item not found" });
      return;
    }

    const likes: string[] = feedData.likes || [];
    const alreadyLiked = likes.includes(uid);

    if (alreadyLiked) {
      const newLikes = likes.filter(id => id !== uid);
      const newCount = Math.max(0, (feedData.likes_count || 0) - 1);
      await db.from("activity_feed").update({
        likes: newLikes,
        likes_count: newCount,
      }).eq("id", req.params.id);
      sseHub.broadcast("feed:global", "like", { postId: req.params.id, likes_count: newCount, likes: newLikes });
      res.json({ liked: false, likes_count: newCount });
    } else {
      const newLikes = [...likes, uid];
      const newCount = (feedData.likes_count || 0) + 1;
      await db.from("activity_feed").update({
        likes: newLikes,
        likes_count: newCount,
      }).eq("id", req.params.id);
      sseHub.broadcast("feed:global", "like", { postId: req.params.id, likes_count: newCount, likes: newLikes });
      res.json({ liked: true, likes_count: newCount });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/feed/:id/comments — get comments for a feed item
feedRouter.get("/:id/comments", async (req, res) => {
  try {
    const { data, error } = await db
      .from("activity_feed_comments")
      .select("*")
      .eq("post_id", req.params.id)
      .order("created_at");

    if (error) throw error;
    res.json(data || []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/feed/:id/comments — add a comment
feedRouter.post("/:id/comments", async (req, res) => {
  try {
    const uid = req.user!.id;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Comment text required" });
    }

    const { data: profileData } = await db.from("profiles").select("name, avatar_url").eq("id", uid).single();
    const profile = profileData || { name: null as string | null, avatar_url: null as string | null };

    // Verify feed item exists
    const { data: feedData, error: feedError } = await db
      .from("activity_feed")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (feedError || !feedData) {
      return res.status(404).json({ error: "Feed item not found" });
    }

    const commentData = {
      post_id: req.params.id,
      user_id: uid,
      user_name: profile.name || "Student",
      user_avatar: profile.avatar_url || null,
      text: text.trim(),
      created_at: new Date().toISOString(),
    };

    const { data: savedComment, error: insertError } = await db
      .from("activity_feed_comments")
      .insert(commentData)
      .select()
      .single();

    if (insertError) throw insertError;

    // Increment comments_count on the parent post
    const newCount = (feedData.comments_count || 0) + 1;
    await db.from("activity_feed").update({ comments_count: newCount }).eq("id", req.params.id);

    sseHub.broadcast("feed:global", "comment", { postId: req.params.id, comment: savedComment, comments_count: newCount });

    res.json(savedComment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/feed/:id/comments/:commentId — delete a comment (post owner or comment author)
feedRouter.delete("/:id/comments/:commentId", async (req, res) => {
  try {
    const uid = req.user!.id;
    const { id: postId, commentId } = req.params;

    // Get feed item
    const { data: feedData, error: feedError } = await db
      .from("activity_feed")
      .select("*")
      .eq("id", postId)
      .single();

    if (feedError || !feedData) {
      return res.status(404).json({ error: "Feed item not found" });
    }

    // Get comment
    const { data: commentData, error: commentError } = await db
      .from("activity_feed_comments")
      .select("*")
      .eq("id", commentId)
      .single();

    if (commentError || !commentData) {
      return res.status(404).json({ error: "Comment not found" });
    }

    const postOwnerId = feedData.user_id;
    const commentOwnerId = commentData.user_id;

    // Only allow post owner or comment author to delete
    if (uid !== postOwnerId && uid !== commentOwnerId) {
      return res.status(403).json({ error: "Not authorized to delete this comment" });
    }

    await db.from("activity_feed_comments").delete().eq("id", commentId);

    // Decrement comments_count
    const newCount = Math.max(0, (feedData.comments_count || 0) - 1);
    await db.from("activity_feed").update({ comments_count: newCount }).eq("id", postId);

    sseHub.broadcast("feed:global", "comment_deleted", { postId, commentId, comments_count: newCount });

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: Generate feed items from existing platform data
async function generateFeedFromExistingData(limit: number) {
  const feedItems: any[] = [];

  // Get recent progress completions
  try {
    const { data: progressData } = await db
      .from("progress")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(20);

    for (const row of progressData || []) {
      if (row.status === "completed") {
        // Get user profile
        const { data: profileData } = await db.from("profiles").select("*").eq("id", row.student_id).single();
        const profile = profileData || {};

        // Get course info
        const { data: courseData } = await db.from("courses").select("*").eq("id", row.course_id).single();
        const course = courseData;

        feedItems.push({
          id: `progress_${row.id}`,
          user_id: row.student_id,
          user_name: profile.name || "Student",
          user_avatar: profile.avatar_url || null,
          user_headline: profile.headline || "",
          type: "course_complete",
          title: `Completed "${course?.title || "a course"}"`,
          description: `Mastered the concepts and earned ${row.xp_earned || 0} XP`,
          metadata: {
            course_title: course?.title,
            xp_earned: row.xp_earned || 0,
            category: course?.category || "VLSI",
          },
          likes: [],
          likes_count: 0,
          created_at: row.updated_at || new Date().toISOString(),
        });
      }
    }
  } catch (e) {
    // Silently continue if table doesn't exist
  }

  // Get recent project completions
  try {
    const { data: projectData } = await db
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(15);

    for (const row of projectData || []) {
      const { data: profileData } = await db.from("profiles").select("*").eq("id", row.student_id).single();
      const profile = profileData || {};

      feedItems.push({
        id: `project_${row.id}`,
        user_id: row.student_id,
        user_name: profile.name || "Student",
        user_avatar: profile.avatar_url || null,
        user_headline: profile.headline || "",
        type: "project_complete",
        title: `Built "${row.title || "a project"}"`,
        description: row.description || "Completed a VLSI design project",
        metadata: {
          project_title: row.title,
          xp: row.xp || 0,
          badge: row.badge || null,
        },
        likes: [],
        likes_count: 0,
        created_at: row.created_at || new Date().toISOString(),
      });
    }
  } catch (e) {
    // Silently continue
  }

  // Save all synthetic items to the database so they are fully interactable (likes/comments)
  try {
    if (feedItems.length > 0) {
      const upsertItems = feedItems.map(({ id, ...data }) => ({ id, ...data }));
      await db.from("activity_feed").upsert(upsertItems);
    }
  } catch (e) {
    console.error("Failed to seed initial feed items", e);
  }

  // Sort by created_at descending and limit
  feedItems.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return feedItems.slice(0, limit);
}
