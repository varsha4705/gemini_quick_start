"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Cpu, ArrowRight, Zap } from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";

interface BoardSelectorProps {
  onComplete: (selections: Record<string, string>) => void;
}

export default function BoardSelector({ onComplete }: BoardSelectorProps) {
  const [projectName, setProjectName] = useState("");

  const handleLaunch = () => {
    if (projectName.trim()) {
      onComplete({ "Project Name": projectName.trim() });
    }
  };

  return (
    <div className="flex  flex-col md:flex-row md:items-center md:justify-center md:min-h-[80vh] p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl mx-auto"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-center shadow-sm"
          >
            <Cpu className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">Create New Project</h1>
          <p className="text-sm text-gray-500">Basys3 board with Verilog HDL</p>
        </div>

        {/* Project Name Input */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 transition-all"
        >
          <h2 className="text-sm font-bold text-gray-900 mb-1">Project Name</h2>
          <p className="text-[11px] text-gray-500 mb-4">Enter a name for your project</p>

          <input
            type="text"
            placeholder="e.g. 4-Bit ALU"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLaunch();
            }}
            className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-semibold text-gray-900"
            autoFocus
          />

          {/* Board & Language info */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex-1 p-3 rounded-lg bg-gray-50 border border-gray-100">
              <span className="text-[9px] text-gray-400 uppercase tracking-widest">Board</span>
              <p className="text-xs font-medium text-gray-700">Basys3 (Artix-7)</p>
            </div>
            <div className="flex-1 p-3 rounded-lg bg-gray-50 border border-gray-100">
              <span className="text-[9px] text-gray-400 uppercase tracking-widest">Language</span>
              <p className="text-xs font-medium text-gray-700">Verilog</p>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <NeonButton
              variant="primary"
              size="lg"
              onClick={handleLaunch}
              disabled={!projectName.trim()}
              className="transition ease-in-out duration-300 transform hover:scale-105"
            >
              <span className="flex items-center justify-center gap-2">
                <Zap className="w-5 h-5" />
                Launch Workspace
                <ArrowRight className="w-4 h-4" />
              </span>
            </NeonButton>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
