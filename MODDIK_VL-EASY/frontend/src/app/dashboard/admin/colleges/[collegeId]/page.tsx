"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Users, Zap, BookOpen, Activity,
  Edit2, Mail, MapPin, Crown, TrendingUp, Plus, X
} from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getToken } from "@/lib/auth";

interface College {
  id: string; name: string; code: string; location: string; contactEmail: string;
  subscriptionTier: string; status: string; maxStudents: number; studentCount: number;
  activeStudents: number; totalXp: number; avgXp: number; coursesCompleted: number; createdAt: string;
}
interface Student {
  id: string; name: string; email: string; xp: number; dayStreak: number;
  coursesDone: number; globalRank: number; lastActive: string; status: string;
}

const tierStyles: Record<string, string> = {
  enterprise: "bg-violet-100 text-violet-700 border-violet-200",
  pro:        "bg-blue-100  text-blue-700  border-blue-200",
  free:       "bg-gray-100  text-gray-600  border-gray-200",
};

const emptyStudentForm = { name: "", email: "", password: "" };

export default function CollegeDetailPage() {
  const { collegeId } = useParams();
  const [college, setCollege]   = useState<College | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch]     = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm]         = useState({ status: "" as string, subscriptionTier: "" as string, maxStudents: 0 });
  const [saving, setSaving]     = useState(false);

  // Add Student modal state
  const [addModal, setAddModal]         = useState(false);
  const [studentForm, setStudentForm]   = useState(emptyStudentForm);
  const [addSaving, setAddSaving]       = useState(false);
  const [addError, setAddError]         = useState("");

  const load = useCallback(() => {
    apiFetch<{ college: College; students: Student[] }>(`/api/admin/colleges/${collegeId}`)
      .then(({ college: c, students: s }) => {
        setCollege(c);
        setStudents(s);
        setForm({ status: c.status, subscriptionTier: c.subscriptionTier, maxStudents: c.maxStudents });
      })
      .catch(console.error);
  }, [collegeId]);

  useEffect(() => { load(); }, [load]);

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async () => {
    setSaving(true);
    const token = getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    await fetch(`${API_BASE}/api/admin/colleges/${collegeId}`, {
      method: "PATCH", headers, body: JSON.stringify(form),
    });
    setSaving(false);
    setEditOpen(false);
    load();
  };

  const openAddStudent = () => { setStudentForm(emptyStudentForm); setAddError(""); setAddModal(true); };

  const handleAddStudent = async () => {
    setAddSaving(true);
    setAddError("");
    try {
      const token = getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const res = await fetch(`${API_BASE}/api/admin/students`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...studentForm,
          type: "college",
          collegeId: collegeId,
        }),
      });
      const text = await res.text();
      let body: any;
      try { body = JSON.parse(text); } catch { body = { error: text || "Unknown error" }; }
      if (!res.ok) { setAddError(body.error ?? "Failed to add student"); return; }
      load();
      setAddModal(false);
    } catch (err: any) { setAddError(err.message ?? "Network error — is the backend running?"); }
    finally { setAddSaving(false); }
  };

  if (!college) return (
    <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading…</div>
  );

  const fill = Math.min(100, Math.round((college.studentCount / college.maxStudents) * 100));

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/dashboard/admin/colleges" className="flex items-center gap-1 hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Colleges
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{college.name}</span>
      </div>

      {/* College Header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center text-lg font-bold text-indigo-700">
              {college.code.slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-bold text-gray-900">{college.name}</h1>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierStyles[college.subscriptionTier]}`}>
                  {college.subscriptionTier}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${college.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                  {college.status}
                </span>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-gray-500">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{college.location}</span>
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{college.contactEmail}</span>
                <span>Since {college.createdAt}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setEditOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <Edit2 className="w-4 h-4" /> Edit
          </button>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-5 pt-5 border-t border-gray-100">
          {[
            { label: "Students", value: `${college.studentCount} / ${college.maxStudents}`, icon: Users, sub: `${fill}% capacity` },
            { label: "Active Today", value: college.activeStudents, icon: Activity, sub: `${college.studentCount ? Math.round((college.activeStudents/college.studentCount)*100) : 0}% of total` },
            { label: "Total XP", value: college.totalXp.toLocaleString(), icon: Zap, sub: "platform earned" },
            { label: "Avg XP", value: college.avgXp.toLocaleString(), icon: TrendingUp, sub: "per student" },
            { label: "Courses Done", value: college.coursesCompleted, icon: BookOpen, sub: "completions" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="text-center">
                <Icon className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                <p className="text-[10px] text-gray-400">{stat.label}</p>
                <p className="text-[10px] text-gray-300">{stat.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Capacity Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-gray-400 mb-1">
            <span>Seat Capacity</span><span>{fill}%</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${fill}%` }} transition={{ duration: 0.8 }}
              className={`h-full rounded-full ${fill > 80 ? "bg-orange-500" : "bg-indigo-500"}`} />
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Enrolled Students</h2>
            <p className="text-[11px] text-gray-400">{filtered.length} students</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students…"
                className="pl-8 pr-4 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-indigo-400 w-48" />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" /></svg>
              </span>
            </div>
            <button onClick={openAddStudent}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors cursor-pointer">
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
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-[10px] font-bold text-white">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <Link href={`/dashboard/admin/students/${s.id}`} className="font-medium text-gray-900 hover:text-indigo-600">
                        {s.name} {s.globalRank === 1 && <Crown className="w-3 h-3 text-amber-500 inline" />}
                      </Link>
                      <p className="text-[11px] text-gray-400">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 font-semibold text-gray-900">{s.xp.toLocaleString()}</td>
                <td className="px-5 py-3 text-orange-500 font-medium">{s.dayStreak > 0 ? `${s.dayStreak}d` : "—"}</td>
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
      </div>

      {/* Edit College Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setEditOpen(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">Edit College Settings</h2>
              <button onClick={() => setEditOpen(false)} className="p-1.5 hover:bg-gray-100 rounded-lg cursor-pointer">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white cursor-pointer">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Subscription Tier</label>
                <select value={form.subscriptionTier} onChange={(e) => setForm({ ...form, subscriptionTier: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white cursor-pointer">
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Max Students</label>
                <input type="number" value={form.maxStudents} onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" min={1} />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
              <button onClick={() => setEditOpen(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-200 cursor-pointer">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer">
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      <AnimatePresence>
        {addModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setAddModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-bold text-gray-900">Add Student</h2>
                <button onClick={() => setAddModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-gray-500">
                  Student will be added to <span className="font-medium text-gray-700">{college.name}</span> ({college.code}).
                </p>
                {addError && (
                  <div className="bg-red-50 text-red-600 text-xs font-medium px-3 py-2 rounded-lg">{addError}</div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                  <input value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="Arun M" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                  <input type="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="student@college.ac.in" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Login Password *</label>
                  <input type="password" value={studentForm.password} onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" placeholder="••••••••" />
                  <p className="text-[11px] text-gray-400 mt-1">The student will use this password to log in.</p>
                </div>
              </div>
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
                <button onClick={() => setAddModal(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-200 cursor-pointer">Cancel</button>
                <button onClick={handleAddStudent} disabled={addSaving || !studentForm.name || !studentForm.email || !studentForm.password}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer">
                  {addSaving ? "Adding…" : "Add Student"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
