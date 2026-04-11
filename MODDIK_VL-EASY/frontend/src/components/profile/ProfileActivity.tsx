"use client";

import { motion } from "framer-motion";
import { Activity } from "lucide-react";

interface HeatmapCell {
  week: number;
  day: number;
  value: number;
}

interface ProfileActivityProps {
  codeActivity: HeatmapCell[];
}

const heatColors = [
  "bg-gray-100",
  "bg-indigo-100",
  "bg-indigo-300",
  "bg-indigo-500",
  "bg-indigo-700",
];

function emptyHeatmap(): HeatmapCell[] {
  return Array.from({ length: 52 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => ({ week, day, value: 0 }))
  ).flat();
}

export default function ProfileActivity({ codeActivity }: ProfileActivityProps) {
  // Merge sparse data into full grid
  const grid = emptyHeatmap();
  if (codeActivity && codeActivity.length > 0) {
    for (const cell of codeActivity) {
      const idx = grid.findIndex(g => g.week === cell.week && g.day === cell.day);
      if (idx >= 0) grid[idx].value = cell.value;
    }
  }

  const totalContributions = grid.reduce((sum, c) => sum + c.value, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-500" />
          Code Activity
        </h3>
        <span className="text-xs text-gray-400 font-medium">
          {totalContributions} contributions in the last year
        </span>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-[3px] min-w-[700px]">
          {Array.from({ length: 52 }, (_, weekIdx) => {
            const weekCells = grid.filter(c => c.week === weekIdx);
            return (
              <div key={weekIdx} className="flex flex-col gap-[3px]">
                {weekCells.map((cell, dayIdx) => (
                  <motion.div
                    key={`${weekIdx}-${dayIdx}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: weekIdx * 0.005 }}
                    className={`w-[11px] h-[11px] rounded-[2px] ${heatColors[Math.min(cell.value, 4)] ?? heatColors[0]} transition-all hover:scale-[1.8] hover:z-10 cursor-pointer`}
                    title={`Week ${cell.week + 1}, Day ${cell.day + 1}: Level ${cell.value}`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-2 mt-3">
        <span className="text-[10px] text-gray-500">Less</span>
        {heatColors.map((c, i) => (
          <div key={i} className={`w-[11px] h-[11px] rounded-[2px] ${c}`} />
        ))}
        <span className="text-[10px] text-gray-500">More</span>
      </div>
    </motion.div>
  );
}
