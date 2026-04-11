"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import {
  Trophy, Medal, Crown, Zap, Target, Flame, BookOpen,
  TrendingUp, ArrowUp, ArrowDown, Minus, ChevronUp,
  Search, Filter,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { useRouter } from "next/navigation";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl: string | null;
  totalXp: number;
  quizzesDone: number;
  avgScore: number;
  dayStreak: number;
  coursesDone: number;
}

type SortKey = "totalXp" | "avgScore" | "dayStreak" | "quizzesDone" | "coursesDone";

function formatXp(xp: number) {
  if (xp >= 1000) return `${(xp / 1000).toFixed(1)}k`;
  return xp.toString();
}

function Avatar({ src, name, size = "md", className = "" }: { src?: string | null; name: string; size?: "sm" | "md" | "lg" | "xl" | "2xl"; className?: string }) {
  const sizes = {
    sm: { container: "w-8 h-8", text: "text-xs", img: 32 },
    md: { container: "w-10 h-10", text: "text-sm", img: 40 },
    lg: { container: "w-14 h-14", text: "text-lg", img: 56 },
    xl: { container: "w-16 h-16", text: "text-xl", img: 64 },
    "2xl": { container: "w-20 h-20", text: "text-2xl", img: 80 },
  };
  const s = sizes[size];
  return (
    <div className={`${s.container} rounded-full overflow-hidden flex-shrink-0 ${className}`}>
      {src ? (
        <Image src={src} alt={name} width={s.img} height={s.img} unoptimized className="w-full h-full object-cover" />
      ) : (
        <div className={`w-full h-full flex items-center justify-center ${s.text} font-bold bg-gradient-to-br from-indigo-500 to-violet-600 text-white`}>
          {name.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("totalXp");
  const currentUser = getUser();
  const router = useRouter();

  useEffect(() => {
    apiFetch<LeaderboardEntry[]>("/api/leaderboard")
      .then(setEntries)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageTransition>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-3">
            <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-sm text-gray-400">Loading rankings...</p>
        </div>
      </PageTransition>
    );
  }

  const myRank = entries.find((e) => e.userId === currentUser?.id);

  const sortedEntries = [...entries].sort((a, b) => {
    if (sortBy === "totalXp") return b.totalXp - a.totalXp;
    if (sortBy === "avgScore") return b.avgScore - a.avgScore;
    if (sortBy === "dayStreak") return b.dayStreak - a.dayStreak;
    if (sortBy === "quizzesDone") return b.quizzesDone - a.quizzesDone;
    if (sortBy === "coursesDone") return b.coursesDone - a.coursesDone;
    return 0;
  }).map((entry, i) => ({ ...entry, rank: i + 1 }));

  const filteredEntries = sortedEntries.filter(
    (e) => !searchQuery || e.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const top3 = sortedEntries.slice(0, 3);

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm shadow-amber-200">
                <Trophy className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs text-gray-500 uppercase tracking-widest font-bold">Rankings</span>
            </div>
            <GlitchText text="College Leaderboard" as="h1" className="text-2xl font-bold text-gray-900" />
            <p className="text-sm text-gray-500 mt-1">Top performers in your college</p>
          </div>

          {/* My Rank Card */}
          {myRank && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-5 px-6 py-4 bg-gradient-to-r from-indigo-500 to-violet-600 rounded-2xl text-white shadow-lg shadow-indigo-200"
            >
              <div className="text-center">
                <p className="text-3xl font-black">#{myRank.rank}</p>
                <p className="text-[10px] text-indigo-200 uppercase tracking-wider font-bold">Your Rank</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <div className="flex items-center gap-1">
                  <Zap className="w-4 h-4 text-amber-300" />
                  <p className="text-2xl font-bold">{myRank.totalXp.toLocaleString()}</p>
                </div>
                <p className="text-[10px] text-indigo-200 uppercase tracking-wider font-bold">Total XP</p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <div className="flex items-center gap-1">
                  <Flame className="w-4 h-4 text-orange-300" />
                  <p className="text-2xl font-bold">{myRank.dayStreak}</p>
                </div>
                <p className="text-[10px] text-indigo-200 uppercase tracking-wider font-bold">Day Streak</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Top 3 Podium */}
        {top3.length >= 3 && (
          <div className="grid grid-cols-3 gap-4 items-end">
            {/* 2nd Place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="relative"
            >
              <div
                className="bg-white rounded-2xl border border-gray-200/80 p-5 text-center shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/u/${top3[1].userId}`)}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-sm ring-2 ring-white">
                  <span className="text-white text-xs font-bold">2</span>
                </div>
                <Avatar src={top3[1].avatarUrl} name={top3[1].name} size="lg" className="mx-auto ring-3 ring-gray-200" />
                <h3 className="text-sm font-bold text-gray-900 mt-3 truncate">{top3[1].name}</h3>
                <p className="text-xs font-semibold text-gray-500 mt-1 flex items-center justify-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" />
                  {top3[1].totalXp.toLocaleString()} XP
                </p>
                <div className="flex items-center justify-center gap-3 mt-3 text-[10px] text-gray-400">
                  <span className="flex items-center gap-0.5"><Target className="w-3 h-3" />{top3[1].avgScore}%</span>
                  <span className="flex items-center gap-0.5"><Flame className="w-3 h-3" />{top3[1].dayStreak}d</span>
                </div>
              </div>
              <div className="h-16 bg-gradient-to-t from-gray-100 to-gray-50 rounded-b-2xl mt-[-1px] border border-t-0 border-gray-200/80 flex items-center justify-center">
                <Medal className="w-5 h-5 text-gray-400" />
              </div>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0 }}
              className="relative -mt-6"
            >
              <div
                className="bg-gradient-to-b from-amber-50 to-white rounded-2xl border-2 border-amber-200 p-6 text-center shadow-md hover:shadow-lg transition-shadow cursor-pointer relative overflow-hidden"
                onClick={() => router.push(`/u/${top3[0].userId}`)}
              >
                {/* Glow effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-amber-100/30 to-transparent" />
                <div className="relative">
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-200 ring-2 ring-white">
                      <Crown className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="mt-4">
                    <Avatar src={top3[0].avatarUrl} name={top3[0].name} size="xl" className="mx-auto ring-4 ring-amber-200 shadow-lg shadow-amber-100" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mt-3 truncate">{top3[0].name}</h3>
                  <p className="text-sm font-bold text-amber-600 mt-1 flex items-center justify-center gap-1">
                    <Zap className="w-4 h-4 text-amber-500" />
                    {top3[0].totalXp.toLocaleString()} XP
                  </p>
                  <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-gray-500">
                    <span className="flex items-center gap-0.5"><Target className="w-3.5 h-3.5 text-emerald-500" />{top3[0].avgScore}%</span>
                    <span className="flex items-center gap-0.5"><Flame className="w-3.5 h-3.5 text-orange-500" />{top3[0].dayStreak}d</span>
                    <span className="flex items-center gap-0.5"><BookOpen className="w-3.5 h-3.5 text-blue-500" />{top3[0].coursesDone}</span>
                  </div>
                </div>
              </div>
              <div className="h-24 bg-gradient-to-t from-amber-100 to-amber-50 rounded-b-2xl mt-[-1px] border-2 border-t-0 border-amber-200 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-amber-400" />
              </div>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div
                className="bg-white rounded-2xl border border-gray-200/80 p-5 text-center shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/u/${top3[2].userId}`)}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shadow-sm ring-2 ring-white">
                  <span className="text-white text-xs font-bold">3</span>
                </div>
                <Avatar src={top3[2].avatarUrl} name={top3[2].name} size="lg" className="mx-auto ring-3 ring-orange-100" />
                <h3 className="text-sm font-bold text-gray-900 mt-3 truncate">{top3[2].name}</h3>
                <p className="text-xs font-semibold text-gray-500 mt-1 flex items-center justify-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500" />
                  {top3[2].totalXp.toLocaleString()} XP
                </p>
                <div className="flex items-center justify-center gap-3 mt-3 text-[10px] text-gray-400">
                  <span className="flex items-center gap-0.5"><Target className="w-3 h-3" />{top3[2].avgScore}%</span>
                  <span className="flex items-center gap-0.5"><Flame className="w-3 h-3" />{top3[2].dayStreak}d</span>
                </div>
              </div>
              <div className="h-10 bg-gradient-to-t from-orange-50 to-white rounded-b-2xl mt-[-1px] border border-t-0 border-gray-200/80 flex items-center justify-center">
                <Medal className="w-5 h-5 text-orange-400" />
              </div>
            </motion.div>
          </div>
        )}

        {/* Search + Sort Controls */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all shadow-sm"
            />
          </div>
          <div className="flex items-center bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
            {([
              { key: "totalXp", label: "XP", icon: Zap },
              { key: "avgScore", label: "Score", icon: Target },
              { key: "dayStreak", label: "Streak", icon: Flame },
            ] as const).map((opt) => (
              <button
                key={opt.key}
                onClick={() => setSortBy(opt.key)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  sortBy === opt.key
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                <opt.icon className="w-3 h-3" />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Full Rankings Table */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[60px_1fr_repeat(4,80px)_100px] gap-2 px-5 py-3 border-b border-gray-100 bg-gray-50/80 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            <div>Rank</div>
            <div>Student</div>
            <div className="text-center hidden md:block">Score</div>
            <div className="text-center hidden md:block">Quizzes</div>
            <div className="text-center hidden md:block">Streak</div>
            <div className="text-center hidden md:block">Courses</div>
            <div className="text-right">XP</div>
          </div>

          {/* Entries */}
          <div className="divide-y divide-gray-50">
            {filteredEntries.map((entry, i) => {
              const isMe = entry.userId === currentUser?.id;
              const isTop3 = entry.rank <= 3;

              return (
                <motion.div
                  key={entry.userId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  onClick={() => router.push(`/u/${entry.userId}`)}
                  className={`grid grid-cols-[60px_1fr_repeat(4,80px)_100px] gap-2 items-center px-5 py-3.5 transition-all cursor-pointer ${
                    isMe
                      ? "bg-indigo-50/50 hover:bg-indigo-50/80 border-l-2 border-l-indigo-500"
                      : "hover:bg-gray-50/80 border-l-2 border-l-transparent"
                  }`}
                >
                  {/* Rank */}
                  <div>
                    {isTop3 ? (
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${
                          entry.rank === 1
                            ? "bg-gradient-to-br from-amber-400 to-yellow-500 text-white shadow-sm shadow-amber-200"
                            : entry.rank === 2
                            ? "bg-gradient-to-br from-gray-300 to-gray-400 text-white shadow-sm"
                            : "bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-sm"
                        }`}
                      >
                        {entry.rank}
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-500">
                        {entry.rank}
                      </div>
                    )}
                  </div>

                  {/* Student */}
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={entry.avatarUrl} name={entry.name} size="sm" className={isTop3 ? "ring-2 ring-amber-100" : ""} />
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold truncate ${isMe ? "text-indigo-600" : "text-gray-900"}`}>
                        {entry.name}
                        {isMe && (
                          <span className="ml-1.5 text-[10px] font-normal bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full">
                            You
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-center hidden md:block">
                    <span className="text-sm font-semibold text-gray-700">{entry.avgScore}%</span>
                  </div>
                  <div className="text-center hidden md:block">
                    <span className="text-sm font-medium text-gray-600">{entry.quizzesDone}</span>
                  </div>
                  <div className="text-center hidden md:block">
                    <div className="flex items-center justify-center gap-1">
                      <Flame className="w-3 h-3 text-orange-400" />
                      <span className="text-sm font-medium text-gray-600">{entry.dayStreak}d</span>
                    </div>
                  </div>
                  <div className="text-center hidden md:block">
                    <span className="text-sm font-medium text-gray-600">{entry.coursesDone}</span>
                  </div>

                  {/* XP */}
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 bg-amber-50 px-3 py-1 rounded-full">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-sm font-bold text-amber-700">{entry.totalXp.toLocaleString()}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {filteredEntries.length === 0 && (
            <div className="py-16 text-center">
              {searchQuery ? (
                <>
                  <Search className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">No students match &ldquo;{searchQuery}&rdquo;</p>
                </>
              ) : (
                <>
                  <Trophy className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">No students in your college yet</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
