"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe, Heart, Loader2, Share2, MessageSquare, Send, UserPlus, UserCheck,
  GraduationCap, Wrench, Award, Zap, Rocket, Flame, MessageCircle, Sparkles,
  Image as ImageIcon, TrendingUp, Users, Search, Bookmark, MoreHorizontal,
  ThumbsUp, Repeat2, ArrowUp, Trash2,
  type LucideIcon,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";
import { useRouter } from "next/navigation";
import PageTransition from "@/components/ui/PageTransition";

interface FeedItem {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  user_headline: string;
  type: string;
  title: string;
  description: string;
  metadata: Record<string, any>;
  likes: string[];
  likes_count: number;
  comments_count?: number;
  created_at: string;
  is_following?: boolean;
}

interface FeedComment {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  text: string;
  created_at: string;
}

const FEED_ICON_MAP: Record<string, LucideIcon> = {
  "graduation-cap": GraduationCap,
  "wrench": Wrench,
  "award": Award,
  "zap": Zap,
  "rocket": Rocket,
  "flame": Flame,
  "message-circle": MessageCircle,
  "sparkles": Sparkles,
};

const FEED_CARD_CONFIG: Record<string, {
  icon: string;
  label: string;
  gradient: string;
  iconBg: string;
}> = {
  course_complete: { icon: "graduation-cap", label: "Course Completed", gradient: "from-emerald-500 to-teal-600", iconBg: "bg-emerald-500/10 text-emerald-600" },
  project_complete: { icon: "wrench", label: "Project Built", gradient: "from-violet-500 to-purple-600", iconBg: "bg-violet-500/10 text-violet-600" },
  badge_earned: { icon: "award", label: "Badge Earned", gradient: "from-amber-500 to-orange-600", iconBg: "bg-amber-500/10 text-amber-600" },
  xp_milestone: { icon: "zap", label: "XP Milestone", gradient: "from-blue-500 to-indigo-600", iconBg: "bg-blue-500/10 text-blue-600" },
  level_up: { icon: "rocket", label: "Level Up", gradient: "from-rose-500 to-pink-600", iconBg: "bg-rose-500/10 text-rose-600" },
  streak_milestone: { icon: "flame", label: "Streak Milestone", gradient: "from-orange-500 to-red-600", iconBg: "bg-orange-500/10 text-orange-600" },
  general: { icon: "message-circle", label: "Update", gradient: "from-gray-500 to-gray-600", iconBg: "bg-gray-500/10 text-gray-600" },
};

const DEFAULT_CARD_CONFIG = {
  icon: "sparkles",
  label: "Achievement",
  gradient: "from-indigo-500 to-violet-600",
  iconBg: "bg-indigo-500/10 text-indigo-600",
};

type FeedTab = "all" | "following" | "achievements";

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function Avatar({ src, name, size = "md", className = "" }: { src?: string | null; name?: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base", xl: "w-14 h-14 text-lg" };
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold flex-shrink-0 overflow-hidden ring-2 ring-white ${className}`}>
      {src ? (
        <img src={src} alt="" className="w-full h-full object-cover" />
      ) : (
        name?.charAt(0)?.toUpperCase() || "U"
      )}
    </div>
  );
}

export default function NetworkPage() {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [myUser, setMyUser] = useState<any>(null);
  const [postText, setPostText] = useState("");
  const [posting, setPosting] = useState(false);
  const [activeTab, setActiveTab] = useState<FeedTab>("all");
  const [composerFocused, setComposerFocused] = useState(false);

  // Comment states
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [commentsData, setCommentsData] = useState<Record<string, FeedComment[]>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [postingComment, setPostingComment] = useState<Record<string, boolean>>({});

  // Scroll to top
  const [showScrollTop, setShowScrollTop] = useState(false);

  const router = useRouter();
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  useEffect(() => {
    const me = getUser();
    if (me?.id) setMyUser(me);
    fetchFeed();

    // Connect to SSE stream for live feed updates
    const token = getToken();
    const es = new EventSource(`${API_BASE}/api/feed/stream?token=${encodeURIComponent(token ?? "")}`);

    es.addEventListener("post", (e) => {
      try {
        const newPost: FeedItem = JSON.parse(e.data);
        setFeed((prev) => {
          if (prev.some((p) => p.id === newPost.id)) return prev;
          return [newPost, ...prev];
        });
      } catch { /* ignore */ }
    });

    es.addEventListener("like", (e) => {
      try {
        const { postId, likes_count, likes } = JSON.parse(e.data);
        setFeed((prev) =>
          prev.map((item) =>
            item.id === postId ? { ...item, likes_count, likes } : item
          )
        );
      } catch { /* ignore */ }
    });

    es.addEventListener("comment", (e) => {
      try {
        const { postId, comment, comments_count } = JSON.parse(e.data);
        setFeed((prev) =>
          prev.map((item) =>
            item.id === postId ? { ...item, comments_count } : item
          )
        );
        // If comments are expanded for this post, append the new comment
        setCommentsData((prev) => {
          if (!prev[postId]) return prev;
          if (prev[postId].some((c: FeedComment) => c.id === comment.id)) return prev;
          return { ...prev, [postId]: [...prev[postId], comment] };
        });
      } catch { /* ignore */ }
    });

    es.addEventListener("comment_deleted", (e) => {
      try {
        const { postId, commentId, comments_count } = JSON.parse(e.data);
        setFeed((prev) =>
          prev.map((item) =>
            item.id === postId ? { ...item, comments_count } : item
          )
        );
        setCommentsData((prev) => {
          if (!prev[postId]) return prev;
          return { ...prev, [postId]: prev[postId].filter((c: FeedComment) => c.id !== commentId) };
        });
      } catch { /* ignore */ }
    });

    return () => es.close();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const fetchFeed = async () => {
    try {
      const data = await apiFetch<FeedItem[]>("/api/feed");
      setFeed(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async () => {
    if (!postText.trim()) return;
    setPosting(true);
    try {
      const newPost = await apiFetch<FeedItem>("/api/feed/share", {
        method: "POST",
        body: JSON.stringify({
          type: "general",
          title: "Shared an update",
          description: postText.trim(),
        }),
      });
      setFeed(prev => [newPost, ...prev]);
      setPostText("");
      setComposerFocused(false);
    } catch (err) {
      console.error("Post failed", err);
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (itemId: string) => {
    try {
      const result = await apiFetch<{ liked: boolean; likes_count: number }>(
        `/api/feed/${itemId}/like`,
        { method: "POST" }
      );
      setFeed(prev =>
        prev.map(item =>
          item.id === itemId
            ? {
                ...item,
                likes_count: result.likes_count,
                likes: result.liked
                  ? [...(item.likes || []), myUser!.id]
                  : (item.likes || []).filter((id: string) => id !== myUser?.id),
              }
            : item
        )
      );
    } catch (err) {
      console.error("Like failed", err);
    }
  };

  const handleFollowToggle = async (targetUserId: string, currentStatus: boolean) => {
    try {
      if (currentStatus) {
        await apiFetch(`/api/follow/${targetUserId}`, { method: "DELETE" });
      } else {
        await apiFetch(`/api/follow/${targetUserId}`, { method: "POST" });
      }
      setFeed(prev => prev.map(item =>
        item.user_id === targetUserId
          ? { ...item, is_following: !currentStatus }
          : item
      ));
    } catch (err) {
      console.error("Follow toggle failed", err);
    }
  };

  const toggleComments = async (postId: string) => {
    setShowComments(prev => ({ ...prev, [postId]: !prev[postId] }));
    if (!showComments[postId] && !commentsData[postId]) {
      try {
        const data = await apiFetch<FeedComment[]>(`/api/feed/${postId}/comments`);
        setCommentsData(prev => ({ ...prev, [postId]: data }));
      } catch (err) {
        console.error("Failed to fetch comments", err);
      }
    }
  };

  const submitComment = async (postId: string) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;
    setPostingComment(prev => ({ ...prev, [postId]: true }));
    try {
      const newComment = await apiFetch<FeedComment>(`/api/feed/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setCommentsData(prev => ({
        ...prev,
        [postId]: [...(prev[postId] || []), newComment]
      }));
      setFeed(prev => prev.map(item =>
        item.id === postId
          ? { ...item, comments_count: (item.comments_count || 0) + 1 }
          : item
      ));
      setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    } catch (err) {
      console.error("Failed to post comment", err);
    } finally {
      setPostingComment(prev => ({ ...prev, [postId]: false }));
    }
  };

  const deleteComment = async (postId: string, commentId: string) => {
    try {
      await apiFetch(`/api/feed/${postId}/comments/${commentId}`, { method: "DELETE" });
      setCommentsData(prev => ({
        ...prev,
        [postId]: (prev[postId] || []).filter(c => c.id !== commentId),
      }));
      setFeed(prev => prev.map(item =>
        item.id === postId
          ? { ...item, comments_count: Math.max(0, (item.comments_count || 0) - 1) }
          : item
      ));
    } catch (err) {
      console.error("Failed to delete comment", err);
    }
  };

  const handleShare = async (postId: string) => {
    const link = `${window.location.origin}/dashboard/college/network?post=${postId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "VL-EASY Network", url: link });
      } else {
        await navigator.clipboard.writeText(link);
        // Show a brief toast-like notification
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredFeed = feed.filter(item => {
    if (activeTab === "following") return item.is_following || item.user_id === myUser?.id;
    if (activeTab === "achievements") return item.type !== "general";
    return true;
  });

  return (
    <PageTransition>
      <div className="max-w-[1100px] mx-auto pb-20">
        <div className="flex gap-6">
          {/* Left Sidebar — Profile Card */}
          <div className="hidden lg:block w-[260px] flex-shrink-0">
            <div className="sticky top-24 space-y-4">
              {/* Profile Mini Card */}
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                {/* Cover */}
                <div className="h-16 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 relative">
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjEpIi8+PC9zdmc+')] opacity-50" />
                </div>
                <div className="px-4 pb-4 -mt-7">
                  <div
                    className="cursor-pointer"
                    onClick={() => router.push("/dashboard/college/profile")}
                  >
                    <Avatar src={myUser?.avatar} name={myUser?.name} size="xl" className="ring-4 ring-white shadow-md" />
                  </div>
                  <h3
                    className="text-sm font-bold text-gray-900 mt-3 hover:text-indigo-600 cursor-pointer transition-colors"
                    onClick={() => router.push("/dashboard/college/profile")}
                  >
                    {myUser?.name || "Your Name"}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">Student at VL-EASY</p>
                </div>

                {/* Quick Stats */}
                <div className="border-t border-gray-100">
                  <div
                    className="px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => router.push("/dashboard/college/profile")}
                  >
                    <span className="text-xs text-gray-500">Profile views</span>
                    <span className="text-xs font-bold text-indigo-600">View profile</span>
                  </div>
                </div>
              </div>

              {/* Quick Links */}
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-3">
                <button
                  onClick={() => router.push("/dashboard/college/leaderboard")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-indigo-50 transition-colors group"
                >
                  <TrendingUp className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                  <span className="text-sm text-gray-700 group-hover:text-indigo-700 transition-colors font-medium">Leaderboard</span>
                </button>
                <button
                  onClick={() => router.push("/dashboard/college/chat")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-indigo-50 transition-colors group"
                >
                  <MessageCircle className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                  <span className="text-sm text-gray-700 group-hover:text-indigo-700 transition-colors font-medium">Group Chat</span>
                </button>
                <button
                  onClick={() => router.push("/dashboard/college")}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-indigo-50 transition-colors group"
                >
                  <Users className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                  <span className="text-sm text-gray-700 group-hover:text-indigo-700 transition-colors font-medium">Dashboard</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Feed */}
          <div className="flex-1 min-w-0">
            {/* Composer */}
            <motion.div
              layout
              className={`bg-white rounded-2xl border shadow-sm mb-5 transition-all duration-200 ${
                composerFocused
                  ? "border-indigo-200 shadow-md shadow-indigo-500/5"
                  : "border-gray-200/80"
              }`}
            >
              <div className="p-4">
                <div className="flex gap-3">
                  <Avatar src={myUser?.avatar} name={myUser?.name} size="md" />
                  <div className="flex-1">
                    <textarea
                      value={postText}
                      onChange={e => setPostText(e.target.value)}
                      onFocus={() => setComposerFocused(true)}
                      placeholder="Share an update, ask a question, or celebrate an achievement..."
                      className="w-full bg-transparent text-gray-900 placeholder-gray-400 text-[15px] resize-none focus:outline-none"
                      rows={composerFocused ? 3 : 1}
                    />
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {(composerFocused || postText.trim()) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                      <div className="flex items-center gap-1">
                        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-500 text-xs font-medium transition-colors">
                          <Globe className="w-4 h-4" />
                          Anyone
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setComposerFocused(false); setPostText(""); }}
                          className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handlePost}
                          disabled={!postText.trim() || posting}
                          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-1.5 rounded-full text-sm font-semibold transition-all shadow-sm"
                        >
                          {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                          Post
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Feed Tabs */}
            <div className="flex items-center gap-1 mb-5 bg-white rounded-xl border border-gray-200/80 p-1 shadow-sm">
              {([
                { key: "all", label: "All Posts", icon: Globe },
                { key: "following", label: "Following", icon: Users },
                { key: "achievements", label: "Achievements", icon: Award },
              ] as const).map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === tab.key
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Feed */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                <p className="text-sm text-gray-400 mt-3">Loading feed...</p>
              </div>
            ) : filteredFeed.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-200/80 shadow-sm">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                  <MessageSquare className="w-7 h-7 text-gray-300" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  {activeTab === "following" ? "No posts from people you follow" : "No posts yet"}
                </h3>
                <p className="text-sm text-gray-500">
                  {activeTab === "following"
                    ? "Follow people to see their updates here."
                    : "Be the first to share something with the community."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {filteredFeed.map((item, i) => {
                    const config = FEED_CARD_CONFIG[item.type] || DEFAULT_CARD_CONFIG;
                    const isLiked = myUser?.id ? item.likes?.includes(myUser.id) : false;
                    const isMe = item.user_id === myUser?.id;

                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.04, 0.3) }}
                        className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-300"
                      >
                        {/* Achievement Banner */}
                        {item.type !== "general" && (
                          <div className={`h-1 bg-gradient-to-r ${config.gradient}`} />
                        )}

                        {/* Header */}
                        <div className="px-5 pt-4 pb-3 flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <div
                              className="cursor-pointer"
                              onClick={() => router.push(`/u/${item.user_id}`)}
                            >
                              <Avatar src={item.user_avatar} name={item.user_name} size="md" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p
                                  className="text-[14px] font-bold text-gray-900 hover:text-indigo-600 cursor-pointer transition-colors"
                                  onClick={() => router.push(`/u/${item.user_id}`)}
                                >
                                  {item.user_name}
                                </p>
                                {!isMe && (
                                  <button
                                    onClick={() => handleFollowToggle(item.user_id, !!item.is_following)}
                                    className={`text-xs font-semibold transition-all ${
                                      item.is_following
                                        ? "text-gray-400 hover:text-rose-500"
                                        : "text-indigo-600 hover:text-indigo-700"
                                    }`}
                                  >
                                    {item.is_following ? "" : "+ Follow"}
                                  </button>
                                )}
                              </div>
                              {item.user_headline && (
                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{item.user_headline}</p>
                              )}
                              <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                                {timeAgo(item.created_at)}
                                <span className="text-gray-300">·</span>
                                <Globe className="w-3 h-3" />
                              </p>
                            </div>
                          </div>

                          {isMe && (
                            <button className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-colors">
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* Body */}
                        <div className="px-5 pb-4">
                          {/* Achievement Badge */}
                          {item.type !== "general" && (
                            <div className="flex items-center gap-2 mb-3">
                              <div className={`w-8 h-8 rounded-xl ${config.iconBg} flex items-center justify-center`}>
                                {(() => { const IconComp = FEED_ICON_MAP[config.icon]; return IconComp ? <IconComp className="w-4 h-4" /> : null; })()}
                              </div>
                              <div>
                                <span className="text-xs font-bold text-gray-700">{config.label}</span>
                                {item.title && item.title !== "Shared an update" && (
                                  <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {item.description && (
                            <p className={`text-[15px] leading-relaxed whitespace-pre-wrap ${
                              item.type === "general" ? "text-gray-800" : "text-gray-600"
                            }`}>
                              {item.description}
                            </p>
                          )}
                        </div>

                        {/* Engagement Stats */}
                        {(item.likes_count > 0 || (item.comments_count || 0) > 0) && (
                          <div className="px-5 py-2 flex items-center justify-between text-xs text-gray-500">
                            {item.likes_count > 0 && (
                              <div className="flex items-center gap-1.5">
                                <div className="flex -space-x-1">
                                  <div className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-400 to-rose-500 flex items-center justify-center ring-1 ring-white">
                                    <Heart className="w-2.5 h-2.5 text-white fill-white" />
                                  </div>
                                  <div className="w-4 h-4 rounded-full bg-gradient-to-br from-blue-400 to-blue-500 flex items-center justify-center ring-1 ring-white">
                                    <ThumbsUp className="w-2.5 h-2.5 text-white fill-white" />
                                  </div>
                                </div>
                                <span>{item.likes_count}</span>
                              </div>
                            )}
                            {(item.comments_count || 0) > 0 && (
                              <button
                                onClick={() => toggleComments(item.id)}
                                className="hover:text-indigo-600 hover:underline transition-colors"
                              >
                                {item.comments_count} comment{item.comments_count !== 1 ? "s" : ""}
                              </button>
                            )}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="mx-5 py-1 border-t border-gray-100 flex items-center">
                          <button
                            onClick={() => handleLike(item.id)}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-semibold transition-all hover:bg-gray-50 ${
                              isLiked ? "text-rose-500" : "text-gray-500 hover:text-rose-500"
                            }`}
                          >
                            <Heart className={`w-[18px] h-[18px] transition-transform ${isLiked ? "fill-current scale-110" : ""}`} />
                            Like
                          </button>
                          <button
                            onClick={() => toggleComments(item.id)}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-semibold transition-all hover:bg-gray-50 ${
                              showComments[item.id] ? "text-indigo-600" : "text-gray-500 hover:text-indigo-600"
                            }`}
                          >
                            <MessageSquare className="w-[18px] h-[18px]" />
                            Comment
                          </button>
                          <button
                            onClick={() => handleShare(item.id)}
                            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-semibold text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-all"
                          >
                            <Share2 className="w-[18px] h-[18px]" />
                            Share
                          </button>
                        </div>

                        {/* Comments Section */}
                        <AnimatePresence>
                          {showComments[item.id] && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="border-t border-gray-100 overflow-hidden"
                            >
                              <div className="p-5 space-y-4 bg-gray-50/40">
                                {/* Comment Input — Top like LinkedIn */}
                                <div className="flex gap-3">
                                  <Avatar src={myUser?.avatar} name={myUser?.name} size="sm" />
                                  <div className="flex-1 relative">
                                    <input
                                      type="text"
                                      placeholder="Add a comment..."
                                      value={commentInputs[item.id] || ""}
                                      onChange={(e) => setCommentInputs(prev => ({ ...prev, [item.id]: e.target.value }))}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                          e.preventDefault();
                                          submitComment(item.id);
                                        }
                                      }}
                                      className="w-full bg-white border border-gray-200 rounded-full px-4 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                                      disabled={postingComment[item.id]}
                                    />
                                    <button
                                      onClick={() => submitComment(item.id)}
                                      disabled={!commentInputs[item.id]?.trim() || postingComment[item.id]}
                                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-indigo-600 hover:text-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                    >
                                      {postingComment[item.id] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                    </button>
                                  </div>
                                </div>

                                {/* Comments List */}
                                {commentsData[item.id]?.length === 0 ? (
                                  <p className="text-center text-xs text-gray-400 py-3">No comments yet. Start the conversation!</p>
                                ) : (
                                  <div className="space-y-3">
                                    {commentsData[item.id]?.map((comment, idx) => (
                                      <div key={idx} className="flex gap-3">
                                        <div
                                          className="cursor-pointer"
                                          onClick={() => router.push(`/u/${comment.user_id}`)}
                                        >
                                          <Avatar src={comment.user_avatar} name={comment.user_name} size="sm" />
                                        </div>
                                        <div className="flex-1 min-w-0 group/comment">
                                          <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-md border border-gray-100 relative">
                                            <div className="flex items-center gap-2">
                                              <p
                                                className="text-[13px] font-bold text-gray-900 hover:text-indigo-600 cursor-pointer transition-colors"
                                                onClick={() => router.push(`/u/${comment.user_id}`)}
                                              >
                                                {comment.user_name}
                                              </p>
                                              <span className="text-[11px] text-gray-400">{timeAgo(comment.created_at)}</span>
                                              {/* Delete button — visible to post owner or comment author */}
                                              {(myUser?.id === item.user_id || myUser?.id === comment.user_id) && (
                                                <button
                                                  onClick={() => deleteComment(item.id, comment.id)}
                                                  className="ml-auto opacity-0 group-hover/comment:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                                                  title="Delete comment"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              )}
                                            </div>
                                            <p className="text-[14px] text-gray-700 mt-1 whitespace-pre-wrap">{comment.text}</p>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Right Sidebar — Trending / Suggestions */}
          <div className="hidden xl:block w-[280px] flex-shrink-0">
            <div className="sticky top-24 space-y-4">
              {/* Trending Topics */}
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900">Trending in FPGA</h3>
                </div>
                <div className="divide-y divide-gray-50">
                  {[
                    { topic: "Verilog Best Practices", posts: "12 posts" },
                    { topic: "Basys3 Board Tips", posts: "8 posts" },
                    { topic: "Digital Logic Design", posts: "6 posts" },
                    { topic: "FPGA vs ASIC", posts: "4 posts" },
                  ].map((item, i) => (
                    <div key={i} className="px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors">
                      <p className="text-sm font-semibold text-gray-900">{item.topic}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.posts}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Links */}
              <div className="px-4 text-[11px] text-gray-400 flex flex-wrap gap-x-3 gap-y-1">
                <span>About</span>
                <span>Help</span>
                <span>Privacy</span>
                <span>Terms</span>
              </div>
              <p className="px-4 text-[11px] text-gray-400">VL-EASY Platform &copy; 2026</p>
            </div>
          </div>
        </div>

        {/* Scroll to Top */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="fixed bottom-6 right-6 w-10 h-10 bg-white border border-gray-200 rounded-full shadow-lg flex items-center justify-center text-gray-600 hover:text-indigo-600 hover:border-indigo-200 transition-all z-40"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
