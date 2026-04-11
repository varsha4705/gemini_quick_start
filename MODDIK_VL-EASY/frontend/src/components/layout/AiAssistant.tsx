"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, X, Send, Sparkles, MessageSquare, Plus, ArrowLeft, Trash2, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ChatMessage {
  id?: string;
  role: "assistant" | "user";
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  context: string | null;
  updated_at: string;
}

type View = "history" | "chat";

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("history");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations when panel opens
  useEffect(() => {
    if (open) {
      apiFetch<Conversation[]>("/api/chat/conversations")
        .then(setConversations)
        .catch(console.error);
    }
  }, [open]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const openConversation = useCallback(async (convId: string) => {
    setActiveConvId(convId);
    setView("chat");
    setLoadingHistory(true);
    try {
      const msgs = await apiFetch<ChatMessage[]>(`/api/chat/conversations/${convId}/messages`);
      setMessages(msgs);
    } catch {
      setMessages([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const startNewChat = useCallback(() => {
    setActiveConvId(null);
    setMessages([]);
    setView("chat");
  }, []);

  const goBackToHistory = useCallback(() => {
    setView("history");
    setActiveConvId(null);
    setMessages([]);
    // Refresh conversation list
    apiFetch<Conversation[]>("/api/chat/conversations")
      .then(setConversations)
      .catch(console.error);
  }, []);

  const deleteConversation = useCallback(async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiFetch(`/api/chat/conversations/${convId}`, { method: "DELETE" });
      setConversations((prev) => prev.filter((c) => c.id !== convId));
    } catch {
      // ignore
    }
  }, []);

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending) return;
    const userMessage = input.trim();
    setInput("");
    setSending(true);

    // Optimistically add user message
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

    try {
      const result = await apiFetch<{ conversationId: string; response: string; title: string }>(
        "/api/chat",
        {
          method: "POST",
          body: JSON.stringify({
            conversationId: activeConvId,
            message: userMessage,
          }),
        }
      );

      setActiveConvId(result.conversationId);
      setMessages((prev) => [...prev, { role: "assistant", content: result.response }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process your request. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  }, [input, sending, activeConvId]);

  const formatTime = (dt: string) => {
    const diff = Date.now() - new Date(dt).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(diff / 3_600_000);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(diff / 86_400_000);
    return `${days}d ago`;
  };

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <Bot className="w-5 h-5 text-white" />
            <div className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-white" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 w-[340px] h-[520px] bg-white rounded-2xl border border-gray-200 shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-indigo-600 text-white">
              <div className="flex items-center gap-2">
                {view === "chat" && (
                  <button onClick={goBackToHistory} className="p-1 rounded-lg hover:bg-white/20 cursor-pointer">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <Bot className="w-5 h-5" />
                <div>
                  <h3 className="text-xs font-semibold">AI Tutor</h3>
                  <span className="text-[10px] opacity-80">
                    {view === "history" ? "Conversation History" : "Online"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {view === "history" && (
                  <button onClick={startNewChat} className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer" title="New chat">
                    <Plus className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => { setOpen(false); setView("history"); }} className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notice */}
            <div className="px-3 py-2 bg-amber-50 border-b border-amber-100">
              <p className="text-[10px] text-amber-700 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                I help you learn and debug — I won&apos;t write complete code
              </p>
            </div>

            {view === "history" ? (
              /* History List */
              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center px-6">
                    <MessageSquare className="w-10 h-10 text-gray-200 mb-3" />
                    <p className="text-sm font-medium text-gray-400 mb-1">No conversations yet</p>
                    <p className="text-xs text-gray-400 mb-4">Start a new chat to get help with your studies</p>
                    <button
                      onClick={startNewChat}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Chat
                    </button>
                  </div>
                ) : (
                  <div className="p-2 space-y-1">
                    {conversations.map((conv) => (
                      <motion.div
                        key={conv.id}
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        onClick={() => openConversation(conv.id)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 cursor-pointer group transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                          <MessageSquare className="w-4 h-4 text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-900 truncate">{conv.title}</p>
                          <p className="text-[10px] text-gray-400">{formatTime(conv.updated_at)}</p>
                        </div>
                        <button
                          onClick={(e) => deleteConversation(conv.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Chat View */
              <>
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {loadingHistory ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-5 h-5 text-gray-300 animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="max-w-[85%] px-3 py-2 rounded-xl rounded-bl-sm bg-gray-100 text-gray-700 text-[12px] leading-relaxed">
                        Hi! I&apos;m your AI tutor. Ask me anything about digital logic, Verilog, or FPGA design. I&apos;ll guide you through concepts without writing code for you.
                      </div>
                    </motion.div>
                  ) : (
                    messages.map((msg, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] px-3 py-2 rounded-xl text-[12px] leading-relaxed whitespace-pre-wrap ${
                            msg.role === "user"
                              ? "bg-indigo-600 text-white rounded-br-sm"
                              : "bg-gray-100 text-gray-700 rounded-bl-sm"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </motion.div>
                    ))
                  )}
                  {sending && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start"
                    >
                      <div className="px-3 py-2 rounded-xl rounded-bl-sm bg-gray-100 text-gray-400 text-[12px] flex items-center gap-2">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Thinking...
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="px-3 py-2 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                      placeholder="Ask me anything..."
                      disabled={sending}
                      className="flex-1 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 disabled:opacity-50"
                    />
                    <button
                      onClick={handleSend}
                      disabled={sending || !input.trim()}
                      className="p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
