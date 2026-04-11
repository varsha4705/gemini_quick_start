"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Building2, Plus, Search, Filter, Edit2, Trash2,
  Users, ArrowRight, X, ChevronUp, ChevronDown, ExternalLink, UserCircle, KeyRound,
} from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";
import { getToken } from "@/lib/auth";

interface College {
  id: string; name: string; code: string; location: string; contactEmail: string;
  subscriptionTier: "free" | "pro" | "enterprise"; status: "active" | "inactive" | "suspended";
  maxStudents: number; studentCount: number; activeStudents: number;
  totalXp: number; avgXp: number; coursesCompleted: number; createdAt: string;
  staffError?: string;
}

type SortKey = "name" | "studentCount" | "avgXp" | "createdAt";

const tierStyles: Record<string, string> = {
  enterprise: "bg-violet-100 text-violet-700 border-violet-200",
  pro:        "bg-blue-100  text-blue-700  border-blue-200",
  free:       "bg-gray-100  text-gray-600  border-gray-200",
};
const statusStyles: Record<string, string> = {
  active:    "bg-emerald-100 text-emerald-700",
  inactive:  "bg-gray-100    text-gray-500",
  suspended: "bg-red-100     text-red-600",
};

const emptyForm = {
  name: "", code: "", location: "", contactEmail: "",
  subscriptionTier: "free" as "free" | "pro" | "enterprise", maxStudents: 100,
  staffName: "", staffEmail: "", staffPassword: "",
};

export default function CollegesPage() {
  const [colleges,     setColleges]     = useState<College[]>([]);
  const [search,       setSearch]       = useState("");
  const [tierFilter,   setTierFilter]   = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey,      setSortKey]      = useState<SortKey>("createdAt");
  const [sortAsc,      setSortAsc]      = useState(false);
  const [modal,        setModal]        = useState<"create" | "edit" | null>(null);
  const [editing,      setEditing]      = useState<College | null>(null);
  const [form,         setForm]         = useState(emptyForm);
  const [saving,       setSaving]       = useState(false);
  const [deleteId,     setDeleteId]     = useState<string | null>(null);
  const [staffWarn,    setStaffWarn]    = useState("");

  const load = useCallback(() => {
    apiFetch<College[]>("/api/admin/colleges").then(setColleges).catch(console.error);
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = colleges
    .filter((c) => {
      const q = search.toLowerCase();
      return (
        (c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) &&
        (tierFilter   === "all" || c.subscriptionTier === tierFilter) &&
        (statusFilter === "all" || c.status === statusFilter)
      );
    })
    .sort((a, b) => {
      let av: number | string = a[sortKey as keyof College] as number | string;
      let bv: number | string = b[sortKey as keyof College] as number | string;
      if (typeof av === "string") av = av.toLowerCase();
      if (typeof bv === "string") bv = bv.toLowerCase();
      return sortAsc ? (av < bv ? -1 : 1) : (av > bv ? -1 : 1);
    });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k
      ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
      : <ChevronDown className="w-3 h-3 opacity-20" />;

  const openCreate = () => { setForm(emptyForm); setEditing(null); setStaffWarn(""); setModal("create"); };
  const openEdit   = (c: College) => {
    setForm({ name: c.name, code: c.code, location: c.location, contactEmail: c.contactEmail,
              subscriptionTier: c.subscriptionTier, maxStudents: c.maxStudents,
              staffName: "", staffEmail: "", staffPassword: "" });
    setEditing(c);
    setStaffWarn("");
    setModal("edit");
  };

  const handleSave = async () => {
    setSaving(true);
    setStaffWarn("");
    try {
      const token = getToken();
      const headers = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };

      if (modal === "create") {
        const res = await fetch(`${API_BASE}/api/admin/colleges`, {
          method: "POST", headers,
          body: JSON.stringify({
            name:             form.name,
            code:             form.code,
            location:         form.location,
            contactEmail:     form.contactEmail,
            subscriptionTier: form.subscriptionTier,
            maxStudents:      form.maxStudents,
            staffName:        form.staffName  || undefined,
            staffEmail:       form.staffEmail  || undefined,
            staffPassword:    form.staffPassword || undefined,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          if (data.staffError) setStaffWarn(`College created, but staff account failed: ${data.staffError}`);
          else { load(); setModal(null); }
        }
      } else if (editing) {
        const res = await fetch(`${API_BASE}/api/admin/colleges/${editing.id}`, {
          method: "PATCH", headers,
          body: JSON.stringify({
            name: form.name, location: form.location, contactEmail: form.contactEmail,
            subscriptionTier: form.subscriptionTier, maxStudents: form.maxStudents,
          }),
        });
        if (res.ok) { load(); setModal(null); }
      }
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    const token = getToken();
    await fetch(`${API_BASE}/api/admin/colleges/${id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    load();
    setDeleteId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Colleges</h1>
          <p className="text-sm text-gray-500 mt-0.5">{colleges.length} institutions registered on the platform</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer">
          <Plus className="w-4 h-4" /> Add College
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or code…"
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          {["all","free","pro","enterprise"].map((t) => (
            <button key={t} onClick={() => setTierFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer capitalize ${tierFilter === t ? "bg-indigo-600 text-white" : "text-gray-500 hover:bg-gray-100"}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {["all","active","inactive"].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer capitalize ${statusFilter === s ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">
                <button onClick={() => toggleSort("name")} className="flex items-center gap-1 cursor-pointer hover:text-gray-900">
                  Institution <SortIcon k="name" />
                </button>
              </th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Location</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">
                <button onClick={() => toggleSort("studentCount")} className="flex items-center gap-1 cursor-pointer hover:text-gray-900">
                  Students <SortIcon k="studentCount" />
                </button>
              </th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">
                <button onClick={() => toggleSort("avgXp")} className="flex items-center gap-1 cursor-pointer hover:text-gray-900">
                  Avg XP <SortIcon k="avgXp" />
                </button>
              </th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Tier</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Status</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {visible.map((college, i) => (
              <motion.tr key={college.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-[11px] font-bold text-indigo-700 flex-shrink-0">
                      {college.code.slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{college.name}</p>
                      <p className="text-[11px] text-gray-400">{college.code}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-gray-600 text-xs">{college.location}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-gray-400" />
                    <span className="font-semibold text-gray-900">{college.studentCount}</span>
                    <span className="text-gray-400 text-[11px]">/ {college.maxStudents}</span>
                  </div>
                  <div className="mt-1 w-24 h-1 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-400"
                      style={{ width: `${Math.min(100, (college.studentCount / college.maxStudents) * 100)}%` }} />
                  </div>
                </td>
                <td className="px-5 py-3.5 font-medium text-gray-900">{college.avgXp.toLocaleString()}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${tierStyles[college.subscriptionTier]}`}>
                    {college.subscriptionTier}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${statusStyles[college.status]}`}>
                    {college.status}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/colleges/${college.id}`}>
                      <button className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer" title="View">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </Link>
                    <button onClick={() => openEdit(college)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer" title="Edit">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(college.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={7} className="text-center py-12 text-gray-400 text-sm">No colleges match your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setModal(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 overflow-hidden max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <h2 className="text-base font-bold text-gray-900">{modal === "create" ? "Add New College" : "Edit College"}</h2>
                <button onClick={() => setModal(null)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <div className="p-6 space-y-4">
                {/* College details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Institution Name *</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" placeholder="IIT Madras" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Code *</label>
                    <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 font-mono" placeholder="IITM" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Location</label>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" placeholder="Chennai, TN" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Contact Email</label>
                  <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" placeholder="admin@college.ac.in" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Subscription Tier</label>
                    <select value={form.subscriptionTier} onChange={(e) => setForm({ ...form, subscriptionTier: e.target.value as typeof form.subscriptionTier })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 bg-white cursor-pointer">
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Max Students</label>
                    <input type="number" value={form.maxStudents} onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" min={1} />
                  </div>
                </div>

                {/* Staff credentials — only on create */}
                {modal === "create" && (
                  <div className="border-t border-gray-100 pt-4 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <UserCircle className="w-4 h-4 text-teal-600" />
                      <p className="text-xs font-semibold text-gray-800">Staff Account (optional)</p>
                    </div>
                    <p className="text-[11px] text-gray-400 -mt-1">
                      Create a login account for the college staff member who will manage this institution.
                    </p>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Staff Name</label>
                      <input value={form.staffName} onChange={(e) => setForm({ ...form, staffName: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100" placeholder="Prof. Rajesh Kumar" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          <span className="flex items-center gap-1"><span>Staff Email</span></span>
                        </label>
                        <input type="email" value={form.staffEmail} onChange={(e) => setForm({ ...form, staffEmail: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100" placeholder="prof@college.ac.in" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          <span className="flex items-center gap-1"><KeyRound className="w-3 h-3" /><span>Login Password</span></span>
                        </label>
                        <input type="password" value={form.staffPassword} onChange={(e) => setForm({ ...form, staffPassword: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100" placeholder="••••••••" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Staff warning */}
                {staffWarn && (
                  <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                    {staffWarn}
                    <button onClick={() => { setStaffWarn(""); load(); setModal(null); }} className="ml-2 underline cursor-pointer">Dismiss</button>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 sticky bottom-0">
                <button onClick={() => setModal(null)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.name || !form.code}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer">
                  {saving ? "Saving…" : modal === "create" ? "Add College" : "Save Changes"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirm Modal */}
      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
              <h3 className="text-base font-bold text-gray-900 mb-2">Remove College?</h3>
              <p className="text-sm text-gray-500 mb-5">This will remove the college from the platform. Student data will remain but become unassigned.</p>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setDeleteId(null)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 cursor-pointer">Cancel</button>
                <button onClick={() => handleDelete(deleteId)} className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 cursor-pointer">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
