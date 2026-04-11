"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from "recharts";
import { ShieldCheck } from "lucide-react";

interface Skill {
  skill: string;
  value: number;
  level: string;
}

interface ProfileSkillsProps {
  skills: Skill[];
}

const LEVEL_COLORS: Record<string, string> = {
  Beginner: "bg-gray-100 text-gray-600",
  Intermediate: "bg-blue-100 text-blue-700",
  Advanced: "bg-violet-100 text-violet-700",
  Expert: "bg-amber-100 text-amber-700",
};

const LEVEL_BAR_COLORS: Record<string, string> = {
  Beginner: "bg-gray-400",
  Intermediate: "bg-blue-500",
  Advanced: "bg-violet-500",
  Expert: "bg-gradient-to-r from-amber-400 to-amber-500",
};

export default function ProfileSkills({ skills }: ProfileSkillsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-indigo-500" />
        Verified Skills
      </h3>

      {/* Radar Chart */}
      <div className="h-56 mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={skills} cx="50%" cy="50%" outerRadius="70%">
            <PolarGrid stroke="rgba(229,231,235,0.8)" />
            <PolarAngleAxis dataKey="skill" tick={{ fill: "#6b7280", fontSize: 10 }} />
            <Tooltip
              contentStyle={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#374151",
              }}
            />
            <Radar
              name="Proficiency"
              dataKey="value"
              stroke="#6366f1"
              fill="url(#radarGradient)"
              fillOpacity={0.3}
              strokeWidth={2}
            />
            <defs>
              <linearGradient id="radarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Skill Bars */}
      <div className="space-y-3">
        {skills.map((skill, i) => (
          <motion.div
            key={skill.skill}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i }}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-700">{skill.skill}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${LEVEL_COLORS[skill.level]}`}>
                  {skill.level}
                </span>
              </div>
              <span className="text-[10px] text-gray-400 font-medium">{skill.value}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${skill.value}%` }}
                transition={{ duration: 0.8, delay: 0.1 * i }}
                className={`h-full rounded-full ${LEVEL_BAR_COLORS[skill.level]}`}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Verified note */}
      <div className="mt-4 flex items-center gap-1.5 text-[10px] text-gray-400">
        <ShieldCheck className="w-3 h-3 text-emerald-500" />
        All skills verified through VL-EASY coursework and assessments
      </div>
    </motion.div>
  );
}
