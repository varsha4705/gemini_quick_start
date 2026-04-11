"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { getUser } from "@/lib/auth";

interface Student {
  xp: number; dayStreak: number; coursesDone: number; status: string; lastActive: string;
}
interface StaffDashboardData {
  college: { name: string; totalXp: number; avgXp: number; coursesCompleted: number; activeStudents: number; studentCount: number };
  students: Student[];
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-600 mb-1">
        <span>{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }}
          className={`h-full rounded-full ${color}`} />
      </div>
    </div>
  );
}

export default function StaffAnalyticsPage() {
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

  const { college, students } = data;

  // XP distribution buckets
  const xpBuckets = [
    { label: "0–999 XP",       count: students.filter((s) => s.xp < 1000).length },
    { label: "1k–2.4k XP",     count: students.filter((s) => s.xp >= 1000 && s.xp < 2500).length },
    { label: "2.5k–4.9k XP",   count: students.filter((s) => s.xp >= 2500 && s.xp < 5000).length },
    { label: "5k+ XP",         count: students.filter((s) => s.xp >= 5000).length },
  ];
  const maxBucket = Math.max(...xpBuckets.map((b) => b.count), 1);

  // Course completions distribution
  const courseBuckets = [
    { label: "0 courses",  count: students.filter((s) => s.coursesDone === 0).length },
    { label: "1 course",   count: students.filter((s) => s.coursesDone === 1).length },
    { label: "2–3 courses",count: students.filter((s) => s.coursesDone >= 2 && s.coursesDone <= 3).length },
    { label: "4+ courses", count: students.filter((s) => s.coursesDone >= 4).length },
  ];
  const maxCourse = Math.max(...courseBuckets.map((b) => b.count), 1);

  // Streak distribution
  const streakBuckets = [
    { label: "No streak",  count: students.filter((s) => s.dayStreak === 0).length },
    { label: "1–7 days",   count: students.filter((s) => s.dayStreak >= 1 && s.dayStreak <= 7).length },
    { label: "8–20 days",  count: students.filter((s) => s.dayStreak >= 8 && s.dayStreak <= 20).length },
    { label: "21+ days",   count: students.filter((s) => s.dayStreak >= 21).length },
  ];
  const maxStreak = Math.max(...streakBuckets.map((b) => b.count), 1);

  const activeRate    = college.studentCount ? Math.round((college.activeStudents / college.studentCount) * 100) : 0;
  const avgCourses    = students.length ? (students.reduce((s, x) => s + x.coursesDone, 0) / students.length).toFixed(1) : "0";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">{college.name} — engagement & progress overview</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Rate",     value: `${activeRate}%`,                    color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Total XP",        value: college.totalXp.toLocaleString(),    color: "text-amber-600",   bg: "bg-amber-50"   },
          { label: "Avg XP",          value: college.avgXp.toLocaleString(),      color: "text-indigo-600",  bg: "bg-indigo-50"  },
          { label: "Avg Courses",     value: avgCourses,                          color: "text-teal-600",    bg: "bg-teal-50"    },
        ].map((kpi, i) => (
          <motion.div key={kpi.label}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`${kpi.bg} rounded-xl p-4 text-center`}>
            <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="text-xs text-gray-500 mt-1">{kpi.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* XP Distribution */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">XP Distribution</h2>
          <div className="space-y-3">
            {xpBuckets.map((b) => (
              <Bar key={b.label} label={b.label} value={b.count} max={maxBucket} color="bg-amber-400" />
            ))}
          </div>
        </motion.div>

        {/* Course Completions */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Course Completions</h2>
          <div className="space-y-3">
            {courseBuckets.map((b) => (
              <Bar key={b.label} label={b.label} value={b.count} max={maxCourse} color="bg-blue-400" />
            ))}
          </div>
        </motion.div>

        {/* Streak Distribution */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Day Streaks</h2>
          <div className="space-y-3">
            {streakBuckets.map((b) => (
              <Bar key={b.label} label={b.label} value={b.count} max={maxStreak} color="bg-orange-400" />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Engagement summary */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Engagement Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Seen Today",      value: students.filter((s) => s.lastActive === "Today").length },
            { label: "Seen Yesterday",  value: students.filter((s) => s.lastActive === "Yesterday").length },
            { label: "Seen This Week",  value: students.filter((s) => ["Today", "Yesterday", "2 days ago", "3 days ago", "4 days ago", "5 days ago", "6 days ago"].includes(s.lastActive)).length },
            { label: "Inactive (2w+)",  value: students.filter((s) => s.lastActive.includes("week") || s.lastActive === "Never").length },
          ].map((item) => (
            <div key={item.label} className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-gray-900">{item.value}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
