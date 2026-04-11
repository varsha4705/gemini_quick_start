"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import PageTransition from "@/components/ui/PageTransition";
import NeonButton from "@/components/ui/NeonButton";
import { ArrowLeft, ArrowRight, Clock, CheckCircle2, XCircle, Trophy, RotateCcw, Zap } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Question {
  id: number;
  text: string;
  options: string[];
}

interface ReviewItem {
  correct_index: number;
  explanation: string;
  user_answer: number | null;
}

interface SubmitResult {
  correct: number;
  total: number;
  score: number;
  xpEarned: number;
  review: ReviewItem[];
}

export default function QuizTakePage() {
  const { quizId } = useParams();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    apiFetch<Question[]>(`/api/quizzes/${quizId}/questions`)
      .then((qs) => {
        setQuestions(qs);
        setAnswers(Array(qs.length).fill(null));
      })
      .catch(console.error);
  }, [quizId]);

  // Timer
  useEffect(() => {
    if (questions.length > 0 && !submitted) {
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [questions.length, submitted]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (optionIdx: number) => {
    if (submitted) return;
    const newAnswers = [...answers];
    newAnswers[currentQ] = optionIdx;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      const res = await apiFetch<SubmitResult>(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers, timeTaken: formatTime(elapsed) }),
      });
      setResult(res);
      setSubmitted(true);
    } catch {
      alert("Failed to submit quiz. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const q = questions[currentQ];
  const review = result?.review?.[currentQ];

  if (!q) {
    return (
      <PageTransition>
        <div className="max-w-3xl mx-auto flex items-center justify-center h-64">
          <p className="text-sm text-gray-400">Loading quiz…</p>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/college/quiz" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ArrowLeft className="w-4 h-4 text-gray-500" />
            </Link>
            <div>
              <h1 className="text-sm font-bold text-gray-900 capitalize">{String(quizId).replace(/-/g, " ")} Quiz</h1>
              <span className="text-[10px] text-gray-500">{questions.length} questions</span>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-xs font-mono font-bold text-amber-600">{formatTime(elapsed)}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <motion.div
              animate={{ width: `${((currentQ + 1) / questions.length) * 100}%` }}
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
            />
          </div>
          <span className="text-[10px] text-gray-500 font-mono">{currentQ + 1}/{questions.length}</span>
        </div>

        {/* Question Navigation */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {questions.map((_, i) => {
            const r = result?.review?.[i];
            return (
              <button
                key={i}
                onClick={() => setCurrentQ(i)}
                className={`w-8 h-8 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  i === currentQ
                    ? "bg-primary/10 text-primary border border-primary/30"
                    : submitted && r
                      ? r.user_answer === r.correct_index
                        ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                        : r.user_answer !== null
                          ? "bg-red-50 text-red-400 border border-red-200"
                          : "bg-gray-50 text-gray-400 border border-gray-200"
                      : answers[i] !== null
                        ? "bg-accent/10 text-accent border border-accent/20"
                        : "bg-gray-50 text-gray-400 border border-gray-200"
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
          >
            <div className="mb-5">
              <span className="text-[10px] text-primary uppercase tracking-widest">Question {currentQ + 1}</span>
              <h2 className="text-base font-semibold text-gray-900 mt-1">{q.text}</h2>
            </div>

            <div className="space-y-2">
              {q.options.map((option, i) => {
                const isSelected = answers[currentQ] === i;
                const isCorrect = submitted && review && i === review.correct_index;
                const isWrong = submitted && review && isSelected && i !== review.correct_index;

                return (
                  <motion.button
                    key={i}
                    whileHover={!submitted ? { x: 4 } : undefined}
                    whileTap={!submitted ? { scale: 0.98 } : undefined}
                    onClick={() => handleAnswer(i)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isCorrect ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                        : isWrong ? "bg-red-50 border-red-300 text-red-500"
                        : isSelected ? "bg-primary/5 border-primary/30 text-primary"
                        : "bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      isSelected || isCorrect
                        ? isCorrect ? "bg-emerald-100" : isWrong ? "bg-red-100" : "bg-primary/10"
                        : "bg-white border border-gray-200"
                    }`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-sm">{option}</span>
                    {isCorrect && <CheckCircle2 className="w-4 h-4 ml-auto" />}
                    {isWrong && <XCircle className="w-4 h-4 ml-auto" />}
                  </motion.button>
                );
              })}
            </div>

            {submitted && review?.explanation && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100"
              >
                <p className="text-[11px] text-gray-700">
                  <span className="text-primary font-bold">Explanation: </span>
                  {review.explanation}
                </p>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
            disabled={currentQ === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-100 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>

          {!submitted ? (
            currentQ === questions.length - 1 ? (
              <NeonButton variant="primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Quiz"}
              </NeonButton>
            ) : (
              <button
                onClick={() => setCurrentQ(Math.min(questions.length - 1, currentQ + 1))}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs text-primary hover:bg-primary/10 transition-all cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            )
          ) : result ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                <Trophy className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-bold text-emerald-600">{result.correct}/{result.total} ({result.score}%)</span>
              </div>
              {result.xpEarned > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200"
                >
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span className="text-sm font-bold text-amber-600">+{result.xpEarned} XP</span>
                </motion.div>
              )}
              <Link href="/dashboard/college/quiz">
                <NeonButton variant="secondary" size="sm">
                  <span className="flex items-center gap-1.5"><RotateCcw className="w-3 h-3" /> Back to Quizzes</span>
                </NeonButton>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </PageTransition>
  );
}
