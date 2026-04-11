"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Zap, Flame, BookOpen, Trophy, Mail, Building2, Calendar, Crown } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Student {
  id: string; name: string; email: string; type: "college" | "direct";
  collegeId: string | null; collegeName: string | null;
  xp: number; dayStreak: number; coursesDone: number;
  globalRank: number; lastActive: string; status: string; joinedAt: string;
}

export default function StudentDetailPage() {
  const { studentId } = useParams();
  const [student, setStudent] = useState<Student | null>(null);

  useEffect(() => {
    apiFetch<Student>(`/api/admin/students/${studentId}`).then(setStudent).catch(console.error);
  }, [studentId]);

  if (!student) return (
    <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>
  );

  const statCards = [
    { label: "Total XP",     value: student.xp.toLocaleString(),     icon: Zap,      color: "text-amber-500",   bg: "bg-amber-50"   },
    { label: "Day Streak",   value: `${student.dayStreak}d`,         icon: Flame,    color: "text-orange-500",  bg: "bg-orange-50"  },
    { label: "Courses Done", value: student.coursesDone,             icon: BookOpen, color: "text-blue-500",    bg: "bg-blue-50"    },
    { label: "Global Rank",  value: `#${student.globalRank}`,        icon: Trophy,   color: "text-violet-500",  bg: "bg-violet-50"  },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/dashboard/admin/students" className="flex items-center gap-1 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Students
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{student.name}</span>
      </div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-600 flex items-center justify-center text-2xl font-bold text-white flex-shrink-0">
            {student.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold text-gray-900">{student.name}</h1>
              {student.globalRank === 1 && <Crown className="w-5 h-5 text-amber-500" />}
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${student.type === "direct" ? "bg-emerald-100 text-emerald-700 border-emerald-200" : "bg-indigo-100 text-indigo-700 border-indigo-200"}`}>
                {student.type === "direct" ? "Direct" : "College"}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${student.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                {student.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{student.email}</span>
              {student.collegeName && (
                <Link href={`/dashboard/admin/colleges/${student.collegeId}`} className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800">
                  <Building2 className="w-3.5 h-3.5" />{student.collegeName}
                </Link>
              )}
              {!student.collegeName && <span className="flex items-center gap-1 text-gray-400"><Building2 className="w-3.5 h-3.5" />Independent</span>}
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />Joined {student.joinedAt}</span>
              <span className="text-gray-400">Last active: {student.lastActive}</span>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-5 border-t border-gray-100">
          {statCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div key={card.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className={`${card.bg} rounded-xl p-3 text-center`}>
                <Icon className={`w-4 h-4 ${card.color} mx-auto mb-1`} />
                <p className="text-lg font-bold text-gray-900">{card.value}</p>
                <p className="text-[11px] text-gray-500">{card.label}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* XP Progress Bar */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900">XP Progress</h2>
          <span className="text-xs text-gray-400">Level {Math.floor(student.xp / 1000) + 1}</span>
        </div>
        <div className="relative mb-2">
          <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(student.xp % 1000) / 10}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
            />
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-gray-400">
          <span>{student.xp % 1000} XP this level</span>
          <span>{1000 - (student.xp % 1000)} XP to next level</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: "Beginner",     xp: 0,    done: student.xp >= 1000 },
            { label: "Intermediate", xp: 2500, done: student.xp >= 2500 },
            { label: "Advanced",     xp: 5000, done: student.xp >= 5000 },
          ].map((milestone) => (
            <div key={milestone.label} className={`rounded-lg p-2.5 border text-center ${milestone.done ? "bg-indigo-50 border-indigo-200" : "bg-gray-50 border-gray-200"}`}>
              <p className={`text-xs font-medium ${milestone.done ? "text-indigo-700" : "text-gray-400"}`}>{milestone.label}</p>
              <p className={`text-[11px] ${milestone.done ? "text-indigo-500" : "text-gray-300"}`}>{milestone.xp.toLocaleString()} XP</p>
              {milestone.done && <span className="text-[10px] text-emerald-600">✓ Achieved</span>}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Quick Info */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Activity Summary</h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Last Seen",       value: student.lastActive },
            { label: "Join Date",       value: student.joinedAt },
            { label: "Current Streak",  value: student.dayStreak > 0 ? `${student.dayStreak} days` : "Inactive" },
            { label: "Courses Completed", value: `${student.coursesDone} courses` },
          ].map((item) => (
            <div key={item.label} className="bg-gray-50 rounded-lg p-3">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">{item.label}</p>
              <p className="text-sm font-medium text-gray-900">{item.value}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
