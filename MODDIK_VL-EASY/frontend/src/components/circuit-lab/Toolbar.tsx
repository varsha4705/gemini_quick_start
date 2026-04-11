"use client";

import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MousePointer2,
  Cable,
  Trash2,
  AlertTriangle,
  AlertCircle,
  Package,
  Zap,
} from "lucide-react";
import type { ToolMode } from "@/types/circuitLab";

interface ToolbarProps {
  tool: ToolMode;
  onSetTool: (tool: ToolMode) => void;
  componentCount: number;
  wireCount: number;
  errorCount: number;
  warningCount: number;
}

const TOOLS: { id: ToolMode; icon: typeof MousePointer2; label: string; shortcut: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select", shortcut: "V" },
  { id: "wire", icon: Cable, label: "Wire", shortcut: "W" },
  { id: "delete", icon: Trash2, label: "Delete", shortcut: "Del" },
];

export default function Toolbar({
  tool,
  onSetTool,
  componentCount,
  wireCount,
  errorCount,
  warningCount,
}: ToolbarProps) {
  const router = useRouter();

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
      {/* Back button */}
      <button
        onClick={() => router.push("/dashboard/college/workspace")}
        className="flex items-center gap-1.5 px-3 py-2 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/80 transition-all text-[11px] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Workspace
      </button>

      {/* Title */}
      <div className="px-4 py-2 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-lg">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-400" />
          <span className="text-white text-[12px] font-bold">Circuit Lab</span>
          <span className="text-gray-500 text-[10px]">Basys3 (Artix-7)</span>
        </div>
      </div>

      {/* Tool buttons */}
      <div className="flex items-center gap-0.5 p-0.5 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-lg">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const isActive = tool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSetTool(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-700"
              }`}
              title={`${t.label} (${t.shortcut})`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 px-3 py-2 bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-lg text-[10px]">
        <span className="flex items-center gap-1 text-gray-400">
          <Package className="w-3 h-3" /> {componentCount}
        </span>
        <span className="flex items-center gap-1 text-gray-400">
          <Cable className="w-3 h-3" /> {wireCount}
        </span>
        {errorCount > 0 && (
          <span className="flex items-center gap-1 text-red-400">
            <AlertCircle className="w-3 h-3" /> {errorCount}
          </span>
        )}
        {warningCount > 0 && (
          <span className="flex items-center gap-1 text-yellow-400">
            <AlertTriangle className="w-3 h-3" /> {warningCount}
          </span>
        )}
        {errorCount === 0 && warningCount === 0 && componentCount > 0 && (
          <span className="text-emerald-400 text-[10px]">All clear</span>
        )}
      </div>
    </div>
  );
}
