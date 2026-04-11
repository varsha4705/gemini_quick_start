"use client";

import { Cpu } from "lucide-react";
import FlowSection from "./FlowSection";
import type { FlowPanelId, FlowSectionDef, FlowState, JobStatus } from "@/types/flow";

interface FlowNavigatorProps {
  activePanel: FlowPanelId | null;
  flowState: FlowState;
  onItemClick: (id: FlowPanelId) => void;
}

const sections: FlowSectionDef[] = [
  {
    title: "Project Manager",
    items: [{ id: "sources", label: "Source Files" }],
  },
  {
    title: "VFEP Pipeline",
    items: [
      { id: "run-linter", label: "Run Linter", isRunnable: true, stage: "lint" },
      { id: "run-simulation", label: "Run Simulation", isRunnable: true, stage: "simulate" },
    ],
  },
  {
    title: "Digital Twin",
    items: [{ id: "3d-board", label: "Basys3 3D Board" }],
  },
];

export default function FlowNavigator({ activePanel, flowState, onItemClick }: FlowNavigatorProps) {
  const stageStatuses: Record<string, JobStatus> = {
    lint: flowState.lint.status,
    simulate: flowState.simulate.status,
  };

  return (
    <div className="flex-shrink-0 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden max-w-full md:max-w-[260px]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200">
        <div className="rounded-md bg-primary/10 flex items-center justify-center">
          <Cpu className="w-5 h-5 text-primary" />
        </div>
        <span className="text-sm font-bold text-gray-900">VFEP Navigator</span>
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto">
        {sections.map((section) => (
          <FlowSection
            key={section.title}
            title={section.title}
            items={section.items}
            activePanel={activePanel}
            stageStatuses={stageStatuses}
            onItemClick={onItemClick}
          />
        ))}
      </div>

      <style jsx>{`
        div {
          transition: all 0.3s ease;
        }
        @media (max-width: 767px) {
          /* Mobile styles */
          .w-6.h-6 {
            width: 5rem;
            height: 5rem;
          }
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          /* Tablet styles */
          .w-6.h-6 {
            width: 6rem;
            height: 6rem;
          }
        }
        @media (min-width: 1024px) {
          /* Desktop styles */
          .w-6.h-6 {
            width: 7rem;
            height: 7rem;
          }
        }
      `}</style>
    </div>
  );
}