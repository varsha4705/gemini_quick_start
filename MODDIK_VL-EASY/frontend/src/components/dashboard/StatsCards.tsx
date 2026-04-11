"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, Flame, Trophy, BookOpen } from "lucide-react";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import { apiFetch } from "@/lib/api";

interface UserStats {
  totalXp: number;
  dayStreak: number;
  globalRank: number;
  coursesDone: number;
}

const statConfig = [
  { key: "totalXp" as const, label: "Total XP", icon: Zap, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-100" },
  { key: "dayStreak" as const, label: "Day Streak", icon: Flame, color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-100" },
  { key: "globalRank" as const, label: "Global Rank", icon: Trophy, color: "text-violet-600", bg: "bg-violet-50", border: "border-violet-100" },
];

export default function StatsCards() {
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    apiFetch<UserStats>("/api/user/stats").then(setStats).catch(console.error);
  }, []);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {statConfig.map((cfg, i) => {
        const Icon = cfg.icon;
        return (
          <motion.div
            key={cfg.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className={`bg-white rounded-xl p-4 border ${cfg.border} shadow-sm hover:shadow-md transition-shadow`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2 rounded-lg ${cfg.bg}`}>
                <Icon className={`w-4 h-4 ${cfg.color}`} />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-0.5">
              {stats ? <AnimatedCounter value={stats[cfg.key]} /> : <span className="text-gray-300">—</span>}
            </div>
            <p className="text-xs text-gray-500">{cfg.label}</p>
          </motion.div>
        );
      })}
    </div>
  );
}
