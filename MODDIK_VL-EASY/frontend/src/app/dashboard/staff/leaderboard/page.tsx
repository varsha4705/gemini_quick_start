"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Crown, Zap, Flame, Medal } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getUser } from "@/lib/auth";

interface Student {
  id: string; name: string; email: string; xp: number; dayStreak: number;
  coursesDone: number; globalRank: number; lastActive: string; status: string;
}
interface StaffDashboardData {
  college: { name: string };
  students: Student[];
}

const rankColors = ["text-amber-500", "text-gray-400", "text-orange-400"];
const rankBg     = ["bg-amber-50 border-amber-200", "bg-gray-50 border-gray-200", "bg-orange-50 border-orange-200"];

export default function StaffLeaderboardPage() {
  const [data, setData] = useState<StaffDashboardData | null>(null);

  useEffect(() => {
    const staffId = getUser()?.id;
    if (!staffId) return;
    apiFetch<StaffDashboardData>(`/api/admin/staff/${staffId}/college`)
      .then(setData)
      .catch(console.error);
  }, []);

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>
  );

  const ranked = [...data.students].sort((a, b) => b.xp - a.xp);

  const podium = ranked.slice(0, 3);
  const rest   = ranked.slice(3);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">{data.college.name} · XP ranking</p>
      </div>

      {/* Podium */}
      {podium.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {/* 2nd place */}
          {podium[1] && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className={`rounded-2xl border p-4 text-center ${rankBg[1]} mt-6`}>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-sm font-bold text-white mx-auto mb-2">
                {podium[1].name.charAt(0)}
              </div>
              <Medal className="w-5 h-5 text-gray-400 mx-auto mb-1" />
              <p className="text-sm font-semibold text-gray-900 truncate">{podium[1].name}</p>
              <p className="text-xs text-amber-600 font-bold mt-1">{podium[1].xp.toLocaleString()} XP</p>
            </motion.div>
          )}
          {/* 1st place */}
          {podium[0] && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className={`rounded-2xl border p-4 text-center ${rankBg[0]}`}>
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-base font-bold text-white mx-auto mb-2">
                {podium[0].name.charAt(0)}
              </div>
              <Crown className="w-6 h-6 text-amber-500 mx-auto mb-1" />
              <p className="text-sm font-bold text-gray-900 truncate">{podium[0].name}</p>
              <p className="text-xs text-amber-600 font-bold mt-1">{podium[0].xp.toLocaleString()} XP</p>
            </motion.div>
          )}
          {/* 3rd place */}
          {podium[2] && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className={`rounded-2xl border p-4 text-center ${rankBg[2]} mt-6`}>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-sm font-bold text-white mx-auto mb-2">
                {podium[2].name.charAt(0)}
              </div>
              <Medal className="w-5 h-5 text-orange-400 mx-auto mb-1" />
              <p className="text-sm font-semibold text-gray-900 truncate">{podium[2].name}</p>
              <p className="text-xs text-amber-600 font-bold mt-1">{podium[2].xp.toLocaleString()} XP</p>
            </motion.div>
          )}
        </div>
      )}

      {/* Rest of leaderboard */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-50">
          {rest.map((s, i) => (
            <motion.div key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
              <Link href={`/dashboard/admin/students/${s.id}`}>
                <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors cursor-pointer">
                  <span className="text-sm font-bold text-gray-300 w-6">#{i + 4}</span>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
                    {s.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                    <p className="text-[11px] text-gray-400">{s.coursesDone} courses · {s.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.dayStreak > 0 && (
                      <span className="flex items-center gap-1 text-orange-500 text-xs">
                        <Flame className="w-3 h-3" />{s.dayStreak}d
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-amber-500">
                      <Zap className="w-3 h-3" />
                      <span className="text-xs font-bold">{s.xp.toLocaleString()}</span>
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
          {rest.length === 0 && ranked.length === 0 && (
            <p className="text-center py-12 text-gray-400 text-sm">No students yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
