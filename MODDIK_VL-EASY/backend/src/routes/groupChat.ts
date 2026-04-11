import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { sseHub } from "../lib/sseHub.js";

export const groupChatRouter = Router();
groupChatRouter.use(requireAuth);

/**
 * Helper: get the current user's college_id from their student doc.
 * Returns null if not found.
 */
async function getUserCollegeId(uid: string): Promise<string | null> {
    const { data } = await db.from("students").select("college_id").eq("id", uid).single();
    return data?.college_id ?? null;
}

// GET /api/groupChat/stream — SSE stream for real-time chat updates
groupChatRouter.get("/stream", async (req, res) => {
    const collegeId = await getUserCollegeId(req.user!.id);
    if (!collegeId) {
        res.status(400).json({ error: "No college" });
        return;
    }
    sseHub.subscribe(`chat:${collegeId}`, res);
});

// GET /api/groupChat/messages — list latest 50 messages for user's college
groupChatRouter.get("/messages", async (req, res) => {
    try {
        const collegeId = await getUserCollegeId(req.user!.id);
        if (!collegeId) {
            return res.json([]);
        }

        const { data, error } = await db
            .from("group_chats")
            .select("*")
            .eq("college_id", collegeId)
            .order("timestamp", { ascending: false })
            .limit(50);

        if (error) throw error;

        // Reverse to get chronological order (oldest first)
        const messages = (data || []).reverse();
        res.json(messages);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/groupChat/messages — send a message (scoped to user's college)
groupChatRouter.post("/messages", async (req, res) => {
    try {
        const { text } = req.body;
        const uid = req.user!.id;

        if (!text || typeof text !== "string") {
            return res.status(400).json({ error: "Text is required" });
        }

        const collegeId = await getUserCollegeId(uid);
        if (!collegeId) {
            return res.status(400).json({ error: "No college associated with this student" });
        }

        // Fetch user name
        const { data: profileData } = await db.from("profiles").select("name").eq("id", uid).single();
        const name = profileData?.name || req.user!.name || "Student";

        const initials = name
            .split(" ")
            .map((w: string) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

        const newMsg = {
            user_id: uid,
            user_name: name,
            avatar: initials,
            text,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            timestamp: new Date().toISOString(),
            college_id: collegeId,
        };

        const { data, error } = await db.from("group_chats").insert(newMsg).select().single();
        if (error) throw error;

        // Update 'last_chat_activity' for online status
        await db.from("profiles").upsert({
            id: uid,
            last_chat_activity: new Date().toISOString(),
        });

        const saved = data;

        // Broadcast to all SSE subscribers in this college
        sseHub.broadcast(`chat:${collegeId}`, "message", saved);

        res.json(saved);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/groupChat/online — list online users in user's college (active in last 5 mins)
groupChatRouter.get("/online", async (req, res) => {
    try {
        const collegeId = await getUserCollegeId(req.user!.id);
        if (!collegeId) {
            return res.json([]);
        }

        const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

        // Query recent messages in this college
        const { data, error } = await db
            .from("group_chats")
            .select("*")
            .eq("college_id", collegeId)
            .order("timestamp", { ascending: false })
            .limit(100);

        if (error) throw error;

        const onlineMap = new Map();

        (data || []).forEach((msg: any) => {
            if (!onlineMap.has(msg.user_id)) {
                const isOnline = msg.timestamp >= fiveMinsAgo;
                onlineMap.set(msg.user_id, {
                    id: msg.user_id,
                    name: msg.user_name,
                    avatar: msg.avatar,
                    status: isOnline ? "online" : "idle",
                    lastActive: msg.timestamp,
                });
            }
        });

        const onlineUsers = Array.from(onlineMap.values());
        res.json(onlineUsers);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/groupChat/messages/:id/react — toggle an emoji reaction
groupChatRouter.post("/messages/:id/react", async (req, res) => {
    try {
        const { id } = req.params;
        const { emoji } = req.body;
        const uid = req.user!.id;
        const name = req.user!.name || "Student";

        if (!emoji) return res.status(400).json({ error: "Emoji required" });

        const { data: msgData, error: fetchError } = await db
            .from("group_chats")
            .select("*")
            .eq("id", id)
            .single();

        if (fetchError || !msgData) return res.status(404).json({ error: "Message not found" });

        // Verify the message belongs to the user's college
        const collegeId = await getUserCollegeId(uid);
        if (msgData.college_id && msgData.college_id !== collegeId) {
            return res.status(403).json({ error: "Cannot react to messages from another college" });
        }

        let reactions = msgData.reactions || [];

        // Check if user already reacted with this emoji
        const existingIndex = reactions.findIndex((r: any) => r.emoji === emoji && r.userId === uid);

        if (existingIndex >= 0) {
            reactions.splice(existingIndex, 1);
        } else {
            reactions.push({ emoji, userId: uid, userName: name });
        }

        const { error: updateError } = await db
            .from("group_chats")
            .update({ reactions })
            .eq("id", id);

        if (updateError) throw updateError;

        // Broadcast reaction update
        sseHub.broadcast(`chat:${collegeId}`, "reaction", { messageId: id, reactions });

        res.json({ success: true, reactions });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});
