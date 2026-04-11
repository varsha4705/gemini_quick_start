"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  HelpCircle,
  Megaphone,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  User,
  Globe,
  Trophy,
  X,
} from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";

const navItems = [
  { label: "Dashboard", href: "/dashboard/college", icon: LayoutDashboard },
  { label: "Learn", href: "/dashboard/college/learn", icon: BookOpen },
  { label: "Workspace", href: "/dashboard/college/workspace", icon: Code2 },
  { label: "Quiz", href: "/dashboard/college/quiz", icon: HelpCircle },
  { label: "Leaderboard", href: "/dashboard/college/leaderboard", icon: Trophy },
  { label: "Announcements", href: "/dashboard/college/announcements", icon: Megaphone },
  { label: "Chat", href: "/dashboard/college/chat", icon: MessageCircle },
  { label: "Network", href: "/dashboard/college/network", icon: Globe },
  { label: "Profile", href: "/dashboard/college/profile", icon: User },
];

export default function Sidebar() {
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard/college") return pathname === href;
    return pathname.startsWith(href);
  };

  // Auto-collapse on tablet (md), auto-expand on desktop (lg+)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        // Desktop: restore to expanded by default (only if not manually set)
        setCollapsed(false);
      } else if (window.innerWidth >= 768) {
        // Tablet: force icon-only
        setCollapsed(true);
      }
    };
    handleResize(); // run on mount
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [setCollapsed]);

  // Close mobile drawer on navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  // On mobile: always show labels. On desktop/tablet: depends on collapsed.
  const showLabels = !collapsed || mobileOpen;

  return (
    <>
      {/* ── Mobile backdrop ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar panel ── */}
      {/* Mobile: slides in/out as drawer (translate)
          Tablet (md): always visible, icon-only (72px), no collapse toggle
          Desktop (lg): always visible, full (256px) or collapsed (72px) */}
      <motion.aside
        // Width: mobile drawer always full (256px), desktop follows collapsed state
        animate={{ width: showLabels ? 256 : 72 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className={[
          "fixed left-0 top-0 h-screen z-50 flex flex-col bg-white border-r border-gray-100 shadow-sm",
          "transition-transform duration-300 ease-in-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:translate-x-0",
        ].join(" ")}
      >
        {/* ── Logo ── */}
        <div className="flex items-center justify-between gap-3 px-4 h-16 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div className="w-9 h-9 flex items-center justify-center flex-shrink-0 rounded-lg bg-white overflow-hidden">
              <Image
                src="/logo_vleasy.jpg"
                alt="VL-EASY Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <AnimatePresence>
              {showLabels && (
                <motion.div
                  key="logo-text"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.15 }}
                  className="overflow-hidden flex-shrink-0"
                >
                  <h1 className="text-lg font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 uppercase whitespace-nowrap">
                    VL-EASY
                  </h1>
                  <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase mt-[-2px] whitespace-nowrap">
                    FPGA Platform
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Close button — mobile only */}
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 text-gray-500 hover:bg-gray-100 rounded-md flex-shrink-0"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ x: 2 }}
                  title={!showLabels ? item.label : undefined}
                  className={[
                    "relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 cursor-pointer",
                    active
                      ? "bg-primary/5 text-primary font-medium"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-50",
                    !showLabels ? "justify-center px-0" : "",
                  ].join(" ")}
                >
                  {active && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-primary"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                    />
                  )}
                  <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                  <AnimatePresence>
                    {showLabels && (
                      <motion.span
                        key="label"
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.15 }}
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

        {/* ── Collapse toggle — desktop (lg+) only ── */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center h-11 border-t border-gray-100 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </motion.aside>
    </>
  );
}
