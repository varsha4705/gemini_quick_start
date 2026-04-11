"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import EmojiPicker from "emoji-picker-react";
import PageTransition from "@/components/ui/PageTransition";
import {
  MessageCircle, Send, Smile, Users, Loader2, SmilePlus,
  Hash, Search, Phone, Video, Pin, MoreVertical, AtSign,
  ChevronDown, Circle, Clock,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useRouter } from "next/navigation";
import { getUser, getToken } from "@/lib/auth";

const statusColors: Record<string, string> = {
  online: "bg-emerald-500",
  idle: "bg-amber-500",
  offline: "bg-gray-300",
};

const statusRingColors: Record<string, string> = {
  online: "ring-emerald-500/20",
  idle: "ring-amber-500/20",
  offline: "ring-gray-300/20",
};

interface Reaction {
  emoji: string;
  userId: string;
  userName: string;
}

interface ChatMessage {
  id: string;
  user_id: string;
  user_name: string;
  avatar: string;
  text: string;
  time: string;
  timestamp: string;
  reactions?: Reaction[];
}

interface OnlineUser {
  id: string;
  name: string;
  avatar: string;
  status: "online" | "idle" | "offline";
  lastActive: string;
}

function formatMessageTime(time: string) {
  return time;
}

function isNewDay(current: string, previous: string | null) {
  if (!previous) return true;
  const c = new Date(current).toDateString();
  const p = new Date(previous).toDateString();
  return c !== p;
}

function formatDate(timestamp: string) {
  const d = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  const [activeReactMsgId, setActiveReactMsgId] = useState<string | null>(null);
  const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥", "💯", "🎉"];

  const [myUserId, setMyUserId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initial load + SSE for real-time updates
  useEffect(() => {
    const me = getUser();
    if (me?.id) setMyUserId(me.id);

    // Fetch initial data
    Promise.all([
      apiFetch<ChatMessage[]>("/api/groupChat/messages"),
      apiFetch<OnlineUser[]>("/api/groupChat/online"),
    ]).then(([msgs, users]) => {
      setMessages(msgs);
      setOnlineUsers(users);
    }).catch(console.error).finally(() => setLoading(false));

    // Connect to SSE stream for live updates
    const token = getToken();
    const es = new EventSource(`${API_BASE}/api/groupChat/stream?token=${encodeURIComponent(token ?? "")}`);

    es.addEventListener("message", (e) => {
      try {
        const msg: ChatMessage = JSON.parse(e.data);
        setMessages((prev) => {
          // Avoid duplicates (in case sender already appended it)
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      } catch { /* ignore */ }
    });

    es.addEventListener("reaction", (e) => {
      try {
        const { messageId, reactions } = JSON.parse(e.data);
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
        );
      } catch { /* ignore */ }
    });

    // Refresh online users every 30s (lightweight, no need for SSE)
    const onlineInterval = setInterval(async () => {
      try {
        const users = await apiFetch<OnlineUser[]>("/api/groupChat/online");
        setOnlineUsers(users);
      } catch { /* ignore */ }
    }, 30_000);

    return () => {
      es.close();
      clearInterval(onlineInterval);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const currentInput = input;
    setInput("");
    setSending(true);
    try {
      const newMsg = await apiFetch<ChatMessage>("/api/groupChat/messages", {
        method: "POST",
        body: JSON.stringify({ text: currentInput }),
      });
      setMessages((prev) => [...prev, newMsg]);
      const users = await apiFetch<OnlineUser[]>("/api/groupChat/online");
      setOnlineUsers(users);
    } catch (err) {
      console.error("Failed to send message", err);
      setInput(currentInput);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleReact = async (msgId: string, emoji: string) => {
    setActiveReactMsgId(null);
    if (!myUserId) return;

    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const newReacts = [...(m.reactions || [])];
        const existingIdx = newReacts.findIndex((r) => r.emoji === emoji && r.userId === myUserId);
        if (existingIdx >= 0) newReacts.splice(existingIdx, 1);
        else newReacts.push({ emoji, userId: myUserId, userName: "You" });
        return { ...m, reactions: newReacts };
      })
    );

    try {
      await apiFetch(`/api/groupChat/messages/${msgId}/react`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });
    } catch (err) {
      console.error("Failed to react to message", err);
    }
  };

  const onlineCount = onlineUsers.filter((u) => u.status === "online").length;
  const sortedUsers = [...onlineUsers].sort((a, b) => {
    const order: Record<string, number> = { online: 0, idle: 1, offline: 2 };
    return (order[a.status] ?? 2) - (order[b.status] ?? 2);
  });

  // Group consecutive messages by same user
  const shouldGroupWithPrevious = (msg: ChatMessage, prevMsg: ChatMessage | null) => {
    if (!prevMsg) return false;
    return prevMsg.user_id === msg.user_id && !isNewDay(msg.timestamp, prevMsg.timestamp);
  };

  return (
    <PageTransition>
      <div className="flex gap-0" style={{ height: "calc(100vh - 140px)" }}>
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white rounded-2xl lg:rounded-r-none border border-gray-200/80 shadow-sm overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                <Hash className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  general
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                </h2>
                <p className="text-[11px] text-gray-500">
                  {onlineCount} online · {messages.length} messages
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSearch(!showSearch)}
                className={`p-2 rounded-lg transition-colors ${
                  showSearch ? "bg-indigo-50 text-indigo-600" : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
              <button className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
                <Pin className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <AnimatePresence>
            {showSearch && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-b border-gray-100 overflow-hidden"
              >
                <div className="p-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search messages..."
                      className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                      autoFocus
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-0.5 bg-gradient-to-b from-gray-50/50 to-white">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-3">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                </div>
                <p className="text-sm">Loading messages...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 flex items-center justify-center mb-4">
                  <MessageCircle className="w-7 h-7 text-indigo-300" />
                </div>
                <h3 className="text-base font-semibold text-gray-700 mb-1">Welcome to #general</h3>
                <p className="text-sm text-gray-400">This is the start of the conversation. Say hello!</p>
              </div>
            ) : (
              messages
                .filter((m) => !searchQuery || m.text.toLowerCase().includes(searchQuery.toLowerCase()) || m.user_name.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((msg, i, arr) => {
                  const isMe = myUserId ? msg.user_id === myUserId : false;
                  const prevMsg = i > 0 ? arr[i - 1] : null;
                  const showDayDivider = isNewDay(msg.timestamp, prevMsg?.timestamp ?? null);
                  const grouped = shouldGroupWithPrevious(msg, prevMsg);

                  return (
                    <div key={msg.id}>
                      {/* Day Divider */}
                      {showDayDivider && (
                        <div className="flex items-center gap-3 py-4">
                          <div className="flex-1 h-px bg-gray-200" />
                          <span className="text-[11px] font-semibold text-gray-500 bg-white px-3 py-1 rounded-full border border-gray-200 shadow-sm">
                            {formatDate(msg.timestamp)}
                          </span>
                          <div className="flex-1 h-px bg-gray-200" />
                        </div>
                      )}

                      {/* Message */}
                      <div
                        className={`group/msg flex gap-3 px-2 py-1 rounded-lg hover:bg-gray-50/80 transition-colors ${
                          grouped ? "mt-0" : "mt-3"
                        }`}
                      >
                        {/* Avatar */}
                        <div className="w-9 flex-shrink-0">
                          {!grouped ? (
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold cursor-pointer transition-all hover:ring-2 hover:ring-indigo-200 ${
                                isMe
                                  ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white"
                                  : "bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600 border border-gray-200/50"
                              }`}
                              onClick={() => !isMe && router.push(`/u/${msg.user_id}`)}
                            >
                              {msg.avatar}
                            </div>
                          ) : (
                            <span className="text-[9px] text-gray-400 opacity-0 group-hover/msg:opacity-100 transition-opacity pt-1 block text-center">
                              {msg.time}
                            </span>
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          {!grouped && (
                            <div className="flex items-baseline gap-2 mb-0.5">
                              <span
                                className={`text-[13px] font-bold ${
                                  isMe
                                    ? "text-indigo-600"
                                    : "text-gray-900 hover:text-indigo-600 cursor-pointer transition-colors"
                                }`}
                                onClick={() => !isMe && router.push(`/u/${msg.user_id}`)}
                              >
                                {isMe ? "You" : msg.user_name}
                              </span>
                              <span className="text-[11px] text-gray-400">{msg.time}</span>
                            </div>
                          )}

                          <div className="relative">
                            <p className="text-[14px] text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>

                            {/* React Button */}
                            <div className={`absolute -top-3 right-0 opacity-0 group-hover/msg:opacity-100 transition-all flex items-center gap-0.5 bg-white border border-gray-200 rounded-lg shadow-sm px-1 py-0.5`}>
                              {["👍", "❤️", "😂"].map((e) => (
                                <button
                                  key={e}
                                  onClick={() => handleReact(msg.id, e)}
                                  className="hover:scale-125 transition-transform px-1 text-sm leading-none"
                                >
                                  {e}
                                </button>
                              ))}
                              <button
                                onClick={() => setActiveReactMsgId(activeReactMsgId === msg.id ? null : msg.id)}
                                className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                              >
                                <SmilePlus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Full Emoji Picker */}
                            <AnimatePresence>
                              {activeReactMsgId === msg.id && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.9, y: 5 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.9, y: 5 }}
                                  className="absolute top-full right-0 mt-1 z-20 bg-white border border-gray-200 shadow-xl rounded-2xl p-2 flex gap-1 items-center flex-wrap max-w-[240px]"
                                >
                                  {QUICK_EMOJIS.map((e) => (
                                    <button
                                      key={e}
                                      onClick={() => handleReact(msg.id, e)}
                                      className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 rounded-lg transition-colors text-lg"
                                    >
                                      {e}
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Reactions */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {Object.entries(
                                msg.reactions.reduce((acc, r) => {
                                  acc[r.emoji] = acc[r.emoji] || [];
                                  acc[r.emoji].push(r);
                                  return acc;
                                }, {} as Record<string, Reaction[]>)
                              ).map(([emoji, reacts]) => {
                                const iReacted = reacts.some((r) => r.userId === myUserId);
                                return (
                                  <button
                                    key={emoji}
                                    onClick={() => handleReact(msg.id, emoji)}
                                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-all hover:scale-105 ${
                                      iReacted
                                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100"
                                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                                    }`}
                                  >
                                    <span className="text-sm leading-none">{emoji}</span>
                                    <span>{reacts.length}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="px-5 py-3 border-t border-gray-100 bg-white">
            <AnimatePresence>
              {showEmoji && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-full left-4 mb-2 z-50 shadow-2xl rounded-2xl overflow-hidden border border-gray-200"
                >
                  <EmojiPicker
                    onEmojiClick={(e) => setInput((prev) => prev + e.emoji)}
                    width={320}
                    height={360}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all">
              <button
                type="button"
                onClick={() => setShowEmoji(!showEmoji)}
                className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${
                  showEmoji ? "text-indigo-500" : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <Smile className="w-5 h-5" />
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Message #general"
                disabled={sending}
                className="flex-1 py-2.5 bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none disabled:opacity-50"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSend}
                disabled={sending || !input.trim()}
                className={`p-2 rounded-lg transition-all flex-shrink-0 ${
                  input.trim()
                    ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                    : "text-gray-400 hover:text-gray-500"
                }`}
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Members Sidebar */}
        <div className="w-64 bg-white rounded-r-2xl border border-l-0 border-gray-200/80 shadow-sm hidden lg:flex flex-col overflow-hidden">
          {/* Sidebar Header */}
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
              Members
              <span className="text-[10px] font-normal text-gray-400 normal-case tracking-normal">
                {onlineUsers.length}
              </span>
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
            {/* Online Section */}
            {sortedUsers.filter((u) => u.status === "online").length > 0 && (
              <div className="mb-3">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-2 mb-1.5">
                  Online — {sortedUsers.filter((u) => u.status === "online").length}
                </p>
                {sortedUsers
                  .filter((u) => u.status === "online")
                  .map((user) => (
                    <UserItem key={user.id} user={user} isMe={user.id === myUserId} router={router} myUserId={myUserId} />
                  ))}
              </div>
            )}

            {/* Idle Section */}
            {sortedUsers.filter((u) => u.status === "idle").length > 0 && (
              <div className="mb-3">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-2 mb-1.5">
                  Idle — {sortedUsers.filter((u) => u.status === "idle").length}
                </p>
                {sortedUsers
                  .filter((u) => u.status === "idle")
                  .map((user) => (
                    <UserItem key={user.id} user={user} isMe={user.id === myUserId} router={router} myUserId={myUserId} />
                  ))}
              </div>
            )}

            {/* Offline Section */}
            {sortedUsers.filter((u) => u.status === "offline").length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-2 mb-1.5">
                  Offline — {sortedUsers.filter((u) => u.status === "offline").length}
                </p>
                {sortedUsers
                  .filter((u) => u.status === "offline")
                  .map((user) => (
                    <UserItem key={user.id} user={user} isMe={user.id === myUserId} router={router} myUserId={myUserId} />
                  ))}
              </div>
            )}

            {onlineUsers.length === 0 && (
              <div className="text-center py-8">
                <Users className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-xs text-gray-400">No users yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

function UserItem({
  user,
  isMe,
  router,
  myUserId,
}: {
  user: OnlineUser;
  isMe: boolean;
  router: ReturnType<typeof useRouter>;
  myUserId: string | null;
}) {
  return (
    <div
      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-indigo-50/50 transition-colors cursor-pointer group"
      onClick={() => {
        if (isMe) router.push("/dashboard/college/profile");
        else router.push(`/u/${user.id}`);
      }}
    >
      <div className="relative flex-shrink-0">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
            user.status === "offline"
              ? "bg-gray-100 text-gray-400"
              : "bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600 group-hover:ring-2 group-hover:ring-indigo-200"
          }`}
        >
          {user.avatar}
        </div>
        <div
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${statusColors[user.status]}`}
        />
      </div>
      <div className="overflow-hidden flex-1 min-w-0">
        <p
          className={`text-[12px] truncate font-medium transition-colors ${
            user.status === "offline"
              ? "text-gray-400"
              : "text-gray-700 group-hover:text-indigo-600"
          }`}
        >
          {user.name}
          {isMe && <span className="text-gray-400 ml-1 font-normal">(you)</span>}
        </p>
      </div>
    </div>
  );
}
