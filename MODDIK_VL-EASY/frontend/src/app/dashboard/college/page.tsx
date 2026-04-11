"use client";

import PageTransition from "@/components/ui/PageTransition";
import GlitchText from "@/components/ui/GlitchText";
import StatsCards from "@/components/dashboard/StatsCards";
import ActiveMission from "@/components/dashboard/ActiveMission";
import SkillTree from "@/components/dashboard/SkillTree";
import PerformanceStats from "@/components/dashboard/PerformanceStats";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { LayoutDashboard } from "lucide-react";
import Image from "next/image";
import { getUser } from "@/lib/auth";

export default function DashboardPage() {
  const [firstName, setFirstName] = useState("");

  useEffect(() => {
    const user = getUser();
    setFirstName(user?.name?.split(" ")[0] ?? "");
  }, []);

  return (
    <PageTransition>
      <div className="relative isolate min-h-[calc(100vh-8rem)]">
        <div className="space-y-6">
          {/* Top section — padded on xl to avoid greet guy overlap */}
          <div className="xl:pr-[320px] space-y-6">
            {/* Welcome Header */}
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <LayoutDashboard className="w-4 h-4 text-primary" />
                  <span className="text-xs text-gray-400 uppercase tracking-widest">Dashboard</span>
                </div>
                <GlitchText
                  text={`Welcome back${firstName ? `, ${firstName}` : ""}`}
                  as="h1"
                  className="text-2xl font-bold text-gray-900"
                />
                <p className="text-sm text-gray-500 mt-1">Here&apos;s your learning progress at a glance.</p>
              </div>
            </div>

            {/* Stats Row */}
            <StatsCards />

            {/* Active Mission */}
            <ActiveMission />
          </div>

          {/* Skill Tree + Performance — full width, all same height */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <SkillTree />
            <PerformanceStats />
          </div>

        </div>

        {/* Greet Guy Image & Thought Bubble */}
        <div className="hidden xl:flex flex-col items-center absolute top-0 right-0 w-[320px] z-10 pointer-events-none pt-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="relative mb-2 bg-blue-50/80 backdrop-blur-sm text-blue-900 text-sm font-medium p-4 rounded-2xl rounded-br-none -ml-8"
          >
            <p>Great job{firstName ? `, ${firstName}` : ""}! Ready to build something new today?</p>
            {/* Speech bubble tail */}
            <div className="absolute -bottom-2 right-4 w-4 h-4 bg-blue-50/80 backdrop-blur-sm border-r border-b border-transparent mask-triangle" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}></div>
          </motion.div>
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="w-full flex justify-end pr-4"
          >
            <Image 
              src="/greet_guy.png" 
              alt="Greeting from VL-EASY" 
              width={280} 
              height={320} 
              className="object-contain mix-blend-multiply"
              priority
            />
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
}
