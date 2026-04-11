"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Lock, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface Project {
  id: string;
  title: string;
  description: string;
  status: "completed" | "in-progress" | "locked";
  xp: number;
  badge: string | null;
}

const statusConfig = {
  completed: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100", label: "Completed" },
  "in-progress": { icon: Clock, color: "text-primary", bg: "bg-blue-50", border: "border-blue-100", label: "In Progress" },
  locked: { icon: Lock, color: "text-gray-400", bg: "bg-gray-50", border: "border-gray-100", label: "Locked" },
};

export default function ProjectGrid() {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    apiFetch<Project[]>("/api/user/projects").then(setProjects).catch(console.error);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Project Library</h3>
          <p className="text-[11px] text-gray-500">Your missions and achievements</p>
        </div>
        <Link href="/dashboard/college/workspace" className="text-xs text-primary hover:text-primary-dark flex items-center gap-1">
          View all <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {projects.map((project, i) => {
          const config = statusConfig[project.status];
          const StatusIcon = config.icon;
          const isLocked = project.status === "locked";

          return (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.06 }}
              className={`relative rounded-lg p-4 border transition-all duration-200 ${isLocked ? "bg-gray-50 border-gray-100 opacity-60" : "bg-white border-gray-200 hover:border-primary/30 hover:shadow-sm cursor-pointer"}`}
            >
              {project.badge && (
                <div className="absolute top-3 right-3 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-100">
                  {project.badge}
                </div>
              )}
              <div className="flex items-center gap-2 mb-2">
                <div className={`p-1.5 rounded-md ${config.bg}`}>
                  <StatusIcon className={`w-3.5 h-3.5 ${config.color}`} />
                </div>
                <span className={`text-[10px] font-medium ${config.color}`}>{config.label}</span>
              </div>
              <h4 className="text-sm font-semibold text-gray-900 mb-1">{project.title}</h4>
              <p className="text-[11px] text-gray-500 mb-3">{project.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-accent font-medium">+{project.xp} XP</span>
                {project.status === "in-progress" && (
                  <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div className="w-3/5 h-full rounded-full bg-gradient-to-r from-primary to-accent" />
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
