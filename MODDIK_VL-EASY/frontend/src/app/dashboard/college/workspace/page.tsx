"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import NeonButton from "@/components/ui/NeonButton";
import { Code2, Plus, Clock, CheckCircle2, Play, Cpu, FolderOpen, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import BoardGuide from "@/components/workspace/BoardGuide";

interface WorkspaceProject {
  id: string;
  title: string;
  board: string;
  language: string;
  lastEdited: string;
  status: "completed" | "in-progress" | "finished";
  files: number;
}

export default function WorkspacePage() {
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiFetch<WorkspaceProject[]>("/api/workspace/projects")
      .then(setProjects)
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, []);

  const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      return;
    }

    setDeletingId(id);
    try {
      await apiFetch(`/api/workspace/projects/${id}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Failed to delete project:", err);
      alert("Failed to delete project. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Code2 className="w-4 h-4 text-primary" />
              <span className="text-xs text-gray-500 uppercase tracking-widest">RTL Workspace</span>
            </div>
            <GlitchText text="Your Projects" as="h1" className="text-2xl font-bold text-gray-900" />
            <p className="text-sm text-gray-500 mt-1">Design, simulate, and deploy on virtual FPGA boards</p>
          </div>

        </div>

        {/* Board Guide — shown when user has no projects */}
        {loaded && projects.length === 0 && <BoardGuide />}

        {/* Project List */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pt-8">
          {projects.map((project, i) => (
            <Link key={project.id} href={`/dashboard/college/workspace/${project.id}`} className="block">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ scale: 1.02, y: -4 }}
                className="relative bg-gray-50 rounded-2xl border border-gray-200 shadow-sm px-6 pb-6 pt-12 cursor-pointer group hover:shadow-md transition-all flex flex-col items-center text-center h-full"
              >
                {/* Overlapping top icon */}
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-red-500 border-4 border-white flex items-center justify-center shadow-md">
                  <span className="text-white text-xl font-bold">{i + 1}</span>
                </div>

                {/* Delete button (positioned at top right) */}
                <button
                  onClick={(e) => handleDeleteProject(e, project.id)}
                  disabled={deletingId === project.id}
                  className="absolute top-3 right-3 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50 z-10"
                  title="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <h3 className="text-base font-bold text-gray-800 mb-2 group-hover:text-primary transition-colors">
                  {project.title}
                </h3>

                <div className="w-8 h-1 bg-red-400 rounded-full mb-6"></div>

                <div className="w-full space-y-3 mb-6 flex-1 text-left">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" />
                    <span className="text-sm text-gray-600">Language: {project.language} on {project.board}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" />
                    <span className="text-sm text-gray-600">Contains <FolderOpen className="w-3 h-3 inline mx-0.5" />{project.files} files</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" />
                    <span className="text-sm text-gray-600">
                      Status: <span className={project.status === "finished" ? "text-emerald-600 font-medium" : project.status === "completed" ? "text-emerald-600 font-medium" : "text-blue-600 font-medium"}>
                        {project.status === "finished" ? "Finished" : project.status === "completed" ? "Completed" : "In Progress"}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-500 mt-0.5 shrink-0" />
                    <span className="text-sm text-gray-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Last edited {project.lastEdited}
                    </span>
                  </div>
                </div>

                <div className="mt-auto font-bold text-sm text-purple-900 flex items-center justify-center gap-1 transition-colors">
                  {project.status === "in-progress" ? "Resume" : project.status === "finished" ? "View" : "Open"} <span className="text-[10px]">▼</span>
                </div>
              </motion.div>
            </Link>
          ))}

          {/* New Project Card */}
          <Link href="/dashboard/college/workspace/setup" className="block">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: projects.length * 0.1 }}
              whileHover={{ scale: 1.02, y: -4 }}
              className="rounded-2xl border-2 border-dashed border-gray-200 p-5 cursor-pointer flex flex-col items-center justify-center h-full min-h-[260px] hover:border-primary/30 hover:bg-primary/5 transition-all text-gray-400 hover:text-primary"
            >
              <Plus className="w-10 h-10 mb-3" />
              <span className="text-sm font-medium">Create New Project</span>
            </motion.div>
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
