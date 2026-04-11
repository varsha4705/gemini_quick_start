"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import NeonButton from "@/components/ui/NeonButton";
import {
  HelpCircle, Clock, Star, Lock, ArrowRight, Trophy,
  CheckCircle2, BarChart3, Target, BookOpen, Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Quiz {
  id: string;
  title: string;
  questions: number;
  duration: string;
  difficulty: "Easy" | "Medium" | "Hard";
  status: "completed" | "available" | "locked";
  score: number | null;
  attempts: number;
  bestTime: string | null;
}

const difficultyConfig = {
  Easy: { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-500" },
  Medium: { color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", dot: "bg-amber-500" },
  Hard: { color: "text-red-500", bg: "bg-red-50", border: "border-red-200", dot: "bg-red-500" },
};

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);

  useEffect(() => {
    apiFetch<Quiz[]>("/api/quizzes").then(setQuizzes).catch(console.error);
  }, []);

  const completed = quizzes.filter((q) => q.status === "completed");
  const avgScore = completed.length
    ? Math.round(completed.reduce((s, q) => s + (q.score ?? 0), 0) / completed.length)
    : 0;
  const totalXpEarned = completed.reduce((acc, q) => acc + Math.round(((q.score ?? 0) / 100) * (q.questions * 10)), 0);

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <HelpCircle className="w-4 h-4 text-primary" />
              <span className="text-xs text-gray-500 uppercase tracking-widest">Assessment Center</span>
            </div>
            <GlitchText text="Knowledge Check" as="h1" className="text-2xl font-bold text-gray-900" />
            <p className="text-sm text-gray-500 mt-1">Test your understanding across all courses</p>
          </div>

          <Link href="/dashboard/college/leaderboard">
            <NeonButton variant="secondary" size="sm">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> Leaderboard
              </span>
            </NeonButton>
          </Link>
        </div>

        {/* Stats Bar */}
        {quizzes.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Avg Score", value: `${avgScore}%`, icon: Target, color: "text-primary" },
              { label: "Completed", value: `${completed.length}/${quizzes.length}`, icon: CheckCircle2, color: "text-emerald-600" },
              { label: "Total Quizzes", value: quizzes.length.toString(), icon: BookOpen, color: "text-blue-600" },
              { label: "XP Earned", value: totalXpEarned.toLocaleString(), icon: Zap, color: "text-amber-600" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{stat.value}</p>
                    <p className="text-[10px] text-gray-500">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quiz Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {quizzes.map((quiz, i) => {
            const isLocked = quiz.status === "locked";
            const isCompleted = quiz.status === "completed";
            const diff = difficultyConfig[quiz.difficulty];

            return (
              <motion.div
                key={quiz.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={!isLocked ? { y: -3 } : undefined}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${
                  isLocked
                    ? "border-gray-100 opacity-50"
                    : isCompleted
                      ? "border-gray-200 hover:shadow-md"
                      : "border-gray-200 hover:shadow-md hover:border-primary/20"
                }`}
              >
                {/* Card Header */}
                <div className="px-5 pt-5 pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${diff.dot}`} />
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${diff.color}`}>
                        {quiz.difficulty}
                      </span>
                    </div>
                    {isCompleted && quiz.score !== null && (
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        quiz.score >= 80
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                          : quiz.score >= 50
                            ? "bg-amber-50 text-amber-600 border border-amber-200"
                            : "bg-red-50 text-red-500 border border-red-200"
                      }`}>
                        <Star className="w-3 h-3" />
                        {quiz.score}%
                      </div>
                    )}
                    {isLocked && <Lock className="w-4 h-4 text-gray-300" />}
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 mb-1 leading-tight">{quiz.title}</h3>

                  <div className="flex items-center gap-3 text-[10px] text-gray-400 mt-2">
                    <span className="flex items-center gap-1">
                      <HelpCircle className="w-3 h-3" />
                      {quiz.questions} questions
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {quiz.duration}
                    </span>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100">
                  {isCompleted ? (
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] text-gray-500">
                        {quiz.attempts} attempt{quiz.attempts > 1 ? "s" : ""}
                        {quiz.bestTime && (
                          <>
                            <span className="mx-1">/</span>
                            Best: {quiz.bestTime}
                          </>
                        )}
                      </div>
                      <Link href={`/dashboard/college/quiz/${quiz.id}`}>
                        <button className="text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer flex items-center gap-1">
                          Retry <ArrowRight className="w-3 h-3" />
                        </button>
                      </Link>
                    </div>
                  ) : !isLocked ? (
                    <Link href={`/dashboard/college/quiz/${quiz.id}`}>
                      <NeonButton variant="primary" size="sm" className="w-full">
                        <span className="flex items-center justify-center gap-2 text-[11px]">
                          Start Quiz <ArrowRight className="w-3 h-3" />
                        </span>
                      </NeonButton>
                    </Link>
                  ) : (
                    <p className="text-[10px] text-gray-400 text-center">Complete previous quizzes to unlock</p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
