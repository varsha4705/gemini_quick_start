"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import { Megaphone, Pin, Calendar, User, Filter, Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Announcement {
  id: number;
  title: string;
  content: string;
  author: string;
  date: string;
  category: string;
  pinned: boolean;
  priority: "urgent" | "high" | "normal";
}

const categories = ["All", "General", "Assignment", "Event"];

const priorityStyles = {
  urgent: "bg-red-50 text-red-500 border-red-200",
  high: "bg-amber-50 text-amber-600 border-amber-200",
  normal: "bg-gray-50 text-gray-500 border-gray-200",
};

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    apiFetch<Announcement[]>("/api/announcements").then(setAnnouncements).catch(console.error);
  }, []);

  const filtered = announcements.filter(
    (a) => activeFilter === "All" || a.category === activeFilter
  );

  return (
    <PageTransition>
      <div className="space-y-8 max-w-5xl mx-auto pb-12">
        {/* Header Section */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-gray-200 shadow-sm p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          {/* Decorative background blur */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-violet-500/5 rounded-full blur-[60px] translate-y-1/3 -translate-x-1/4" />

          <div className="relative z-10 flex-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100/50">
                <Megaphone className="w-5 h-5 text-indigo-600" />
              </div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">Broadcast Center</span>
            </div>
            <GlitchText text="Announcements" as="h1" className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight" />
            <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-xl leading-relaxed">
              Stay updated with the latest platform news, event schedules, and important deadlines for your coursework.
            </p>
          </div>

          <div className="relative z-10 flex-shrink-0 flex items-center gap-3 px-4 py-3 rounded-2xl bg-indigo-50/80 border border-indigo-100/50 backdrop-blur-sm self-start sm:self-auto">
            <div className="relative">
              <Bell className="w-5 h-5 text-indigo-600" />
              <div className="absolute top-0 right-0 w-2 h-2 rounded-full bg-red-500 border-2 border-indigo-50 translate-x-1 -translate-y-1" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider leading-none mb-1">Active</span>
              <span className="text-sm text-indigo-700 font-bold leading-none">
                {announcements.filter((a) => a.pinned).length} Pinned
              </span>
            </div>
          </div>
        </div>

        {/* Filters & Content Area */}
        <div className="flex flex-col gap-6">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 pb-2">
            <div className="flex items-center gap-2 px-3 py-2 mr-2 rounded-xl bg-gray-50 border border-gray-100">
              <Filter className="w-4 h-4 text-gray-400" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Filter By</span>
            </div>
            {categories.map((cat) => {
              const isActive = activeFilter === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveFilter(cat)}
                  className={`
                    relative px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 cursor-pointer overflow-hidden
                    ${isActive ? "text-indigo-700 shadow-sm" : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"}
                  `}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-filter"
                      className="absolute inset-0 bg-indigo-50 border border-indigo-100/80 rounded-xl"
                      initial={false}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Announcement List */}
          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 rounded-3xl border border-dashed border-gray-200 bg-gray-50/50">
                <Megaphone className="w-12 h-12 text-gray-300 mb-4" />
                <h3 className="text-lg font-bold text-gray-900 mb-1">No announcements found</h3>
                <p className="text-sm text-gray-500 text-center max-w-sm">We couldn't find any announcements matching the selected filter category.</p>
              </div>
            ) : (
              filtered.map((ann, i) => (
                <motion.div
                  key={ann.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4, ease: "easeOut" }}
                  className={`
                    group relative bg-white rounded-3xl border p-6 sm:p-8 transition-all duration-300
                    ${ann.pinned
                      ? "border-indigo-200/60 shadow-md shadow-indigo-100/50 hover:shadow-lg hover:shadow-indigo-100"
                      : "border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-100"
                    }
                  `}
                >
                  {/* Decorative Pinned Indicator */}
                  {ann.pinned && (
                    <div className="absolute top-0 right-8 px-4 pl-3 py-1.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-[10px] font-bold tracking-widest rounded-b-lg shadow-sm flex items-center gap-1.5 flex-row-reverse">
                      <Pin className="w-3 h-3 fill-white/20" /> PINNED
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                    {/* Icon container */}
                    <div className={`hidden sm:flex flex-shrink-0 w-14 h-14 rounded-2xl items-center justify-center transition-colors duration-300 ${ann.pinned ? "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 group-hover:scale-105" : "bg-gray-50 text-gray-500 group-hover:bg-gray-100 group-hover:text-gray-700"
                      }`}>
                      {ann.pinned ? <Megaphone className="w-6 h-6" /> : <Bell className="w-6 h-6" />}
                    </div>

                    <div className="flex-1">
                      {/* Meta information row */}
                      <div className="flex items-center gap-3 mb-3 flex-wrap">
                        <span className={`text-[11px] font-bold px-3 py-1 rounded-lg border flex items-center gap-1.5 ${priorityStyles[ann.priority]}`}>
                          {ann.priority === "urgent" && <Bell className="w-3 h-3" />}
                          {ann.priority === "high" && <Megaphone className="w-3 h-3" />}
                          {ann.category}
                        </span>

                        <div className="h-1 w-1 rounded-full bg-gray-300" />

                        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {ann.date}
                        </div>
                      </div>

                      {/* Content */}
                      <h3 className={`text-xl font-bold mb-3 transition-colors ${ann.pinned ? "text-indigo-950" : "text-gray-900 group-hover:text-indigo-900"}`}>
                        {ann.title}
                      </h3>

                      <p className="text-sm text-gray-600 leading-relaxed mb-6 max-w-3xl">
                        {ann.content}
                      </p>

                      {/* Footer */}
                      <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-100 to-indigo-50 flex items-center justify-center border border-indigo-200">
                          <User className="w-3 h-3 text-indigo-600" />
                        </div>
                        <span className="text-xs font-semibold text-gray-700">{ann.author}</span>
                        <span className="text-[10px] text-gray-400 uppercase tracking-wider">Posted by</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
