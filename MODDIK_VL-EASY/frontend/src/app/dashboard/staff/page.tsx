"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Zap, BookOpen, Activity, Crown,
  Mail, MapPin, TrendingUp, Flame, Search, Plus, X,
} from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";

interface StaffMember {
  id: string; name: string; email: string; collegeId: string;
  staffRole: "instructor" | "coordinator" | "admin";
}
interface College {
  id: string; name: string; code: string; location: string; contactEmail: string;
  subscriptionTier: string; status: string; maxStudents: number; studentCount: number;
  activeStudents: number; totalXp: number; avgXp: number; coursesCompleted: number; createdAt: string;
}
interface Student {
  id: string; name: string; email: string; xp: number; dayStreak: number;
  coursesDone: number; globalRank: number; lastActive: string; status: string;
}
interface StaffDashboardData {
  staff: StaffMember;
  college: College;
  students: Student[];
}

const tierStyles: Record<string, string> = {
  enterprise: "bg-violet-100 text-violet-700 border-violet-200",
  pro:        "bg-blue-100  text-blue-700  border-blue-200",
  free:       "bg-gray-100  text-gray-600  border-gray-200",
};

const roleLabel: Record<string, string> = {
  instructor:  "Instructor",
  coordinator: "Coordinator",
  admin:       "Admin",
};

const emptyForm = { name: "", email: "", password: "" };

export default function StaffDashboardPage() {
  const [data, setData]     = useState<StaffDashboardData | null>(null);
  const [search, setSearch] = useState("");
  const [modal, setModal]   = useState(false);
  const [form, setForm]     = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const staffId = getUser()?.id;

  const load = useCallback(() => {
    if (!staffId) return;
    apiFetch<StaffDashboardData>(`/api/admin/staff/${staffId}/college`)
      .then(setData)
      .catch(console.error);
  }, [staffId]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(emptyForm); setError(""); setModal(true); };

  const handleSave = async () => {
    if (!staffId) { setError("Not logged in"); return; }
    setSaving(true);
    setError("");
    try {
      const token = getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const res = await fetch(`${API_BASE}/api/admin/staff/${staffId}/students`, {
        method: "POST", headers, body: JSON.stringify(form),
      });
      const text = await res.text();
      let body: any;
      try { body = JSON.parse(text); } catch { body = { error: text || "Unknown error" }; }
      if (!res.ok) { setError(body.error ?? "Failed to add student"); return; }
      load();
      setModal(false);
    } catch (err: any) { setError(err.message ?? "Network error — is the backend running?"); }
    finally { setSaving(false); }
  };

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>
  );

  const { staff, college, students } = data;
  const fill = Math.min(100, Math.round((college.studentCount / college.maxStudents) * 100));

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const topStudents  = [...students].sort((a, b) => b.xp - a.xp).slice(0, 5);
  const activeCount  = students.filter((s) => s.status === "active").length;
  const avgStreak    = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.dayStreak, 0) / students.length)
    : 0;

  const statCards = [
    { label: "Enrolled",      value: `${college.studentCount} / ${college.maxStudents}`, icon: Users,      color: "text-teal-600",    bg: "bg-teal-50",    sub: `${fill}% capacity` },
    { label: "Active Today",  value: college.activeStudents,                             icon: Activity,   color: "text-emerald-600", bg: "bg-emerald-50", sub: `${college.studentCount ? Math.round((college.activeStudents / college.studentCount) * 100) : 0}% of enrolled` },
    { label: "Total XP",      value: college.totalXp.toLocaleString(),                  icon: Zap,        color: "text-amber-600",   bg: "bg-amber-50",   sub: "platform earned" },
    { label: "Avg XP",        value: college.avgXp.toLocaleString(),                    icon: TrendingUp, color: "text-indigo-600",  bg: "bg-indigo-50",  sub: "per student" },
    { label: "Courses Done",  value: college.coursesCompleted,                           icon: BookOpen,   color: "text-blue-600",    bg: "bg-blue-50",    sub: "completions" },
    { label: "Avg Streak",    value: `${avgStreak}d`,                                    icon: Flame,      color: "text-orange-500",  bg: "bg-orange-50",  sub: "across students" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My College</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Logged in as <span className="font-medium text-gray-700">{staff.name}</span>
          {" · "}
          <span className="text-teal-600 font-medium">{roleLabel[staff.staffRole]}</span>
        </p>
      </div>

      {/* College Info Card */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start gap-5">
          <div className="w-14 h-14 rounded-xl bg-teal-100 flex items-center justify-center text-lg font-bold text-teal-700 flex-shrink-0">
            {college.code.slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h2 className="text-xl font-bold text-gray-900">{college.name}</h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierStyles[college.subscriptionTier]}`}>
                {college.subscriptionTier}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${college.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                {college.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{college.location}</span>
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{college.contactEmail}</span>
              <span>Since {college.createdAt}</span>
            </div>
          </div>
        </div>

        {/* Capacity Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-gray-400 mb-1">
            <span>Seat Capacity</span><span>{fill}%</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${fill}%` }} transition={{ duration: 0.8 }}
              className={`h-full rounded-full ${fill > 80 ? "bg-orange-500" : "bg-teal-500"}`} />
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 text-center">
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center mb-2 mx-auto`}>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className="text-xl font-bold text-gray-900">{card.value}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">{card.label}</p>
              <p className="text-[10px] text-gray-400">{card.sub}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Top Performers */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Top Performers</h2>
            <p className="text-[11px] text-gray-400">Highest XP in your college</p>
          </div>
          <div className="divide-y divide-gray-50">
            {topStudents.map((s, i) => (
              <Link key={s.id} href={`/dashboard/admin/students/${s.id}`}>
                <div className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors cursor-pointer">
                  <span className={`text-sm font-bold w-5 flex-shrink-0 ${i === 0 ? "text-amber-500" : i === 1 ? "text-gray-400" : i === 2 ? "text-orange-400" : "text-gray-300"}`}>
                    {i === 0 ? <Crown className="w-4 h-4" /> : `#${i + 1}`}
                  </span>
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
                    {s.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                    <p className="text-[11px] text-gray-400">{s.coursesDone} courses done</p>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Zap className="w-3 h-3" />
                    <span className="text-xs font-bold">{s.xp.toLocaleString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Quick Stats */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">College Snapshot</h2>
          <div className="space-y-3">
            {[
              { label: "Active Students",  value: `${activeCount} / ${students.length}`,       pct: students.length ? Math.round((activeCount / students.length) * 100) : 0,  color: "bg-emerald-500" },
              { label: "With Active Streak", value: `${students.filter(s => s.dayStreak > 0).length} students`, pct: students.length ? Math.round((students.filter(s => s.dayStreak > 0).length / students.length) * 100) : 0, color: "bg-orange-400" },
              { label: "Courses Completed", value: `${college.coursesCompleted} completions`,   pct: Math.min(100, Math.round((college.coursesCompleted / (students.length * 5)) * 100)), color: "bg-blue-500" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>{row.label}</span>
                  <span className="font-medium">{row.value}</span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${row.pct}%` }} transition={{ duration: 0.8, delay: 0.4 }}
                    className={`h-full rounded-full ${row.color}`} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
            {[
              { label: "My Role",      value: roleLabel[staff.staffRole] },
              { label: "College Code", value: college.code },
              { label: "My Email",     value: staff.email, small: true },
              { label: "Status",       value: college.status },
            ].map((item) => (
              <div key={item.label} className="bg-gray-50 rounded-lg p-2.5">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">{item.label}</p>
                <p className={`font-medium text-gray-900 ${item.small ? "text-[11px] break-all" : "text-sm"}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Streak Leaders */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Streak Champions</h2>
            <p className="text-[11px] text-gray-400">Longest active day streaks</p>
          </div>
          <div className="divide-y divide-gray-50">
            {[...students].sort((a, b) => b.dayStreak - a.dayStreak).slice(0, 5).map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                <span className="text-xs font-bold text-gray-300 w-4">{i + 1}</span>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
                  {s.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                  <p className="text-[11px] text-gray-400">Last: {s.lastActive}</p>
                </div>
                <div className="flex items-center gap-1 text-orange-500">
                  <Flame className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">{s.dayStreak}d</span>
                </div>
              </div>
            ))}
            {students.filter((s) => s.dayStreak > 0).length === 0 && (
              <p className="text-center py-6 text-gray-400 text-sm">No active streaks</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Full Student Table */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">All Students</h2>
            <p className="text-[11px] text-gray-400">{filtered.length} of {students.length} students</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students…"
                className="pl-9 pr-4 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-teal-400 w-48" />
            </div>
            <button onClick={openCreate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 transition-colors cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Student
            </button>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Student</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">XP</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Streak</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Courses</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Rank</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Last Active</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map((s, i) => (
              <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <Link href={`/dashboard/admin/students/${s.id}`}
                        className="font-medium text-gray-900 hover:text-teal-600 flex items-center gap-1">
                        {s.name} {s.globalRank === 1 && <Crown className="w-3 h-3 text-amber-500 inline" />}
                      </Link>
                      <p className="text-[11px] text-gray-400">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className="flex items-center gap-1 font-semibold text-gray-900">
                    <Zap className="w-3 h-3 text-amber-400" />{s.xp.toLocaleString()}
                  </span>
                </td>
                <td className="px-5 py-3 text-orange-500 font-medium text-xs">{s.dayStreak > 0 ? `${s.dayStreak}d` : "—"}</td>
                <td className="px-5 py-3 text-gray-700">{s.coursesDone}</td>
                <td className="px-5 py-3 text-gray-500">#{s.globalRank}</td>
                <td className="px-5 py-3 text-[11px] text-gray-500">{s.lastActive}</td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                    {s.status}
                  </span>
                </td>
              </motion.tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400 text-sm">No students found.</td></tr>
            )}
          </tbody>
        </table>
      </motion.div>

      {/* Add Student Modal */}
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900">Add Student</h2>
                <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-gray-500">
                  Student will be added to <span className="font-medium text-gray-700">{college.name}</span> automatically.
                </p>
                {error && (
                  <div className="bg-red-50 text-red-600 text-xs font-medium px-3 py-2 rounded-lg">{error}</div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400" placeholder="Arun M" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400" placeholder="student@college.ac.in" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Login Password *</label>
                  <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400" placeholder="••••••••" />
                  <p className="text-[11px] text-gray-400 mt-1">The student will use this password to log in.</p>
                </div>
              </div>
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
                <button onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-200 cursor-pointer">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.name || !form.email || !form.password}
                  className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50 cursor-pointer">
                  {saving ? "Adding…" : "Add Student"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
