import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { chatCompletion } from "../lib/openai.js";

export const chatRouter = Router();
chatRouter.use(requireAuth);

// POST /api/chat — send a message, get AI response
chatRouter.post("/", async (req, res) => {
  try {
    const { conversationId, message, context } = req.body;
    const uid = req.user!.id;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    let convId = conversationId;

    // Create new conversation if needed
    if (!convId) {
      const title = message.length > 60 ? message.slice(0, 57) + "..." : message;
      const newConv = {
        user_id: uid,
        context: context ?? null,
        title,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await db.from("conversations").insert(newConv).select().single();
      if (error) throw error;
      convId = data.id;
    } else {
      // Verify ownership
      const { data, error } = await db.from("conversations").select("*").eq("id", convId).single();
      if (error || !data || data.user_id !== uid) {
        return res.status(403).json({ error: "Conversation not found" });
      }
    }

    // Save user message
    await db.from("conversation_messages").insert({
      conversation_id: convId,
      role: "user",
      content: message,
      created_at: new Date().toISOString(),
    });

    // Load recent message history for context
    const { data: historyData } = await db
      .from("conversation_messages")
      .select("role, content")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: false })
      .limit(20);

    // Reverse to get ascending order (oldest first)
    const history = (historyData || []).reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content as string,
    }));

    // Get conversation context
    const { data: convData } = await db.from("conversations").select("*").eq("id", convId).single();
    const convContext = convData?.context ?? context;

    // Call OpenAI
    const response = await chatCompletion(history, convContext);

    // Save assistant response
    await db.from("conversation_messages").insert({
      conversation_id: convId,
      role: "assistant",
      content: response,
      created_at: new Date().toISOString(),
    });

    // Update conversation timestamp
    await db.from("conversations").update({
      updated_at: new Date().toISOString(),
    }).eq("id", convId);

    res.json({
      conversationId: convId,
      response,
      title: convData?.title ?? message.slice(0, 60),
    });
  } catch (err: any) {
    console.error("[chat] Error:", err.message);
    res.status(500).json({ error: "Failed to get AI response" });
  }
});

// GET /api/chat/conversations — list user's conversations
chatRouter.get("/conversations", async (req, res) => {
  try {
    const { data, error } = await db
      .from("conversations")
      .select("id, title, context, updated_at")
      .eq("user_id", req.user!.id)
      .order("updated_at", { ascending: false })
      .limit(30);

    if (error) throw error;

    res.json(data || []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chat/conversations/:id/messages — get messages
chatRouter.get("/conversations/:id/messages", async (req, res) => {
  try {
    const convId = req.params.id;

    // Verify ownership
    const { data: convData, error: convError } = await db
      .from("conversations")
      .select("*")
      .eq("id", convId)
      .single();

    if (convError || !convData || convData.user_id !== req.user!.id) {
      return res.status(403).json({ error: "Conversation not found" });
    }

    const { data, error } = await db
      .from("conversation_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", convId)
      .order("created_at");

    if (error) throw error;

    res.json(data || []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/chat/conversations/:id — delete a conversation
chatRouter.delete("/conversations/:id", async (req, res) => {
  try {
    const convId = req.params.id;

    // Verify ownership
    const { data: convData, error: convError } = await db
      .from("conversations")
      .select("*")
      .eq("id", convId)
      .single();

    if (convError || !convData || convData.user_id !== req.user!.id) {
      return res.status(403).json({ error: "Conversation not found" });
    }

    // Delete all messages first
    await db.from("conversation_messages").delete().eq("conversation_id", convId);

    // Delete the conversation
    await db.from("conversations").delete().eq("id", convId);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
