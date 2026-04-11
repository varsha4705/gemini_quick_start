"use client";

import { motion } from "framer-motion";
import { BookOpen, Clock, Users, ChevronRight, CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";

interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  modules: number;
  completedModules: number;
  duration: string;
  students: number;
  image: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  index: number;
  locked?: boolean;
}

const levelColors = {
  Beginner: "text-emerald-600 bg-emerald-50 border-emerald-200",
  Intermediate: "text-primary bg-primary/5 border-blue-200",
  Advanced: "text-accent bg-violet-50 border-violet-200",
};

export default function CourseCard({ id, title, description, modules, completedModules, duration, students, level, index, locked }: CourseCardProps) {
  const progress = Math.round((completedModules / modules) * 100);
  const isComplete = completedModules === modules;

  const cardContent = (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      whileHover={!locked ? { scale: 1.02, y: -4 } : {}}
      className={`bg-white rounded-2xl border ${locked ? "border-gray-200 opacity-60 cursor-not-allowed" : "border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow group"
        } overflow-hidden`}
    >
      {/* Image placeholder */}
      <div className="h-36 bg-gradient-to-br from-blue-50 to-violet-50 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            className={`w-24 h-24 rounded-full border border-blue-200 ${locked ? "opacity-50" : ""}`}
          />
          <BookOpen className={`absolute w-8 h-8 ${locked ? "text-gray-400" : "text-primary/40"}`} />
        </div>

        {locked && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] z-10 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center">
              <Lock className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        )}

        {!locked && isComplete && (
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span className="text-[10px] font-bold text-emerald-600">COMPLETE</span>
          </div>
        )}
        <div className={`absolute top-3 left-3 text-[10px] font-bold px-2 py-1 rounded-full border ${levelColors[level]}`}>
          {level}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className={`text-sm font-bold mb-1 transition-colors ${locked ? "text-gray-600" : "text-gray-900 group-hover:text-primary"}`}>
          {title}
        </h3>
        <p className="text-[11px] text-gray-500 mb-3 line-clamp-2">{description}</p>

        {/* Progress */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-[10px] mb-1">
            <span className="text-gray-500">{completedModules}/{modules} modules</span>
            {!locked && <span className="text-primary font-medium">{progress}%</span>}
          </div>
          <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: locked ? 0 : `${progress}%` }}
              transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
              className={`h-full rounded-full ${locked ? "bg-gray-300" : "bg-gradient-to-r from-blue-500 to-violet-500"}`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-[10px] text-gray-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{duration}</span>
            <span className="flex items-center gap-1"><Users className="w-3 h-3" />{students}</span>
          </div>
          {!locked && <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all" />}
        </div>
      </div>
    </motion.div>
  );

  if (locked) {
    return cardContent;
  }

  return (
    <Link href={`/dashboard/college/learn/${id}`}>
      {cardContent}
    </Link>
  );
}
