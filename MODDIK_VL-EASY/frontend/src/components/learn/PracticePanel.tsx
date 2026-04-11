"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Rocket,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Terminal,
  ChevronDown,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";
import { API_BASE } from "@/lib/api";
import { getToken } from "@/lib/auth";

// ── Types ───────────────────────────────────────────────────────────

type PracticeStatus = "not-started" | "in-progress" | "completed";

interface PracticePanelProps {
  title: string;
  description: string;
  skills: string[];
  starterCode: string;
  projectId: string;
  status: PracticeStatus;
  estimatedTime: string;
  onComplete?: () => void;
}

// ── Verilog syntax highlighting tokenizer ───────────────────────────

function VerilogLine({ line }: { line: string }) {
  if (!line) return <span>&nbsp;</span>;

  const tokenPattern =
    /(\/\/.*$)|(`(?:timescale|define)\b[^\n]*)|((?:module|input|output|reg|wire|always|case|endcase|endmodule|assign|begin|end|default|initial|parameter)\b)|(\b\d+'[bhd]\w+\b|\b\d+\b)|(\.\w+)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <span key={`t-${lastIndex}`} className="text-gray-300">
          {line.slice(lastIndex, match.index)}
        </span>
      );
    }

    const key = `m-${match.index}`;
    if (match[1]) {
      parts.push(
        <span key={key} className="text-gray-500 italic">
          {match[1]}
        </span>
      );
    } else if (match[2]) {
      parts.push(
        <span key={key} className="text-emerald-400">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      parts.push(
        <span key={key} className="text-violet-400 font-medium">
          {match[3]}
        </span>
      );
    } else if (match[4]) {
      parts.push(
        <span key={key} className="text-orange-400">
          {match[4]}
        </span>
      );
    } else if (match[5]) {
      parts.push(
        <span key={key} className="text-sky-400">
          {match[5]}
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    parts.push(
      <span key={`t-${lastIndex}`} className="text-gray-300">
        {line.slice(lastIndex)}
      </span>
    );
  }

  return <span>{parts}</span>;
}



// ── Status config ───────────────────────────────────────────────────

const statusConfig: Record<
  PracticeStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  "not-started": {
    label: "Not Started",
    color: "text-gray-500",
    bg: "bg-gray-50",
    border: "border-gray-200",
  },
  "in-progress": {
    label: "In Progress",
    color: "text-primary",
    bg: "bg-primary/5",
    border: "border-primary/20",
  },
  completed: {
    label: "Completed",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
  },
};

// ── Console line color ──────────────────────────────────────────────

function logColor(type: string) {
  switch (type) {
    case "pass":
    case "done":
      return "text-emerald-400";
    case "error":
      return "text-red-400";
    case "warn":
      return "text-amber-400";
    case "sim":
      return "text-sky-300";
    default:
      return "text-gray-400";
  }
}

// ── Component ───────────────────────────────────────────────────────

export default function PracticePanel({
  title,
  description,
  skills,
  starterCode,
  status: initialStatus,
  estimatedTime,
  onComplete,
}: PracticePanelProps) {
  const [code, setCode] = useState(starterCode);
  const [consoleLines, setConsoleLines] = useState<
    { type: string; text: string }[]
  >([]);
  const [isRunning, setIsRunning] = useState(false);
  const [practiceStatus, setPracticeStatus] =
    useState<PracticeStatus>(initialStatus);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  const cfg = statusConfig[practiceStatus];
  const lines = code.split("\n");

  // Auto-scroll console
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consoleLines]);

  const runCode = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setConsoleOpen(true);
    setConsoleLines([]);
    if (practiceStatus === "not-started") setPracticeStatus("in-progress");

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          type: "lint",
          files: {
            sources: [{ name: "practice.v", content: code }],
            testbench: [],
            constraints: [],
          },
          options: {
            topModule: "practice",
            targetDevice: "25k",
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setConsoleLines([{ type: "error", text: `[ERROR] ${err.error ?? "Failed to start job"}` }]);
        setIsRunning(false);
        return;
      }

      const { jobId } = await res.json();
      const streamUrl = token
        ? `${API_BASE}/api/jobs/${jobId}/stream?token=${encodeURIComponent(token)}`
        : `${API_BASE}/api/jobs/${jobId}/stream`;
      const evtSource = new EventSource(streamUrl);

      evtSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "log") {
            let type = "info";
            if (data.line.includes("Error") || data.line.includes("error")) type = "error";
            else if (data.line.includes("Warning") || data.line.includes("warning")) type = "warn";
            else if (data.line.includes("PASS") || data.line.includes("Passed")) type = "pass";
            setConsoleLines((prev) => [...prev, { type, text: data.line }]);
          } else if (data.type === "complete") {
            evtSource.close();
            setIsRunning(false);
            if (data.success) {
              setConsoleLines((prev) => [...prev, { type: "done", text: "[DONE] Syntax check passed ✓" }]);
              setPracticeStatus("completed");
              onComplete?.();
            } else {
              setConsoleLines((prev) => [...prev, { type: "error", text: "[ERROR] Code contains errors ✗" }]);
            }
          }
        } catch {
          // ignore
        }
      };

      evtSource.onerror = () => {
        evtSource.close();
        setIsRunning(false);
        setConsoleLines((prev) => [...prev, { type: "error", text: "[ERROR] Stream disconnected" }]);
      };
    } catch (err) {
      setIsRunning(false);
      setConsoleLines([{ type: "error", text: `[ERROR] ${(err as Error).message}` }]);
    }
  }, [isRunning, code, practiceStatus]);

  // ── Reset code ──────────────────────────────────────────────────

  const resetCode = useCallback(() => {
    setCode(starterCode);
    setConsoleLines([]);
    setConsoleOpen(false);
  }, [starterCode]);

  // ── Sync textarea scroll with line numbers ──────────────────────

  const lineNumRef = useRef<HTMLDivElement>(null);
  const handleScroll = () => {
    if (textareaRef.current && lineNumRef.current) {
      lineNumRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Handle Tab key in textarea
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.target as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const newCode = code.substring(0, start) + "  " + code.substring(end);
      setCode(newCode);
      // Reset cursor position after React re-render
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="flex gap-4 h-[calc(100vh-320px)] min-h-[400px]">
      {/* ── Left: Code Editor + Console ─────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 py-2 bg-gray-800 rounded-t-xl border border-gray-700 border-b-0">
          <div className="flex items-center gap-1.5">
            <NeonButton
              variant="success"
              size="sm"
              onClick={runCode}
              disabled={isRunning}
            >
              <span className="flex items-center gap-1.5">
                {isRunning ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <Sparkles className="w-3 h-3" />
                    </motion.div>
                    Running…
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    Run Code
                  </>
                )}
              </span>
            </NeonButton>

            <button
              onClick={resetCode}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] text-gray-400 hover:text-gray-200 hover:bg-gray-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 font-mono">
              {lines.length} lines
            </span>
            <span className="text-[10px] text-violet-400 bg-violet-400/10 px-2 py-0.5 rounded font-medium">
              Verilog
            </span>
          </div>
        </div>

        {/* Editor body */}
        <div className="flex-1 flex flex-col bg-gray-900 rounded-b-xl border border-gray-700 border-t-0 overflow-hidden">
          {/* Code area */}
          <div
            className={`flex-1 flex overflow-hidden ${consoleOpen ? "" : "rounded-b-xl"}`}
          >
            {/* Line numbers */}
            <div
              ref={lineNumRef}
              className="flex-shrink-0 w-10 bg-gray-900 border-r border-gray-800 overflow-hidden select-none"
            >
              <div className="py-3 px-1 text-right">
                {lines.map((_, i) => (
                  <div
                    key={i}
                    className="text-[11px] leading-6 text-gray-600 font-mono"
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>

            {/* Code editing area — layered textarea on top of highlighted pre */}
            <div className="flex-1 relative overflow-auto">
              {/* Syntax-highlighted display layer */}
              <pre
                className="absolute inset-0 p-3 font-mono text-[12px] leading-6 pointer-events-none whitespace-pre overflow-hidden"
                aria-hidden="true"
              >
                {lines.map((line, i) => (
                  <div key={i} className="min-h-[24px]">
                    <VerilogLine line={line} />
                  </div>
                ))}
              </pre>

              {/* Editable textarea layer */}
              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onScroll={handleScroll}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                className="relative z-10 w-full h-full p-3 font-mono text-[12px] leading-6 bg-transparent text-transparent caret-gray-300 resize-none outline-none selection:bg-violet-500/30"
                style={{ minHeight: `${lines.length * 24 + 24}px` }}
              />
            </div>
          </div>

          {/* Console output */}
          <AnimatePresence>
            {consoleOpen && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: 160 }}
                exit={{ height: 0 }}
                className="border-t border-gray-700 overflow-hidden flex-shrink-0"
              >
                <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800/60">
                  <div className="flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-gray-500" />
                    <span className="text-[10px] text-gray-400 font-medium">
                      Output
                    </span>
                  </div>
                  <button
                    onClick={() => setConsoleOpen(false)}
                    className="text-[10px] text-gray-500 hover:text-gray-300 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="h-[130px] overflow-y-auto px-3 py-2 font-mono text-[11px]">
                  {consoleLines.map((log, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`leading-5 ${logColor(log.type)}`}
                    >
                      {log.text}
                    </motion.div>
                  ))}
                  {isRunning && (
                    <motion.span
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                      className="text-gray-500"
                    >
                      ▌
                    </motion.span>
                  )}
                  <div ref={consoleEndRef} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Right: Challenge Info ────────────────────────────────── */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-3 overflow-y-auto">
        {/* Challenge header */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
          <div className="flex items-start justify-between mb-2">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0"
            >
              <Rocket className="w-4 h-4 text-accent" />
            </motion.div>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${cfg.color} ${cfg.bg} ${cfg.border}`}
            >
              {practiceStatus === "completed" && (
                <CheckCircle2 className="w-3 h-3 inline mr-0.5" />
              )}
              {cfg.label}
            </span>
          </div>
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
          <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
            {description}
          </p>
          <div className="flex items-center gap-1.5 mt-2 text-[10px] text-gray-400">
            <Clock className="w-3 h-3" />
            <span>{estimatedTime}</span>
          </div>
        </div>

        {/* Skills checklist */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
          <h4 className="text-xs font-semibold text-gray-900 mb-2.5">
            Skills to practice
          </h4>
          <div className="space-y-2">
            {skills.map((skill, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-start gap-2"
              >
                <div
                  className={`w-4.5 h-4.5 mt-0.5 rounded-full flex items-center justify-center flex-shrink-0 ${practiceStatus === "completed"
                    ? "bg-emerald-100"
                    : "bg-primary/10"
                    }`}
                >
                  {practiceStatus === "completed" ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <span className="text-[8px] font-bold text-primary">
                      {i + 1}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-gray-700 leading-snug">
                  {skill}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Hints accordion */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <button
            onClick={() => setHintsOpen(!hintsOpen)}
            className="w-full flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-xs font-semibold text-gray-900">
                Hints
              </span>
            </div>
            <motion.div
              animate={{ rotate: hintsOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </motion.div>
          </button>
          <AnimatePresence>
            {hintsOpen && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                exit={{ height: 0 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-3 space-y-2 border-t border-gray-100 pt-2">
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] text-amber-500 font-bold mt-0.5">
                      1
                    </span>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      Read the comments in the starter code — they tell you
                      exactly which operators to use.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] text-amber-500 font-bold mt-0.5">
                      2
                    </span>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      Use <code className="text-violet-500 bg-violet-50 px-1 rounded text-[10px]">assign</code> for
                      combinational logic outputs.
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-[10px] text-amber-500 font-bold mt-0.5">
                      3
                    </span>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      Run your code frequently — the output console shows
                      exactly what passed or failed.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Completion badge */}
        <AnimatePresence>
          {practiceStatus === "completed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 text-center"
            >
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-emerald-700">
                Challenge Complete!
              </p>
              <p className="text-[10px] text-emerald-600 mt-1">
                All tests passed. Great work!
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
