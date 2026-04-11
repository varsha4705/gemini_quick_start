"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Bell,
  Command,
  ChevronDown,
  LogOut,
  Loader2,
  Menu,
} from "lucide-react";
import { getUser, clearSession } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { useSidebar } from "@/context/SidebarContext";

interface UserProfile {
  name: string;
  email: string;
  role: string;
  collegeName: string | null;
  xp: number;
}

interface Notification {
  id: string;
  text: string;
  time: string;
  unread: boolean;
  link?: string;
}

export default function Topbar() {
  const router = useRouter();
  const pathname = usePathname();
  const isLearnPage = pathname?.startsWith("/dashboard/college/learn");
  const { setMobileOpen } = useSidebar();
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [authUser, setAuthUser] = useState<ReturnType<typeof getUser>>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {}
    clearSession();
    router.push("/login");
  }, [router]);

  useEffect(() => {
    setAuthUser(getUser());
    apiFetch<UserProfile>("/api/user/profile").then(setProfile).catch(console.error);
    apiFetch<Notification[]>("/api/notifications").then(setNotifications).catch(console.error);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      setIsSearching(true);
      apiFetch<{ courses: any[] }>(`/api/search?q=${encodeURIComponent(searchQuery)}`)
        .then(data => setSearchResults(data.courses || []))
        .catch(console.error)
        .finally(() => setIsSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const displayName = profile?.name ?? authUser?.name ?? "";
  const initials = displayName
    ? displayName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()
    : "";
  const xp = profile?.xp ?? 0;
  const collegeName = profile?.collegeName;
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 bg-white border-b border-gray-200">
      {/* Hamburger — mobile only */}
      <button
        className="md:hidden p-2 mr-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Search Bar — only on learn page, hidden on xs screens */}
      <div className="relative flex-1 max-w-md hidden sm:block">
        {isLearnPage && (
          <div className="relative">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${searchFocused ? "border-primary ring-2 ring-primary/10" : "border-gray-200 bg-gray-50"
              }`}>
              <Search className="w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses, projects..."
                className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
              />
              {isSearching ? (
                <Loader2 className="w-3 h-3 text-gray-400 animate-spin" />
              ) : (
                <div className="flex items-center gap-1 text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                  <Command className="w-3 h-3" />K
                </div>
              )}
            </div>

            <AnimatePresence>
              {searchFocused && (searchQuery.trim().length > 0) && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute top-12 left-0 right-0 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden z-50 flex flex-col"
                >
                  <div className="p-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Courses</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {searchResults.length === 0 && !isSearching ? (
                      <div className="px-3 py-6 text-center text-xs text-gray-400">
                        No results found for &quot;{searchQuery}&quot;
                      </div>
                    ) : (
                      searchResults.map((course) => (
                        <button
                          key={course.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            router.push(`/dashboard/college/learn/${course.id}`);
                            setSearchFocused(false);
                            setSearchQuery("");
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 cursor-pointer"
                        >
                          <p className="text-sm font-medium text-gray-900">{course.title}</p>
                          <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{course.description}</p>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* College Badge */}
        {collegeName && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-100">
            <div className="w-2 h-2 rounded-full bg-accent" />
            <span className="text-xs font-medium text-accent">{collegeName}</span>
          </div>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
            className="relative p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5 text-gray-500" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full" />
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                className="absolute right-0 top-12 w-80 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden z-50"
              >
                <div className="p-3 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-gray-400">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="px-3 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 cursor-pointer"
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.link) router.push(n.link);
                        }}
                      >
                        <div className="flex items-start gap-2">
                          {n.unread && <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />}
                          <div>
                            <p className="text-xs text-gray-700">{n.text}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{n.time}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-white">
              {initials}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-medium text-gray-900">{displayName}</p>
              <p className="text-[10px] text-gray-400">{xp.toLocaleString()} XP</p>
            </div>
            <ChevronDown className="w-3 h-3 text-gray-400 hidden md:block" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                className="absolute right-0 top-12 w-48 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden z-50"
              >
                {[
                  { icon: LogOut, label: "Sign out", onClick: handleLogout },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={item.onClick}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs transition-colors cursor-pointer ${item.label === "Sign out"
                      ? "text-red-500 hover:text-red-600 hover:bg-red-50"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                      }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
