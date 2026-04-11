"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Trophy,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
} from "lucide-react";
import { getUser, clearSession } from "@/lib/auth";
import { apiFetch } from "@/lib/api";

const navItems = [
  { label: "Overview",    href: "/dashboard/staff",            icon: LayoutDashboard, exact: true },
  { label: "Students",    href: "/dashboard/staff/students",   icon: Users },
  { label: "Leaderboard", href: "/dashboard/staff/leaderboard",icon: Trophy },
  { label: "Analytics",   href: "/dashboard/staff/analytics",  icon: BarChart2 },
];

export default function StaffSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const user = getUser();

  const isActive = (item: typeof navItems[0]) => {
    if (item.exact) return pathname === item.href;
    return pathname.startsWith(item.href);
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="fixed left-0 top-0 h-screen z-40 flex flex-col bg-teal-950 border-r border-teal-900"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-teal-900">
        <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden"
            >
              <h1 className="text-sm font-bold tracking-tight text-white">Staff Portal</h1>
              <p className="text-[10px] text-teal-400 -mt-0.5">Moddik Educator Hub</p>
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
                    ? "bg-teal-600/20 text-teal-400 font-medium"
                    : "text-teal-400/70 hover:text-teal-100 hover:bg-teal-900"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="staff-sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-teal-500"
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

      {/* Staff Badge */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-3 mb-3 p-3 rounded-lg bg-teal-600/10 border border-teal-600/20"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-teal-600 flex items-center justify-center">
                <span className="text-[9px] text-white font-bold">{user?.name?.[0]?.toUpperCase() ?? "S"}</span>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-teal-100">{user?.name ?? "Staff"}</p>
                <p className="text-[10px] text-teal-400">{user?.role === "staff" ? "Staff" : user?.role ?? "Staff"}</p>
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
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-teal-500 hover:text-teal-300 hover:bg-teal-900 transition-colors text-[11px] cursor-pointer">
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
        className="flex items-center justify-center h-11 border-t border-teal-900 text-teal-500 hover:text-teal-300 transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </motion.aside>
  );
}
