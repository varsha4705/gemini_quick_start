"use client";

import { useEffect, useState } from "react";
import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import CourseCard from "@/components/learn/CourseCard";
import { BookOpen, Search, Filter } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Course {
  id: string;
  title: string;
  description: string;
  module_count: number;
  modules: number;
  completedModules: number;
  duration: string;
  students: number;
  image: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  locked: boolean;
}

interface ProgressData {
  completed_modules: Record<string, { completed_at: string; xp_earned: number }>;
}

const filters = ["All", "Beginner", "Intermediate", "Advanced"];

export default function LearnPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");


  useEffect(() => {
    Promise.all([
      apiFetch<any[]>("/api/courses"),
      apiFetch<ProgressData>("/api/progress"),
    ])
      .then(([coursesData, progress]) => {
        const completed = progress.completed_modules ?? {};

        // Count completed modules per course
        const courseCompletions: Record<string, number> = {};
        for (const key of Object.keys(completed)) {
          const courseId = key.split("__")[0];
          courseCompletions[courseId] = (courseCompletions[courseId] ?? 0) + 1;
        }

        // Build course list with real progress and unlock logic
        const mapped = coursesData.map((c, i) => {
          const totalModules = c.module_count ?? 0;
          const completedModules = courseCompletions[c.id] ?? 0;

          // First course always unlocked; subsequent courses unlock when previous is fully completed
          let locked = false;
          if (i > 0) {
            const prevCourse = coursesData[i - 1];
            const prevTotal = prevCourse.module_count ?? 0;
            const prevCompleted = courseCompletions[prevCourse.id] ?? 0;
            locked = prevCompleted < prevTotal;
          }

          return {
            ...c,
            modules: totalModules,
            completedModules,
            locked,
          };
        });

        setCourses(mapped);
      })
      .catch(console.error);
  }, []);

  const filtered = courses.filter((c) => {
    const matchesFilter = activeFilter === "All" || c.level === activeFilter;
    return matchesFilter;
  });

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-4 h-4 text-primary" />
              <span className="text-xs text-gray-400 uppercase tracking-widest">Courses</span>
            </div>
            <GlitchText text="Learning Modules" as="h1" className="text-2xl font-bold text-gray-900" />
            <p className="text-sm text-gray-500 mt-1">Master FPGA design from fundamentals to advanced RTL</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${activeFilter === f ? "bg-primary text-white" : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((course, i) => (
            <CourseCard key={course.id} {...course} index={i} />
          ))}
        </div>

        {filtered.length === 0 && courses.length > 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-400">No courses match your search.</p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
