"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Zap, Flame, Search, Plus, X } from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";

interface Student {
  id: string; name: string; email: string; xp: number; dayStreak: number;
  coursesDone: number; globalRank: number; lastActive: string; status: string;
}
interface StaffDashboardData {
  staff: { name: string; staffRole: string };
  college: { id: string; name: string; code: string };
  students: Student[];
}

const emptyForm = { name: "", email: "", password: "" };

export default function StaffStudentsPage() {
  const [data, setData]     = useState<StaffDashboardData | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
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

  const { students } = data;
  const filtered = students.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || s.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {students.length} students enrolled in {data.college.name}
          </p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors cursor-pointer">
          <Plus className="w-4 h-4" /> Add Student
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          {(["all", "active", "inactive"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer capitalize ${filter === f ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              {f}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-teal-400 w-56" />
        </div>
        <span className="text-xs text-gray-400 ml-auto">{filtered.length} results</span>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Student</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">XP</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Streak</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Courses</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Global Rank</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Last Active</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map((s, i) => (
              <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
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
                <td className="px-5 py-3 text-orange-500 font-medium text-xs">
                  {s.dayStreak > 0 ? <span className="flex items-center gap-1"><Flame className="w-3 h-3" />{s.dayStreak}d</span> : "—"}
                </td>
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
              <tr><td colSpan={7} className="text-center py-12 text-gray-400 text-sm">No students found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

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
                  Student will be added to <span className="font-medium text-gray-700">{data.college.name}</span> automatically.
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
