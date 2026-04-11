"use client";

import { useReducer, useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import PageTransition from "@/components/ui/PageTransition";
import CodeEditor from "@/components/workspace/CodeEditor";
import SimulationPanel from "@/components/workspace/SimulationPanel";
import FlowNavigator from "@/components/workspace/FlowNavigator";
import LinterPanel from "@/components/workspace/LinterPanel";
import { ArrowLeft, Bot, Send, Loader2, ChevronDown, CheckCircle2, RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";

const VFEPBoardPanel = dynamic(() => import("@/components/workspace/VFEPBoardPanel"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0a0a1a] text-gray-500 text-sm">
      Loading 3D Board…
    </div>
  ),
});
import { useProjectFiles } from "@/hooks/useProjectFiles";
import { useSignalProvider } from "@/hooks/useSignalProvider";
import { API_BASE } from "@/lib/api";
import type {
  FlowPanelId,
  FlowState,
  FlowAction,
  FlowStage,
  StageState,
} from "@/types/flow";

// ── Flow state reducer ──────────────────────────────────────────────

const initialStage: StageState = { status: "idle", logs: [] };

const initialFlowState: FlowState = {
  lint: { ...initialStage },
  simulate: { ...initialStage },
};

function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case "JOB_START":
      return { ...state, [action.stage]: { status: "running", logs: [] } };
    case "JOB_LOG":
      return {
        ...state,
        [action.stage]: {
          ...state[action.stage],
          logs: [...state[action.stage].logs, action.line],
        },
      };
    case "JOB_SUCCESS":
      return {
        ...state,
        [action.stage]: { ...state[action.stage], status: "success", result: action.result },
      };
    case "JOB_ERROR":
      return {
        ...state,
        [action.stage]: { ...state[action.stage], status: "error", result: action.result },
      };
    case "RESET_STAGE":
      return { ...state, [action.stage]: { ...initialStage } };
    default:
      return state;
  }
}

// ── Panel ID → stage mapping ────────────────────────────────────────

const panelStageMap: Partial<Record<FlowPanelId, FlowStage>> = {
  "run-linter": "lint",
  "run-simulation": "simulate",
};

// ── Button signal map ───────────────────────────────────────────────

const BUTTON_SIGNAL_MAP: Record<string, string> = {
  BTNU: "btnU", BTNC: "btnC", BTND: "btnD",
  BTNL: "btnL", BTNR: "btnR", RESET: "btnReset",
};

// ── Component ───────────────────────────────────────────────────────

export default function WorkspaceProjectPage() {
  const { projectId } = useParams();
  const [activePanel, setActivePanel] = useState<FlowPanelId | null>("sources");
  const [flowState, dispatch] = useReducer(flowReducer, initialFlowState);
  const [aiOpen, setAiOpen] = useState(false);
  const { files, updateFile, addFile, removeFile, renameFile, isLoading } = useProjectFiles(projectId as string);
  const abortRefs = useRef<Partial<Record<FlowStage, AbortController>>>({});
  const [show3DBoard, setShow3DBoard] = useState(false);
  const [selectedTopModule, setSelectedTopModule] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>("");
  const [projectStatus, setProjectStatus] = useState<string>("in-progress");
  const [statusUpdating, setStatusUpdating] = useState(false);

  // ── Debug Assistant chat state ──
  const [debugMessages, setDebugMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [debugInput, setDebugInput] = useState("");
  const [debugSending, setDebugSending] = useState(false);
  const [debugConvId, setDebugConvId] = useState<string | null>(null);
  const debugEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    debugEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [debugMessages]);

  // ── Fetch project metadata (title, status) ──
  useEffect(() => {
    if (!projectId) return;
    apiFetch<{ id: string; title: string; status: string }>(`/api/workspace/projects/${projectId}/files`)
      .catch(() => null); // files endpoint doesn't return title, use projects list
    apiFetch<any[]>("/api/workspace/projects").then((projects) => {
      const p = projects.find((proj: any) => proj.id === projectId);
      if (p) {
        setProjectTitle(p.title);
        setProjectStatus(p.status ?? "in-progress");
      }
    }).catch(console.error);
  }, [projectId]);

  const handleToggleStatus = useCallback(async () => {
    if (statusUpdating) return;
    const newStatus = projectStatus === "finished" ? "in-progress" : "finished";
    setStatusUpdating(true);
    try {
      await apiFetch(`/api/workspace/projects/${projectId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      setProjectStatus(newStatus);
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setStatusUpdating(false);
    }
  }, [projectId, projectStatus, statusUpdating]);

  // Build context string from latest errors/logs
  const getDebugContext = useCallback(() => {
    const parts: string[] = [];
    // Include source code
    for (const f of files.sources) {
      parts.push(`File "${f.name}":\n${f.content}`);
    }
    // Include linter errors
    if (flowState.lint.logs.length > 0) {
      parts.push(`Linter output:\n${flowState.lint.logs.join("\n")}`);
    }
    // Include simulation logs
    if (flowState.simulate.logs.length > 0) {
      parts.push(`Simulation output:\n${flowState.simulate.logs.slice(-30).join("\n")}`);
    }
    return parts.join("\n\n");
  }, [files.sources, flowState.lint.logs, flowState.simulate.logs]);

  const handleDebugSend = useCallback(async () => {
    if (!debugInput.trim() || debugSending) return;
    const msg = debugInput.trim();
    setDebugInput("");
    setDebugSending(true);
    setDebugMessages((prev) => [...prev, { role: "user", content: msg }]);

    try {
      const res = await apiFetch<{ conversationId: string; response: string }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          conversationId: debugConvId,
          message: msg,
          context: `Workspace debug session. ${getDebugContext()}`,
        }),
      });
      setDebugConvId(res.conversationId);
      setDebugMessages((prev) => [...prev, { role: "assistant", content: res.response }]);
    } catch {
      setDebugMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I couldn't process that. Please try again." }]);
    } finally {
      setDebugSending(false);
    }
  }, [debugInput, debugSending, debugConvId, getDebugContext]);

  // ── Unified Signal Provider (with VirtualFPGADriver + SimulationClock) ──
  const sp = useSignalProvider();

  // ── Extract module names from source files ─────────────────────
  const detectedModules = useMemo(() => {
    const modules: string[] = [];
    for (const f of files.sources) {
      const matches = f.content.matchAll(/\bmodule\s+(\w+)/g);
      for (const m of matches) {
        if (!modules.includes(m[1])) modules.push(m[1]);
      }
    }
    return modules;
  }, [files.sources]);

  const topModule = selectedTopModule && detectedModules.includes(selectedTopModule)
    ? selectedTopModule
    : detectedModules[0] ?? files.sources[0]?.name.replace(/\.v$/, "") ?? "top";

  // ── PATH A: Simulation success → VCD playback on 3D board ──────
  useEffect(() => {
    const simResult = flowState.simulate.result;
    if (flowState.simulate.status === "success" && simResult?.timeline) {
      sp.startVCDPlayback(simResult.timeline);
      setShow3DBoard(true);
    }
  }, [flowState.simulate.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── PATH B: Program Board → VPI live ───────────────────────────
  const handleProgramBoard = useCallback(async () => {
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/simulation/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ sources: files.sources, topModule }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        const msg = errBody.error || `HTTP ${res.status}`;
        console.error("[VFEP] Program Board failed:", msg);
        alert(`Failed to start simulation:\n\n${msg}\n\nMake sure iverilog is installed and the VPI bridge is compiled.`);
        return;
      }
      const { sessionId } = await res.json();
      sp.startVPILive(sessionId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[VFEP] Program Board error:", msg);
      alert(`Connection error:\n\n${msg}\n\nIs the backend running on ${API_BASE}?`);
    }
  }, [files.sources, topModule, sp]);

  // ── Switch/Button → signal provider ────────────────────────────
  const handleSwitchToggle = useCallback(
    (index: number) => {
      const currentVal = sp.rawState.sw[index] ?? 0;
      sp.sendInput(`sw[${index}]`, currentVal ? 0 : 1);
    },
    [sp]
  );

  const handleButtonPress = useCallback(
    (label: string) => {
      const signal = BUTTON_SIGNAL_MAP[label];
      if (signal) sp.sendInput(signal, 1);
    },
    [sp]
  );

  // ── Run Job (lint / simulate) ──────────────────────────────────
  const runRealJob = useCallback(
    async (stage: FlowStage) => {
      abortRefs.current[stage]?.abort();
      const controller = new AbortController();
      abortRefs.current[stage] = controller;
      dispatch({ type: "JOB_START", stage });

      try {
        const token = getToken();
        const res = await fetch(`${API_BASE}/api/jobs`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            type: stage,
            files: { sources: files.sources, testbench: files.testbench, constraints: files.constraints },
            options: { topModule, targetDevice: "artix7" },
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const err = await res.json();
          dispatch({ type: "JOB_LOG", stage, line: `[ERROR] ${err.error ?? "Failed to create job"}` });
          dispatch({ type: "JOB_ERROR", stage });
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
              dispatch({ type: "JOB_LOG", stage, line: data.line });
            } else if (data.type === "complete") {
              dispatch({ type: data.success ? "JOB_SUCCESS" : "JOB_ERROR", stage, result: data.result });
              evtSource.close();
            }
          } catch { /* ignore parse errors */ }
        };
        evtSource.onerror = () => { evtSource.close(); dispatch({ type: "JOB_ERROR", stage }); };
        controller.signal.addEventListener("abort", () => evtSource.close());
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          dispatch({ type: "JOB_LOG", stage, line: `[ERROR] ${(err as Error).message}` });
          dispatch({ type: "JOB_ERROR", stage });
        }
      }
    },
    [files, topModule],
  );

  const handleItemClick = useCallback(
    (id: FlowPanelId) => {
      setActivePanel(id);
      if (id === "3d-board") { setShow3DBoard(true); return; }
      const stage = panelStageMap[id];
      if (stage && id.startsWith("run-") && flowState[stage].status !== "running") {
        runRealJob(stage);
      }
    },
    [flowState, runRealJob],
  );

  // ── Render panel content ───────────────────────────────────────

  const renderContent = () => {
    switch (activePanel) {
      case "sources":
        return <CodeEditor files={files} updateFile={updateFile} addFile={addFile} removeFile={removeFile} renameFile={renameFile} />;
      case "run-simulation":
        return (
          <SimulationPanel
            status={flowState.simulate.status}
            logs={flowState.simulate.logs}
            result={flowState.simulate.result}
            onRun={() => runRealJob("simulate")}
            sources={files.sources}
          />
        );
      case "run-linter":
        return (
          <LinterPanel
            status={flowState.lint.status}
            logs={flowState.lint.logs}
            messages={flowState.lint.result?.messages ?? []}
            onRun={() => runRealJob("lint")}
          />
        );
      default:
        return <CodeEditor files={files} updateFile={updateFile} addFile={addFile} removeFile={removeFile} renameFile={renameFile} />;
    }
  };

  if (isLoading) {
    return (
      <div className="h-[calc(100vh-120px)] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-3 h-[calc(100vh-120px)]">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/college/workspace" className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <ArrowLeft className="w-4 h-4 text-gray-500" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-gray-900">
                  {projectTitle || String(projectId).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </h1>
                {projectStatus === "finished" && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" /> Finished
                  </span>
                )}
              </div>
              <span className="text-[10px] text-gray-500">
                Basys3 (Artix-7) &middot; Verilog &middot; VFEP Digital Twin
              </span>
            </div>

            {/* Top Module Selector */}
            {detectedModules.length > 0 && (
              <div className="flex items-center gap-1.5 ml-4 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-200">
                <span className="text-[10px] text-gray-400 font-medium">Top Module</span>
                <div className="relative">
                  <select
                    value={topModule}
                    onChange={(e) => setSelectedTopModule(e.target.value)}
                    className="appearance-none bg-transparent text-[11px] font-semibold text-indigo-600 pr-4 pl-1 py-0.5 cursor-pointer outline-none"
                  >
                    {detectedModules.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShow3DBoard(!show3DBoard)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${show3DBoard ? "bg-violet-50 text-accent border border-violet-200" : "text-gray-500 hover:bg-gray-100"
                }`}
            >
              3D Board
            </button>
            <button
              onClick={() => setAiOpen(!aiOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${aiOpen ? "bg-primary/10 text-primary border border-primary/20" : "text-gray-500 hover:bg-gray-100"
                }`}
            >
              <Bot className="w-3.5 h-3.5" />
              AI Debug
            </button>

            {/* Mark as Finished / Reopen */}
            <button
              onClick={handleToggleStatus}
              disabled={statusUpdating}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer disabled:opacity-50 ${
                projectStatus === "finished"
                  ? "bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
              }`}
            >
              {statusUpdating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : projectStatus === "finished" ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {projectStatus === "finished" ? "Reopen" : "Mark as Finished"}
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex gap-3 flex-1 min-h-0" style={{ height: "calc(100vh - 180px)" }}>
          <FlowNavigator activePanel={activePanel} flowState={flowState} onItemClick={handleItemClick} />

          <div className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div key={activePanel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="h-full">
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* VFEP 3D Board Panel — driven by VirtualFPGADriver */}
          {show3DBoard && (
            <div className="flex-shrink-0 h-full rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-[#0a0a1a]" style={{ width: 480 }}>
              <VFEPBoardPanel
                renderState={sp.renderState}
                digitHints={sp.renderState.digitHint}
                mode={sp.mode}
                playback={sp.playback}
                speed={sp.speed}
                totalTime={sp.totalTime}
                startedAt={sp.startedAt}
                maxDuration={sp.maxDuration}
                hasVga={sp.hasVga}
                vgaFrame={sp.vgaFrame}
                onProgramBoard={handleProgramBoard}
                onStopSimulation={sp.stop}
                onButtonPress={handleButtonPress}
                onSwitchToggle={handleSwitchToggle}
                onPlay={sp.play}
                onPause={sp.pause}
                onSeek={sp.seek}
                onSetSpeed={sp.setSpeed}
              />
            </div>
          )}

          {/* AI Debug Panel */}
          <AnimatePresence>
            {aiOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 300, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                className="flex-shrink-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                <div className="p-4 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
                      <Bot className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-[11px] font-bold text-gray-900">Debug Assistant</h3>
                      <p className="text-[9px] text-gray-400">Helps debug, won&apos;t write code</p>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto mb-3 space-y-2">
                    {debugMessages.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100">
                        <p className="text-[11px] text-gray-700">
                          Ask me about errors, warnings, or how to fix your design. I can see your source code and linter/simulation output.
                        </p>
                      </div>
                    ) : (
                      debugMessages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[90%] px-2.5 py-1.5 rounded-lg text-[11px] leading-relaxed whitespace-pre-wrap ${
                            msg.role === "user"
                              ? "bg-primary text-white rounded-br-sm"
                              : "bg-gray-100 text-gray-700 rounded-bl-sm"
                          }`}>
                            {msg.content}
                          </div>
                        </div>
                      ))
                    )}
                    {debugSending && (
                      <div className="flex justify-start">
                        <div className="px-2.5 py-1.5 rounded-lg rounded-bl-sm bg-gray-100 text-gray-400 text-[11px] flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                        </div>
                      </div>
                    )}
                    <div ref={debugEndRef} />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={debugInput}
                      onChange={(e) => setDebugInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleDebugSend()}
                      placeholder="Ask about your code..."
                      disabled={debugSending}
                      className="flex-1 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-[11px] text-gray-900 placeholder-gray-400 outline-none focus:border-primary/30 focus:ring-2 focus:ring-primary/10 disabled:opacity-50"
                    />
                    <button
                      onClick={handleDebugSend}
                      disabled={debugSending || !debugInput.trim()}
                      className="p-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </PageTransition>
  );
}
