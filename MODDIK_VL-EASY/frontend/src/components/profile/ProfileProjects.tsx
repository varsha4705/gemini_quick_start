"use client";

import { motion } from "framer-motion";
import { Pin, PinOff, Folder, Star, Clock, CheckCircle2, type LucideIcon } from "lucide-react";

interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  xp: number;
  badge?: string;
  pinned: boolean;
  createdAt: string;
}

interface ProfileProjectsProps {
  projects: Project[];
  isOwnProfile?: boolean;
  onTogglePin?: (projectId: string) => void;
}

const STATUS_CONFIG: Record<string, { label: string; icon: LucideIcon; color: string; bg: string }> = {
  completed: { label: "Completed", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
  "in-progress": { label: "In Progress", icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
  starred: { label: "Starred", icon: Star, color: "text-amber-600", bg: "bg-amber-50" },
};

export default function ProfileProjects({ projects, isOwnProfile, onTogglePin }: ProfileProjectsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Folder className="w-4 h-4 text-indigo-500" />
          Projects
        </h3>
        <span className="text-xs text-gray-400 font-medium">{projects.length} total</span>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-8 text-sm text-gray-400">
          <Folder className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          No projects yet — start building!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {projects.map((project, i) => {
            const status = STATUS_CONFIG[project.status] ?? STATUS_CONFIG["in-progress"];
            const StatusIcon = status.icon;
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                whileHover={{ y: -2 }}
                className={`relative p-4 rounded-xl border transition-all ${
                  project.pinned
                    ? "border-indigo-200 bg-indigo-50/30 shadow-sm"
                    : "border-gray-100 hover:border-gray-200 hover:shadow-sm"
                }`}
              >
                {/* Pin badge */}
                {project.pinned && (
                  <div className="absolute top-2 right-2">
                    <Pin className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                )}

                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-sm font-semibold text-gray-900 leading-tight">{project.title}</h4>
                  {isOwnProfile && onTogglePin && (
                    <button
                      onClick={() => onTogglePin(project.id)}
                      className="text-gray-400 hover:text-indigo-600 transition-colors flex-shrink-0 cursor-pointer"
                      title={project.pinned ? "Unpin" : "Pin to profile"}
                    >
                      {project.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {project.description && (
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2">{project.description}</p>
                )}

                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full ${status.bg} ${status.color}`}>
                    <StatusIcon className="w-3 h-3" />
                    {status.label}
                  </div>
                  <div className="flex items-center gap-2">
                    {project.badge && <span className="text-sm">{project.badge}</span>}
                    {project.xp > 0 && (
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        +{project.xp} XP
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
