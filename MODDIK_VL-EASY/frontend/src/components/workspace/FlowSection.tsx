"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { FlowItem, FlowPanelId, JobStatus } from "@/types/flow";

interface FlowSectionProps {
  title: string;
  items: FlowItem[];
  activePanel: FlowPanelId | null;
  stageStatuses: Record<string, JobStatus>;
  onItemClick: (id: FlowPanelId) => void;
  defaultOpen?: boolean;
}

const statusDot: Record<JobStatus, string> = {
  idle: "bg-gray-300",
  running: "bg-blue-500 animate-pulse",
  success: "bg-emerald-500",
  error: "bg-red-500",
};

export default function FlowSection({
  title,
  items,
  activePanel,
  stageStatuses,
  onItemClick,
  defaultOpen = true,
}: FlowSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      {/* Section Header */}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-3 sm:px-4 py-2 text-[10px] sm:text-xs"
      >
        {title}
        <motion.div animate={{ rotate: open ? 0 : -90 }} transition={{ duration: 0.15 }}>
          <ChevronDown className="w-3 h-3" />
        </motion.div>
      </button>

      {/* Section Items */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="pb-2 space-y-0.5">
              {items.map((item) => {
                const isActive = activePanel === item.id;
                const status = item.stage ? stageStatuses[item.stage] ?? "idle" : "idle";

                return (
                  <button
                    key={item.id}
                    onClick={() => onItemClick(item.id)}
                    className={`flex items-center gap-2 px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm transition-all cursor-pointer
                      ${isActive
                        ? "bg-primary/5 text-primary font-medium border-l-2 border-primary"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 border-l-2 border-transparent"
                      }
                    `}
                  >
                    {/* Status dot */}
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${statusDot[status]}`} />

                    {/* Run prefix for runnable items */}
                    {item.isRunnable && (
                      <span className={`text-sm ${isActive ? "text-primary" : "text-gray-400"}`}>&#9654;</span>
                    )}

                    <span className="truncate max-w-[180px] sm:max-w-none">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}