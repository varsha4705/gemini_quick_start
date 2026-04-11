"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from "recharts";
import { apiFetch } from "@/lib/api";

interface SkillPoint {
  skill: string;
  value: number;
}

interface HeatmapCell {
  week: number;
  day: number;
  value: number;
}

const heatColors = ["bg-gray-100", "bg-blue-100", "bg-blue-300", "bg-blue-500"];

// Generate empty 52-week grid as default
function emptyHeatmap(): HeatmapCell[] {
  return Array.from({ length: 52 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => ({ week, day, value: 0 }))
  ).flat();
}

export default function PerformanceStats() {
  const [radarData, setRadarData] = useState<SkillPoint[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapCell[]>(emptyHeatmap);

  useEffect(() => {
    apiFetch<SkillPoint[]>("/api/user/skills").then((data) => { if (Array.isArray(data)) setRadarData(data); }).catch(console.error);
    apiFetch<HeatmapCell[]>("/api/user/code-activity")
      .then((data) => {
        if (data && data.length > 0) {
          // Merge sparse activity data into full grid
          const grid = emptyHeatmap();
          for (const cell of data) {
            const idx = grid.findIndex((g) => g.week === cell.week && g.day === cell.day);
            if (idx >= 0) grid[idx].value = cell.value;
          }
          setHeatmapData(grid);
        }
      })
      .catch(console.error);
  }, []);

  return (
    <>
      {/* Proficiency Radar */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex flex-col"
      >
        <h3 className="text-sm font-semibold text-gray-900 mb-1">Skill Proficiency</h3>
        <p className="text-[11px] text-gray-500 mb-3">Your engineering capabilities</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="rgba(229,231,235,0.8)" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: "#6b7280", fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "12px", color: "#374151" }}
              />
              <Radar name="Proficiency" dataKey="value" stroke="#2563eb" fill="#2563eb" fillOpacity={0.1} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Code Heatmap */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex flex-col"
      >
        <h3 className="text-sm font-semibold text-gray-900 mb-1">Code Activity</h3>
        <p className="text-[11px] text-gray-500 mb-3">Lines written per day — last 52 weeks</p>
        <div className="flex gap-[2px] flex-wrap">
          {heatmapData.slice(0, 364).map((cell, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.0005 }}
              className={`w-[10px] h-[10px] rounded-[2px] ${heatColors[cell.value] ?? heatColors[0]} transition-all hover:scale-150 hover:z-10`}
              title={`Week ${cell.week + 1}, Day ${cell.day + 1}: Level ${cell.value}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3">
          <span className="text-[10px] text-gray-500">Less</span>
          {heatColors.map((c, i) => (
            <div key={i} className={`w-[10px] h-[10px] rounded-[2px] ${c}`} />
          ))}
          <span className="text-[10px] text-gray-500">More</span>
        </div>
      </motion.div>
    </>
  );
}
