"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Building2, Users, UserCheck, Zap, TrendingUp,
  BookOpen, ArrowRight, Activity, Crown
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface OverviewStats {
  totalColleges: number;
  totalStudents: number;
  collegeStudents: number;
  directStudents: number;
  activeToday: number;
  totalXp: number;
  avgXp: number;
  totalCourses: number;
}

interface TopStudent {
  id: string; name: string; xp: number; collegeName: string | null; type: string;
}

interface RecentCollege {
  id: string; name: string; code: string; studentCount: number; status: string; subscriptionTier: string;
}

interface OverviewData {
  stats: OverviewStats;
  topStudents: TopStudent[];
  recentColleges: RecentCollege[];
}

const tierColors: Record<string, string> = {
  enterprise: "bg-violet-100 text-violet-700 border-violet-200",
  pro:        "bg-blue-100 text-blue-700 border-blue-200",
  free:       "bg-gray-100 text-gray-600 border-gray-200",
};

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    apiFetch<OverviewData>("/api/admin/overview").then(setData).catch(console.error);
  }, []);

  const s = data?.stats;

  const statCards = [
    { label: "Total Colleges",    value: s?.totalColleges,    icon: Building2,  color: "text-violet-600",  bg: "bg-violet-50",  border: "border-violet-100" },
    { label: "College Students",  value: s?.collegeStudents,  icon: Users,      color: "text-blue-600",    bg: "bg-blue-50",    border: "border-blue-100"   },
    { label: "Direct Students",   value: s?.directStudents,   icon: UserCheck,  color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100"},
    { label: "Active Today",      value: s?.activeToday,      icon: Activity,   color: "text-orange-600",  bg: "bg-orange-50",  border: "border-orange-100" },
    { label: "Platform XP",       value: s?.totalXp,          icon: Zap,        color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-100"  },
    { label: "Avg XP / Student",  value: s?.avgXp,            icon: TrendingUp, color: "text-pink-600",    bg: "bg-pink-50",    border: "border-pink-100"   },
    { label: "Courses Completed", value: s?.totalCourses,     icon: BookOpen,   color: "text-teal-600",    bg: "bg-teal-50",    border: "border-teal-100"   },
    { label: "Total Students",    value: s?.totalStudents,    icon: Users,      color: "text-indigo-600",  bg: "bg-indigo-50",  border: "border-indigo-100" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Control Center</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform-wide metrics across all colleges and students</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`bg-white rounded-xl p-4 border ${card.border} shadow-sm`}
            >
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {card.value !== undefined ? card.value.toLocaleString() : "—"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Colleges */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Colleges</h2>
              <p className="text-[11px] text-gray-400">Recently added institutions</p>
            </div>
            <Link href="/dashboard/admin/colleges" className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {(data?.recentColleges ?? []).map((college) => (
              <Link key={college.id} href={`/dashboard/admin/colleges/${college.id}`}>
                <div className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-[11px] font-bold text-indigo-700">
                      {college.code.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{college.name}</p>
                      <p className="text-[11px] text-gray-400">{college.studentCount} students</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierColors[college.subscriptionTier]}`}>
                      {college.subscriptionTier}
                    </span>
                    <span className={`w-2 h-2 rounded-full ${college.status === "active" ? "bg-emerald-500" : "bg-gray-300"}`} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Top Students Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Top Students</h2>
              <p className="text-[11px] text-gray-400">Highest XP across the platform</p>
            </div>
            <Link href="/dashboard/admin/students" className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {(data?.topStudents ?? []).map((student, i) => (
              <Link key={student.id} href={`/dashboard/admin/students/${student.id}`}>
                <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors cursor-pointer">
                  <span className={`text-sm font-bold w-5 ${i === 0 ? "text-amber-500" : i === 1 ? "text-gray-400" : i === 2 ? "text-orange-500" : "text-gray-300"}`}>
                    {i === 0 ? <Crown className="w-4 h-4" /> : `#${i + 1}`}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-[11px] font-bold text-white">
                    {student.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{student.name}</p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {student.type === "direct" ? "Direct Student" : student.collegeName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Zap className="w-3 h-3" />
                    <span className="text-xs font-bold">{student.xp.toLocaleString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex flex-wrap gap-3"
      >
        <Link href="/dashboard/admin/colleges">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer">
            <Building2 className="w-4 h-4" /> Manage Colleges
          </button>
        </Link>
        <Link href="/dashboard/admin/students">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors cursor-pointer">
            <Users className="w-4 h-4" /> Manage Students
          </button>
        </Link>
        <Link href="/dashboard/admin/students?type=direct">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors cursor-pointer">
            <UserCheck className="w-4 h-4" /> Direct Students
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
