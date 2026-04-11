"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import PageTransition from "@/components/ui/PageTransition";
import NeonButton from "@/components/ui/NeonButton";
import { ArrowLeft, CheckCircle2, Lock, Play, Clock, Award, Wrench } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ModuleWithStatus {
  moduleId: string;
  title: string;
  duration: string;
  xp: number;
  order: number;
  hasPractice: boolean;
  status: "completed" | "active" | "locked";
}

interface CourseProgress {
  completedCount: number;
  totalCount: number;
  modules: ModuleWithStatus[];
}

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  level: string;
  duration: string;
  module_count: number;
}

const statusConfig = {
  completed: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
  active: { icon: Play, color: "text-primary", bg: "bg-primary/5", border: "border-primary/20" },
  locked: { icon: Lock, color: "text-gray-400", bg: "bg-gray-50", border: "border-gray-200" },
};

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    Promise.all([
      apiFetch<CourseDetail>(`/api/courses/${courseId}`),
      apiFetch<CourseProgress>(`/api/progress/${courseId}`),
    ])
      .then(([c, p]) => {
        setCourse(c);
        setProgress(p);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) {
    return (
      <PageTransition>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </PageTransition>
    );
  }

  if (!course || !progress) {
    return (
      <PageTransition>
        <div className="text-center py-20 text-gray-400">Course not found</div>
      </PageTransition>
    );
  }

  const { completedCount, totalCount, modules } = progress;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const totalXp = modules.reduce((sum, m) => sum + (m.xp || 0), 0);

  return (
    <PageTransition>
      <div className="space-y-6 max-w-4xl">
        {/* Back button */}
        <Link href="/dashboard/college/learn" className="inline-flex items-center gap-2 text-xs text-gray-500 hover:text-primary transition-colors">
          <ArrowLeft className="w-3 h-3" />
          Back to Courses
        </Link>

        {/* Course Header */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className="text-[10px] font-bold tracking-widest text-accent uppercase">{course.level}</span>
              <h1 className="text-xl font-bold text-gray-900 mt-1">{course.title}</h1>
              <p className="text-sm text-gray-500 mt-1">{course.description}</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
              <Award className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-primary">{totalXp.toLocaleString()} XP Total</span>
            </div>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-500">{completedCount}/{totalCount} modules completed</span>
                <span className="text-primary font-bold">{progressPercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                />
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Clock className="w-3 h-3" />
              <span>~{course.duration}</span>
            </div>
          </div>
        </div>

        {/* Module List */}
        <div className="space-y-2">
          {modules.map((mod, i) => {
            const config = statusConfig[mod.status];
            const isLocked = mod.status === "locked";

            return (
              <motion.div
                key={mod.moduleId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                {isLocked ? (
                  <div className={`flex items-center gap-4 p-4 rounded-xl border ${config.border} ${config.bg} opacity-50`}>
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-400">{mod.title}</h4>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" />{mod.duration}</span>
                        <span className="text-[10px] text-gray-400">+{mod.xp} XP</span>
                      </div>
                    </div>
                    <Lock className="w-4 h-4 text-gray-300" />
                  </div>
                ) : (
                  <Link href={`/dashboard/college/learn/${courseId}/${mod.moduleId}`}>
                    <motion.div
                      whileHover={{ x: 4 }}
                      className={`flex items-center gap-4 p-4 rounded-xl border ${config.border} ${config.bg} cursor-pointer hover:shadow-sm transition-all`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${mod.status === "completed" ? "bg-emerald-100 text-emerald-600" : "bg-primary/10 text-primary"
                        }`}>
                        {mod.status === "completed" ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                      </div>
                      <div className="flex-1">
                        <h4 className={`text-sm font-medium ${config.color}`}>{mod.title}</h4>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" />{mod.duration}</span>
                          <span className="text-[10px] text-accent">+{mod.xp} XP</span>
                          {mod.hasPractice && (
                            <span className="text-[10px] text-primary font-medium flex items-center gap-1"><Wrench className="w-3 h-3" />Practice</span>
                          )}
                        </div>
                      </div>
                      {mod.status === "active" && (
                        <NeonButton variant="primary" size="sm">
                          <span className="flex items-center gap-1">
                            <Play className="w-3 h-3" /> Continue
                          </span>
                        </NeonButton>
                      )}
                    </motion.div>
                  </Link>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
