```jsx
"use client";

import { AlertTriangle, CheckCircle2, XCircle, FileCode, Play } from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";
import OutputConsole from "./OutputConsole";
import type { JobStatus, LintMessage } from "@/types/flow";

interface LinterPanelProps {
  status: JobStatus;
  logs: string[];
  messages: LintMessage[];
  onRun: () => void;
}

const severityConfig = {
  error: { icon: XCircle, color: "text-red-600", bg: "bg-red-50", border: "border-red-200" },
  warning: { icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200" },
  info: { icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
};

export default function LinterPanel({ status, logs, messages, onRun }: LinterPanelProps) {
  const displayMessages = messages;

  const errorCount = displayMessages.filter((m) => m.severity === "error").length;
  const warnCount = displayMessages.filter((m) => m.severity === "warning").length;

  return (
    <div className="flex flex-col h-full px-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3">
          <h3 className="text-xs font-semibold text-gray-900">Linter (Verilator)</h3>
          {status === "success" && (
            <div className="flex items-center gap-2 text-[10px]">
              {errorCount > 0 && <span className="text-red-600 font-medium">{errorCount} errors</span>}
              {warnCount > 0 && <span className="text-orange-600 font-medium">{warnCount} warnings</span>}
              {errorCount === 0 && warnCount === 0 && (
                <span className="text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Clean
                </span>
              )}
            </div>
          )}
        </div>
        <NeonButton
          variant={status === "running" ? "secondary" : "primary"}
          size="sm"
          onClick={onRun}
          disabled={status === "running"}
        >
          <span className="flex items-center gap-1.5">
            <Play className="w-3 h-3" /> {status === "running" ? "Running..." : "Run Linter"}
          </span>
        </NeonButton>
      </div>

      {/* Split: Messages + Console */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Lint Messages */}
        {displayMessages.length > 0 && (
          <div className="flex-1 p-3 space-y-1.5 overflow-auto border-b border-gray-100">
            {displayMessages.map((msg, i) => {
              const cfg = severityConfig[msg.severity];
              const Icon = cfg.icon;
              return (
                <div
                  key={i}
                  className={`flex items-start gap-2 p-2 rounded-lg ${cfg.bg} border ${cfg.border} transition ease-in-out duration-150`}
                >
                  <Icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${cfg.color}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className={`font-medium ${cfg.color}`}>{msg.severity.toUpperCase()}</span>
                      <span className="text-gray-500 flex items-center gap-1">
                        <FileCode className="w-3 h-3" />
                        {msg.file}:{msg.line}
                        {msg.col != null && `:${msg.col}`}
                      </span>
                      {msg.rule && <span className="text-gray-400 text-[10px]">[{msg.rule}]</span>}
                    </div>
                    <p className="text-[11px] text-gray-700 mt-0.5">{msg.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Console Output */}
        <div className="flex-1 flex-shrink min-h-0 overflow-auto">
          <OutputConsole
            logs={logs}
            status={status}
            placeholder='Click "Run Linter" to check your Verilog code'
          />
        </div>
      </div>

      {/* Responsive design */}
      <style jsx>{`
        @media (max-width: 768px) {
          .flex-1 {
            flex-direction: column;
          }
          .flex-shrink {
            max-height: 50%;
          }
        }
        @media (min-width: 768px) and (max-width: 1024px) {
          .flex-1 {
            max-height: 60%;
          }
        }
        @media (min-width: 1024px) {
          .flex-1 {
            max-height: 75%;
          }
        }
      `}</style>
    </div>
  );
}