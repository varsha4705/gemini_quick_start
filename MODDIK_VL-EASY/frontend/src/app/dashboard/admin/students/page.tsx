"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Users, UserCheck, Building2, Search, Plus, X,
  Zap, Crown, Edit2, ExternalLink, Filter
} from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getToken } from "@/lib/auth";

interface Student {
  id: string; name: string; email: string; type: "college" | "direct";
  collegeId: string | null; collegeName: string | null;
  xp: number; dayStreak: number; coursesDone: number;
  globalRank: number; lastActive: string; status: string; joinedAt: string;
}
interface College { id: string; name: string; code: string; }

interface PagedStudents { total: number; page: number; limit: number; items: Student[]; }

const statusStyles: Record<string, string> = {
  active:   "bg-emerald-100 text-emerald-700",
  inactive: "bg-gray-100 text-gray-500",
  suspended:"bg-red-100 text-red-600",
};

const emptyForm = { name: "", email: "", password: "", type: "college" as "college"|"direct", collegeId: "" };

export default function StudentsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20 text-gray-400">Loading...</div>}>
      <StudentsPageInner />
    </Suspense>
  );
}

function StudentsPageInner() {
  const searchParams  = useSearchParams();
  const typeParam     = searchParams.get("type") ?? "all";

  const [tab,      setTab]      = useState<"all"|"college"|"direct">(typeParam as "all"|"college"|"direct");

  // Sync tab when URL search params change (e.g., sidebar click)
  useEffect(() => {
    const newTab = (searchParams.get("type") ?? "all") as "all"|"college"|"direct";
    setTab(newTab);
  }, [searchParams]);
  const [students, setStudents] = useState<Student[]>([]);
  const [total,    setTotal]    = useState(0);
  const [search,   setSearch]   = useState("");
  const [colleges, setColleges] = useState<College[]>([]);
  const [modal,    setModal]    = useState(false);
  const [form,     setForm]     = useState(emptyForm);
  const [saving,   setSaving]   = useState(false);
  const [editSt,   setEditSt]   = useState<Student | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ limit: "50" });
    if (tab !== "all") params.set("type", tab);
    if (search) params.set("search", search);
    apiFetch<PagedStudents>(`/api/admin/students?${params}`)
      .then((d) => { setStudents(d.items); setTotal(d.total); })
      .catch(console.error);
  }, [tab, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    apiFetch<College[]>("/api/admin/colleges").then(setColleges).catch(console.error);
  }, []);

  const openCreate = () => { setForm(emptyForm); setEditSt(null); setModal(true); };
  const openEdit   = (s: Student) => {
    setForm({ name: s.name, email: s.email, password: "", type: s.type, collegeId: s.collegeId ?? "" });
    setEditSt(s);
    setModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = getToken();
      const headers: Record<string,string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const payload = { ...form, collegeId: form.type === "direct" ? null : form.collegeId || null };
      if (editSt) {
        await fetch(`${API_BASE}/api/admin/students/${editSt.id}`, { method: "PATCH", headers, body: JSON.stringify(payload) });
      } else {
        await fetch(`${API_BASE}/api/admin/students`, { method: "POST", headers, body: JSON.stringify(payload) });
      }
      load();
      setModal(false);
    } finally { setSaving(false); }
  };

  const handleStatusToggle = async (s: Student) => {
    const token = getToken();
    const headers: Record<string,string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    const newStatus = s.status === "active" ? "inactive" : "active";
    await fetch(`${API_BASE}/api/admin/students/${s.id}`, { method: "PATCH", headers, body: JSON.stringify({ status: newStatus }) });
    load();
  };

  const tabs = [
    { key: "all",     label: "All Students",    icon: Users     },
    { key: "college", label: "College Students", icon: Building2 },
    { key: "direct",  label: "Direct Students",  icon: UserCheck },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} total students on the platform</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer">
          <Plus className="w-4 h-4" /> Add Student
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${tab === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-indigo-400 w-60" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Student</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Type</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">College</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">XP</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Streak</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Courses</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Last Active</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Status</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {students.map((s, i) => (
              <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 flex items-center gap-1">
                        {s.name} {s.globalRank === 1 && <Crown className="w-3 h-3 text-amber-500" />}
                      </p>
                      <p className="text-[11px] text-gray-400">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.type === "direct" ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : "bg-indigo-100 text-indigo-700 border border-indigo-200"}`}>
                    {s.type === "direct" ? "Direct" : "College"}
                  </span>
                </td>
                <td className="px-5 py-3 text-xs text-gray-500">{s.collegeName ?? <span className="text-gray-300">—</span>}</td>
                <td className="px-5 py-3">
                  <span className="flex items-center gap-1 font-semibold text-gray-900">
                    <Zap className="w-3 h-3 text-amber-400" />{s.xp.toLocaleString()}
                  </span>
                </td>
                <td className="px-5 py-3 text-orange-500 font-medium text-xs">{s.dayStreak > 0 ? `${s.dayStreak}d` : "—"}</td>
                <td className="px-5 py-3 text-gray-700">{s.coursesDone}</td>
                <td className="px-5 py-3 text-[11px] text-gray-500">{s.lastActive}</td>
                <td className="px-5 py-3">
                  <button onClick={() => handleStatusToggle(s)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer ${statusStyles[s.status]}`}>
                    {s.status}
                  </button>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/students/${s.id}`}>
                      <button className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"><ExternalLink className="w-3.5 h-3.5" /></button>
                    </Link>
                    <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </motion.tr>
            ))}
            {students.length === 0 && (
              <tr><td colSpan={9} className="text-center py-12 text-gray-400 text-sm">No students found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900">{editSt ? "Edit Student" : "Add Student"}</h2>
                <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="Arun M" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="student@college.ac.in" />
                  </div>
                </div>
                {!editSt && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Login Password *</label>
                    <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="••••••••" />
                    <p className="text-[11px] text-gray-400 mt-1">The student will use this password to log in.</p>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Student Type *</label>
                  <div className="flex gap-2">
                    {(["college", "direct"] as const).map((t) => (
                      <button key={t} onClick={() => setForm({ ...form, type: t })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all cursor-pointer capitalize ${form.type === t ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 text-gray-600 hover:border-gray-300"}`}>
                        {t === "college" ? "College Student" : "Direct / Individual"}
                      </button>
                    ))}
                  </div>
                </div>
                {form.type === "college" && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Assign College</label>
                    <select value={form.collegeId} onChange={(e) => setForm({ ...form, collegeId: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white cursor-pointer outline-none focus:border-indigo-400">
                      <option value="">— Select College —</option>
                      {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
                <button onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-200 cursor-pointer">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.name || !form.email || (!editSt && !form.password)}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer">
                  {saving ? "Saving…" : editSt ? "Save Changes" : "Add Student"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
