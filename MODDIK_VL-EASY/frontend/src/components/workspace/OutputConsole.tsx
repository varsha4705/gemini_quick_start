"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Terminal } from "lucide-react";
import type { JobStatus } from "@/types/flow";

interface OutputConsoleProps {
  logs: string[];
  status: JobStatus;
  placeholder?: string;
}

export default function OutputConsole({ logs, status, placeholder = "No output yet." }: OutputConsoleProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs.length]);

  return (
    <div className="flex flex-col h-full bg-gray-900 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 border-b border-gray-700">
        <Terminal className="w-4 h-4 text-gray-400" />
        <span className="text-xs font-medium text-gray-400">Output</span>
        {status === "running" && (
          <motion.span
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-xs text-blue-400 ml-auto"
          >
            Running...
          </motion.span>
        )}
      </div>

      {/* Log Content */}
      <div className="flex-1 overflow-auto p-3 font-mono text-sm leading-5">
        {logs.length === 0 && status === "idle" ? (
          <div className="text-gray-500 flex items-center gap-2">
            <Terminal className="w-5 h-5" />
            {placeholder}
          </div>
        ) : (
          logs.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              className={
                line.startsWith("[ERROR]") || line.startsWith("Error") || line.startsWith("%Error")
                  ? "text-red-400"
                  : line.startsWith("[WARN]") || line.startsWith("%Warning")
                    ? "text-yellow-400"
                    : line.startsWith("[PASS]") || line.startsWith("[DONE]")
                      ? "text-emerald-400"
                      : "text-gray-300"
              }
            >
              {line}
            </motion.div>
          ))
        )}
        {status === "running" && (
          <motion.span
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-blue-400"
          >
            ▌
          </motion.span>
        )}
        <div ref={bottomRef} />
      </div>
      <style jsx>{`
        @media (max-width: 640px) {
          .text-xs {
            font-size: 0.75rem; /* Mobile text scaling */
          }
          .w-5, .h-5 {
            width: 1.25rem;
            height: 1.25rem; /* Adjusted icon size for mobile */
          }
        }

        @media (min-width: 641px) and (max-width: 1024px) {
          .text-xs {
            font-size: 0.875rem; /* Tablet text scaling */
          }
          .w-4, .h-4 {
            width: 1rem;
            height: 1rem; /* Adjusted icon size for tablet */
          }
        }

        @media (min-width: 1025px) {
          .text-xs {
            font-size: 1rem; /* Desktop text scaling */
          }
          .w-4, .h-4 {
            width: 1rem;
            height: 1rem; /* Adjusted icon size for desktop */
          }
        }
      `}</style>
    </div>
  );
}