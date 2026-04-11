"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import PageTransition from "@/components/ui/PageTransition";
import TheoryPanel from "@/components/learn/TheoryPanel";
import VideoPlayer from "@/components/learn/VideoPlayer";
import TruthTable from "@/components/learn/TruthTable";
import PracticePanel from "@/components/learn/PracticePanel";
import NeonButton from "@/components/ui/NeonButton";
import {
  ArrowLeft,
  BookOpen,
  Video,
  Table2,
  ChevronLeft,
  ChevronRight,
  Bot,
  Rocket,
  CheckCircle2,
  Send,
  Loader2,
  Clock,
  Star,
  Sparkles,
  Zap,
  MessageSquare,
  X,
  Smile,
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";
import { apiFetch } from "@/lib/api";

// ── Types ───────────────────────────────────────────────────────────

interface PracticeData {
  title: string;
  description: string;
  skills: string[];
  starterCode: string;
  estimatedTime: string;
}

interface TheoryBlock {
  type: "text" | "code" | "note" | "warning" | "diagram";
  value: string;
}

interface ModuleDetail {
  id: string;
  title: string;
  duration: string;
  xp: number;
  order: number;
  theory?: TheoryBlock[];
  practice?: PracticeData;
  videoUrl?: string;
  srtUrl?: string;
}

interface ModuleProgress {
  moduleId: string;
  status: "completed" | "active" | "locked";
}

interface CompletionResult {
  success: boolean;
  xpEarned: number;
  totalXp: number;
  courseCompleted: boolean;
  alreadyCompleted: boolean;
}

// ── Tabs ────────────────────────────────────────────────────────────

const baseTabs = [
  { id: "theory", label: "Theory", icon: BookOpen },
  { id: "video", label: "Video", icon: Video },
  { id: "truth-table", label: "Truth Table", icon: Table2 },
];

// ── Suggested Questions ──────────────────────────────────────────────

const SUGGESTED_QUESTIONS = [
  "Explain this concept simply",
  "Give me an example",
  "What are common mistakes?",
  "How is this used in practice?",
];

// ── Sparkle Particle ────────────────────────────────────────────────

function SparkleParticle({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ left: x, top: y }}
      initial={{ opacity: 0, scale: 0, rotate: 0 }}
      animate={{
        opacity: [0, 1, 0],
        scale: [0, 1.2, 0],
        rotate: [0, 180, 360],
        y: [0, -60],
        x: [(Math.random() - 0.5) * 60],
      }}
      transition={{ duration: 1.2, delay, ease: "easeOut" }}
    >
      <Sparkles className="w-4 h-4 text-yellow-400" />
    </motion.div>
  );
}

// ── Typing Indicator ─────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 px-4 py-3 rounded-2xl rounded-bl-sm bg-gray-100/80 backdrop-blur-sm border border-gray-200/50">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-gray-400"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Stepped Progress Bar ─────────────────────────────────────────────

function SteppedProgressBar({
  modules,
  currentIndex,
  courseId,
}: {
  modules: ModuleDetail[];
  currentIndex: number;
  courseId: string;
}) {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  return (
    <div className="hidden md:flex items-center gap-1">
      {modules.map((m, i) => {
        const isCompleted = i < currentIndex;
        const isCurrent = i === currentIndex;
        const isHovered = hoveredStep === i;

        return (
          <div
            key={m.id}
            className="relative"
            onMouseEnter={() => setHoveredStep(i)}
            onMouseLeave={() => setHoveredStep(null)}
          >
            <Link href={`/dashboard/college/learn/${courseId}/${m.id}`}>
              <motion.div
                className={`h-1.5 rounded-full cursor-pointer transition-all duration-300 ${
                  isCurrent
                    ? "w-8 bg-gradient-to-r from-violet-500 to-indigo-500"
                    : isCompleted
                    ? "w-6 bg-emerald-400"
                    : "w-6 bg-gray-200 hover:bg-gray-300"
                }`}
                whileHover={{ scaleY: 1.5 }}
              />
            </Link>

            {/* Tooltip */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  initial={{ opacity: 0, y: 4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
                >
                  <div className="bg-gray-900 text-white text-[10px] font-medium px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl">
                    {i + 1}. {m.title}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// ── Confetti Burst ───────────────────────────────────────────────────

function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  const particles = Array.from({ length: 12 }, (_, i) => ({
    x: 40 + (Math.random() - 0.5) * 80,
    y: 20,
    delay: i * 0.06,
  }));

  return (
    <div className="absolute inset-0 overflow-visible pointer-events-none">
      {particles.map((p, i) => (
        <SparkleParticle key={i} x={p.x} y={p.y} delay={p.delay} />
      ))}
    </div>
  );
}

// ── Component ───────────────────────────────────────────────────────

export default function ModuleLearningPage() {
  const { courseId, moduleId } = useParams();
  const [mod, setMod] = useState<ModuleDetail | null>(null);
  const [allModules, setAllModules] = useState<ModuleDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("theory");
  const [aiOpen, setAiOpen] = useState(false);
  const [moduleStatus, setModuleStatus] = useState<"completed" | "active" | "locked">("active");
  const [completing, setCompleting] = useState(false);
  const [completionFeedback, setCompletionFeedback] = useState<{ xp: number; courseCompleted: boolean } | null>(null);
  const [confettiActive, setConfettiActive] = useState(false);
  const completeButtonRef = useRef<HTMLDivElement>(null);

  // AI sidebar state
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiSending, setAiSending] = useState(false);
  const [aiConvId, setAiConvId] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const aiEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!courseId || !moduleId) return;
    Promise.all([
      apiFetch<ModuleDetail>(`/api/courses/${courseId}/modules/${moduleId}`),
      apiFetch<ModuleDetail[]>(`/api/courses/${courseId}/modules`),
      apiFetch<{ modules: ModuleProgress[] }>(`/api/progress/${courseId}`),
    ])
      .then(([m, all, progress]) => {
        setMod(m);
        setAllModules(all);
        const thisModule = progress.modules.find((p) => p.moduleId === moduleId);
        if (thisModule) setModuleStatus(thisModule.status);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [courseId, moduleId]);

  const handleComplete = useCallback(async () => {
    if (completing || moduleStatus === "completed") return;
    setCompleting(true);
    try {
      const result = await apiFetch<CompletionResult>(
        `/api/progress/${courseId}/${moduleId}/complete`,
        { method: "POST" }
      );
      if (result.success) {
        setModuleStatus("completed");
        setCompletionFeedback({ xp: result.xpEarned, courseCompleted: result.courseCompleted });
        setConfettiActive(true);
        setTimeout(() => setConfettiActive(false), 2000);
      }
    } catch (err) {
      console.error("Failed to mark complete:", err);
    } finally {
      setCompleting(false);
    }
  }, [courseId, moduleId, completing, moduleStatus]);

  // AI sidebar: auto-scroll
  useEffect(() => {
    aiEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [aiMessages]);

  const handleAiSend = useCallback(async (message?: string) => {
    const msgToSend = message ?? aiInput.trim();
    if (!msgToSend || aiSending) return;
    if (!message) setAiInput("");
    setAiSending(true);
    setAiMessages((prev) => [...prev, { role: "user", content: msgToSend }]);

    try {
      const result = await apiFetch<{ conversationId: string; response: string }>(
        "/api/chat",
        {
          method: "POST",
          body: JSON.stringify({
            conversationId: aiConvId,
            message: msgToSend,
            context: mod?.title ?? undefined,
          }),
        }
      );
      setAiConvId(result.conversationId);
      setAiMessages((prev) => [...prev, { role: "assistant", content: result.response }]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setAiSending(false);
    }
  }, [aiInput, aiSending, aiConvId, mod?.title]);

  if (loading) {
    return (
      <PageTransition>
        <div className="flex items-center justify-center py-32">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-2 border-violet-200 border-t-violet-600 animate-spin" />
            <div className="absolute inset-2 w-8 h-8 rounded-full border-2 border-indigo-200 border-b-indigo-600 animate-spin" style={{ animationDirection: "reverse" }} />
          </div>
        </div>
      </PageTransition>
    );
  }

  if (!mod) {
    return (
      <PageTransition>
        <div className="text-center py-20 text-gray-400">Module not found</div>
      </PageTransition>
    );
  }

  const hasPractice = mod.practice != null;
  const tabs = hasPractice
    ? [...baseTabs, { id: "practice", label: "Practice", icon: Rocket }]
    : baseTabs;

  const modIndex = mod.order;
  const modTotal = allModules.length;

  const currentIdx = allModules.findIndex((m) => m.id === mod.id);
  const prevModule = currentIdx > 0 ? allModules[currentIdx - 1] : null;
  const nextModule = currentIdx < allModules.length - 1 ? allModules[currentIdx + 1] : null;

  return (
    <PageTransition>
      <div className="space-y-5">

        {/* ── Premium Header Strip ─────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-gradient-to-br from-slate-50 via-white to-violet-50/30 shadow-sm">
          {/* Decorative blobs */}
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-violet-100/50 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-4 left-24 w-24 h-24 bg-indigo-100/40 rounded-full blur-xl pointer-events-none" />

          <div className="relative flex items-center justify-between px-6 py-4">
            {/* Left: back + module info */}
            <div className="flex items-center gap-4">
              <Link
                href={`/dashboard/college/learn/${courseId}`}
                className="flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm group"
              >
                <ArrowLeft className="w-4 h-4 text-gray-500 group-hover:text-gray-700 transition-colors" />
              </Link>

              <div className="flex items-center gap-3">
                {/* Module number badge */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-md shadow-violet-200"
                >
                  <span className="text-xs font-bold text-white">{modIndex}</span>
                </motion.div>

                <div>
                  {/* Breadcrumb */}
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <Link
                      href={`/dashboard/college/learn/${courseId}`}
                      className="text-[10px] font-medium text-violet-600 hover:text-violet-700 uppercase tracking-widest transition-colors"
                    >
                      Course
                    </Link>
                    <ChevronRight className="w-2.5 h-2.5 text-gray-300" />
                    <span className="text-[10px] text-gray-400 uppercase tracking-widest">
                      Module {modIndex} of {modTotal}
                    </span>
                  </div>
                  <h1 className="text-base font-bold text-gray-900 leading-tight">{mod.title}</h1>
                </div>
              </div>
            </div>

            {/* Right: meta + progress */}
            <div className="flex items-center gap-5">
              {/* Duration */}
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
                <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-gray-100">
                  <Clock className="w-3.5 h-3.5 text-gray-500" />
                </div>
                <span className="font-medium">{mod.duration || "15 min"}</span>
              </div>

              {/* XP */}
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-amber-600">
                <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-amber-50 border border-amber-100">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                </div>
                <span className="font-semibold">{mod.xp ?? 100} XP</span>
              </div>

              {/* Completed badge */}
              {moduleStatus === "completed" && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide">Completed</span>
                </motion.div>
              )}

              {/* Stepped progress bar */}
              <SteppedProgressBar
                modules={allModules}
                currentIndex={currentIdx}
                courseId={String(courseId)}
              />
              <span className="hidden md:block text-[10px] font-medium text-gray-400 tabular-nums">
                {modIndex}/{modTotal}
              </span>
            </div>
          </div>
        </div>

        {/* ── Completion Toast ─────────────────────────────────────────── */}
        <AnimatePresence>
          {completionFeedback && (
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
              className="relative overflow-hidden flex items-center gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-200/50"
            >
              {/* Glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 to-teal-400/20 animate-pulse pointer-events-none" />

              {/* Animated checkmark */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", bounce: 0.5, delay: 0.1 }}
                className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30"
              >
                <CheckCircle2 className="w-6 h-6 text-white" />
              </motion.div>

              <div className="relative z-10">
                <motion.p
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-sm font-bold text-white"
                >
                  Module Complete! You earned +{completionFeedback.xp} XP
                </motion.p>
                {completionFeedback.courseCompleted ? (
                  <motion.p
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-xs text-emerald-100 mt-0.5 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Course complete! Next course is now unlocked.
                  </motion.p>
                ) : (
                  <p className="text-xs text-emerald-100 mt-0.5">Keep going — you&apos;re on a roll!</p>
                )}
              </div>

              {/* Dismiss */}
              <button
                onClick={() => setCompletionFeedback(null)}
                className="relative z-10 ml-auto p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4 text-white/70" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Tab Bar ──────────────────────────────────────────────────── */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-gray-100/80 border border-gray-200/60 w-fit shadow-inner">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="relative flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer select-none"
              >
                {isActive && (
                  <motion.div
                    layoutId="active-tab-pill"
                    className="absolute inset-0 rounded-xl bg-white shadow-md border border-gray-200/80"
                    transition={{ type: "spring", bounce: 0.22, duration: 0.38 }}
                  />
                )}
                {/* Glow on active */}
                {isActive && (
                  <motion.div
                    layoutId="active-tab-glow"
                    className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500/10 to-indigo-500/5"
                    transition={{ type: "spring", bounce: 0.22, duration: 0.38 }}
                  />
                )}
                <span
                  className={`relative z-10 flex items-center gap-2 transition-colors duration-200 ${
                    isActive
                      ? "text-violet-700"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Content Area ─────────────────────────────────────────────── */}
        <div className="flex gap-4">
          {/* Main Content Panel */}
          <div
            className={`flex-1 min-w-0 rounded-2xl border border-gray-200/80 shadow-lg shadow-gray-100/80 overflow-hidden bg-white ${
              activeTab === "practice" ? "p-0" : ""
            }`}
          >
            {/* Subtle top gradient accent */}
            {activeTab !== "practice" && (
              <div className="h-0.5 w-full bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-400" />
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22, ease: "easeInOut" }}
                className={activeTab === "practice" ? "h-full" : "p-8 max-w-4xl"}
              >
                {activeTab === "theory" && (
                  <TheoryPanel title={mod.title} content={mod.theory ?? []} />
                )}
                {activeTab === "video" && (
                  <VideoPlayer videoUrl={mod.videoUrl} srtUrl={mod.srtUrl} />
                )}
                {activeTab === "truth-table" && <TruthTable />}
                {activeTab === "practice" && mod.practice && (
                  <PracticePanel
                    title={mod.practice.title}
                    description={mod.practice.description}
                    skills={mod.practice.skills}
                    starterCode={mod.practice.starterCode}
                    projectId={mod.id}
                    status={moduleStatus === "completed" ? "completed" : "not-started"}
                    estimatedTime={mod.practice.estimatedTime}
                    onComplete={handleComplete}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── AI Assistant Sidebar ───────────────────────────────────── */}
          <AnimatePresence>
            {aiOpen && activeTab !== "video" && (
              <motion.div
                initial={{ width: 0, opacity: 0, x: 20 }}
                animate={{ width: 340, opacity: 1, x: 0 }}
                exit={{ width: 0, opacity: 0, x: 20 }}
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                className="flex-shrink-0 rounded-2xl border border-gray-200/80 shadow-lg shadow-gray-100/80 bg-white flex flex-col relative z-20"
                style={{ minHeight: 480 }}
              >
                {/* Gradient header */}
                <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-br from-violet-600 to-indigo-700 px-4 py-4">
                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full blur-xl pointer-events-none" />
                  <div className="absolute bottom-0 left-8 w-16 h-16 bg-indigo-400/20 rounded-full blur-lg pointer-events-none" />
                  <div className="relative flex items-center gap-4">
                    <img src="/bot_nobg.png" alt="Bot" className="w-28 h-28 -ml-2 -mt-4 -mb-4 object-contain drop-shadow-lg z-10" />
                    <div>
                      <h3 className="text-sm font-bold text-white">AI Study Assistant</h3>
                      <p className="text-[10px] text-violet-200 mt-0.5 leading-none truncate max-w-[180px]">
                        Studying: {mod.title}
                      </p>
                    </div>
                    <button
                      onClick={() => setAiOpen(false)}
                      className="ml-auto p-1.5 rounded-lg hover:bg-white/20 transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-white/70" />
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gradient-to-b from-slate-50/50 to-white">
                  {aiMessages.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="relative overflow-hidden p-4 rounded-2xl rounded-bl-sm bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-100/80"
                    >
                      <p className="text-xs text-gray-700 leading-relaxed">
                        I&apos;m here to help you master{" "}
                        <strong className="text-violet-700">{mod.title}</strong>. Ask me anything — from quick explanations to deep dives.
                      </p>
                    </motion.div>
                  )}

                  {aiMessages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 }}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`relative max-w-[88%] px-3.5 py-2.5 text-[11.5px] leading-relaxed whitespace-pre-wrap shadow-sm ${
                          msg.role === "user"
                            ? "bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-2xl rounded-br-sm shadow-violet-200/50"
                            : "bg-white border border-gray-200/80 text-gray-700 rounded-2xl rounded-bl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </motion.div>
                  ))}

                  {aiSending && <TypingIndicator />}
                  <div ref={aiEndRef} />
                </div>

                {/* Suggested questions */}
                {aiMessages.length === 0 && (
                  <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        onClick={() => handleAiSend(q)}
                        disabled={aiSending}
                        className="text-[10px] font-medium px-2.5 py-1.5 rounded-full border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 hover:border-violet-300 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input */}
                <div className="px-4 pb-4 pt-2 border-t border-gray-100 bg-white rounded-b-2xl relative">
                  
                  {/* Emoji Picker Popover */}
                  <AnimatePresence>
                    {showEmoji && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute bottom-full right-4 mb-2 z-50 shadow-2xl rounded-xl overflow-hidden border border-gray-100"
                      >
                        <EmojiPicker
                          onEmojiClick={(e) => {
                            setAiInput((prev) => prev + e.emoji);
                          }}
                          width={300}
                          height={350}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex gap-2 items-end">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleAiSend()}
                        placeholder="Ask about this topic..."
                        disabled={aiSending}
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-400/15 transition-all disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmoji(!showEmoji)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                      >
                        <Smile className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => handleAiSend()}
                      disabled={aiSending || !aiInput.trim()}
                      className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-violet-200/60 hover:shadow-lg hover:shadow-violet-200/80 disabled:opacity-40 disabled:shadow-none transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Bottom Navigation ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-4">

          {/* Previous */}
          {prevModule ? (
            <Link href={`/dashboard/college/learn/${courseId}/${prevModule.id}`} className="flex-shrink-0">
              <motion.button
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-md transition-all cursor-pointer shadow-sm"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-100 group-hover:bg-gray-200 flex items-center justify-center transition-colors">
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Previous</p>
                  <p className="text-xs font-semibold text-gray-700 max-w-[120px] truncate">{prevModule.title}</p>
                </div>
              </motion.button>
            </Link>
          ) : (
            <Link href={`/dashboard/college/learn/${courseId}`} className="flex-shrink-0">
              <motion.button
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-md transition-all cursor-pointer shadow-sm"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-100 group-hover:bg-gray-200 flex items-center justify-center transition-colors">
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Back to</p>
                  <p className="text-xs font-semibold text-gray-700">Course Overview</p>
                </div>
              </motion.button>
            </Link>
          )}

          {/* Center actions */}
          <div className="flex items-center gap-2.5">
            {/* AI Toggle */}
            {activeTab !== "video" && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setAiOpen(!aiOpen)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                  aiOpen
                    ? "bg-gradient-to-br from-violet-50 to-indigo-50 border-violet-200 text-violet-700 shadow-sm shadow-violet-100"
                    : "border-gray-200 bg-white text-gray-500 hover:text-gray-700 hover:border-gray-300 shadow-sm"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AI Assistant</span>
              </motion.button>
            )}

            {/* Practice shortcut */}
            {hasPractice && activeTab !== "practice" && (
              <motion.div whileTap={{ scale: 0.96 }}>
                <NeonButton variant="primary" size="sm" onClick={() => setActiveTab("practice")}>
                  <span className="flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5" />
                    Start Practice
                  </span>
                </NeonButton>
              </motion.div>
            )}

            {/* Mark Complete — for modules without practice */}
            {!hasPractice && moduleStatus !== "completed" && (
              <div className="relative" ref={completeButtonRef}>
                <ConfettiBurst active={confettiActive} />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleComplete}
                  disabled={completing}
                  className="relative overflow-hidden flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-200/60 hover:shadow-xl hover:shadow-emerald-200/80 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-700" />
                  {completing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Completing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Mark as Complete
                    </>
                  )}
                </motion.button>
              </div>
            )}

            {/* Already completed badge */}
            {moduleStatus === "completed" && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Completed
              </div>
            )}
          </div>

          {/* Next */}
          {nextModule ? (
            <Link href={`/dashboard/college/learn/${courseId}/${nextModule.id}`} className="flex-shrink-0">
              <motion.button
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-gray-200 bg-white hover:border-violet-300 hover:shadow-md hover:shadow-violet-50 transition-all cursor-pointer shadow-sm"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Next Up</p>
                  <p className="text-xs font-semibold text-gray-700 max-w-[120px] truncate">{nextModule.title}</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-100 to-indigo-100 group-hover:from-violet-200 group-hover:to-indigo-200 flex items-center justify-center transition-colors">
                  <ChevronRight className="w-4 h-4 text-violet-600" />
                </div>
              </motion.button>
            </Link>
          ) : (
            <Link href={`/dashboard/college/learn/${courseId}`} className="flex-shrink-0">
              <motion.button
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-gray-200 bg-white hover:border-violet-300 hover:shadow-md hover:shadow-violet-50 transition-all cursor-pointer shadow-sm"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">All Done</p>
                  <p className="text-xs font-semibold text-gray-700">Finish Course</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-100 to-indigo-100 group-hover:from-violet-200 group-hover:to-indigo-200 flex items-center justify-center transition-colors">
                  <Zap className="w-4 h-4 text-violet-600" />
                </div>
              </motion.button>
            </Link>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
