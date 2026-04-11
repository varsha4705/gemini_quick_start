"use client";

import { useState } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Settings,
  LogOut,
} from "lucide-react";
import { getUser, clearSession } from "@/lib/auth";
import { apiFetch } from "@/lib/api";

const navItems = [
  { label: "Overview",         href: "/dashboard/admin",                  icon: LayoutDashboard, exact: true },
  { label: "Colleges",         href: "/dashboard/admin/colleges",         icon: Building2 },
  { label: "All Students",     href: "/dashboard/admin/students",         icon: Users },
  { label: "Direct Students",  href: "/dashboard/admin/students?type=direct", icon: UserCheck },
  { label: "Settings",         href: "/dashboard/admin/settings",         icon: Settings },
];

export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const user = getUser();

  const isActive = (item: typeof navItems[0]) => {
    if (item.exact) return pathname === item.href;
    const [basePath, query] = item.href.split("?");
    if (!pathname.startsWith(basePath)) return false;
    // If the nav item has query params, match them exactly
    if (query) {
      const itemParams = new URLSearchParams(query);
      for (const [key, value] of itemParams) {
        if (searchParams.get(key) !== value) return false;
      }
      return true;
    }
    // If the nav item has NO query params, only match when URL also has no relevant params
    // This prevents "All Students" from being active when "?type=direct" is in the URL
    if (basePath.includes("/students") && searchParams.get("type")) return false;
    return true;
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="fixed left-0 top-0 h-screen z-40 flex flex-col bg-slate-900 border-r border-slate-800"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-5 h-5 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden"
            >
              <h1 className="text-sm font-bold tracking-tight text-white">Admin Panel</h1>
              <p className="text-[10px] text-slate-400 -mt-0.5">Moddik Control Center</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 2 }}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${
                  active
                    ? "bg-indigo-600/20 text-indigo-400 font-medium"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="admin-sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-indigo-500"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      className="text-sm whitespace-nowrap overflow-hidden"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Role Badge */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-3 mb-3 p-3 rounded-lg bg-indigo-600/10 border border-indigo-600/20"
          >
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center">
                <span className="text-[9px] text-white font-bold">{user?.name?.[0]?.toUpperCase() ?? "A"}</span>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-200">{user?.name ?? "Admin"}</p>
                <p className="text-[10px] text-indigo-400">{user?.role === "admin" ? "Admin" : user?.role ?? "Admin"}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back to platform + Sign out */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="px-3 mb-2 space-y-0.5"
          >
            <Link href="/dashboard/college">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors text-[11px] cursor-pointer">
                <LogOut className="w-3.5 h-3.5" />
                Back to Platform
              </div>
            </Link>
            <button
              onClick={async () => { try { await apiFetch("/api/auth/logout", { method: "POST" }); } catch {} clearSession(); router.push("/login"); }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-400/70 hover:text-red-400 hover:bg-red-500/10 transition-colors text-[11px] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-11 border-t border-slate-800 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </motion.aside>
  );
}
