"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Lock, Zap } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SkillNode {
  id: number;
  label: string;
  status: "completed" | "active" | "locked";
  x: number;
  y: number;
}

interface SkillEdge {
  from: number;
  to: number;
}

interface SkillTreeData {
  nodes: SkillNode[];
  edges: SkillEdge[];
}

const statusStyles = {
  completed: { bg: "bg-emerald-50", border: "border-emerald-300", text: "text-emerald-600", icon: Check, shadow: "shadow-sm" },
  active: { bg: "bg-blue-50", border: "border-blue-300", text: "text-blue-600", icon: Zap, shadow: "shadow-sm shadow-blue-100" },
  locked: { bg: "bg-gray-50", border: "border-gray-200", text: "text-gray-400", icon: Lock, shadow: "" },
};

export default function SkillTree() {
  const [data, setData] = useState<SkillTreeData | null>(null);

  useEffect(() => {
    apiFetch<SkillTreeData>("/api/user/skill-tree").then(setData).catch(console.error);
  }, []);

  const nodes = data?.nodes ?? [];
  const edges = data?.edges ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-gray-900 mb-1">Skill Tree</h3>
      <p className="text-[11px] text-gray-500 mb-4">Your learning path progression</p>

      <div className="relative h-80">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {edges.map((edge, i) => {
            const fromNode = nodes.find((n) => n.id === edge.from);
            const toNode = nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;
            return (
              <motion.line
                key={i}
                x1={`${fromNode.x}%`} y1={`${fromNode.y}%`}
                x2={`${toNode.x}%`} y2={`${toNode.y}%`}
                stroke={toNode.status === "locked" ? "rgba(209,213,219,0.5)" : "rgba(37,99,235,0.3)"}
                strokeWidth="0.3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, delay: 0.5 + i * 0.05 }}
              />
            );
          })}
        </svg>

        {nodes.map((node, i) => {
          const style = statusStyles[node.status];
          const Icon = style.icon;
          return (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.08, type: "spring", bounce: 0.3 }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              <motion.div
                whileHover={node.status !== "locked" ? { scale: 1.1 } : undefined}
                className={`relative flex flex-col items-center gap-1 p-2 rounded-xl border cursor-default ${style.bg} ${style.border} ${style.shadow}`}
              >
                <Icon className={`w-3.5 h-3.5 ${style.text}`} />
                <span className={`text-[9px] font-medium whitespace-nowrap ${style.text}`}>{node.label}</span>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
