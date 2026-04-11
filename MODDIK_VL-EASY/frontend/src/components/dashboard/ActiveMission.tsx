"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play, Clock, Cpu, ArrowRight } from "lucide-react";
import Link from "next/link";
import NeonButton from "@/components/ui/NeonButton";
import { apiFetch } from "@/lib/api";

interface Mission {
  title: string;
  description: string;
  currentStep: number;
  totalSteps: number;
  stepLabel: string;
  progressPercent: number;
  lastUpdated: string;
  projectId: string;
}

export default function ActiveMission() {
  const [mission, setMission] = useState<Mission | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [errorObj, setErrorObj] = useState<any>(null);

  useEffect(() => {
    apiFetch<Mission | null>("/api/user/active-mission")
      .then((data) => { setMission(data); setLoaded(true); })
      .catch((err) => {
        console.error("ActiveMission fetch error:", err);
        setErrorObj(err);
        setLoaded(true);
      });
  }, []);

  // Empty state — no mission yet
  if (loaded && !mission) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-sm"
      >
        <div className="relative p-4 flex flex-col lg:flex-row items-center gap-4">
          <div className="w-full lg:w-36 h-24 lg:h-28 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
            <Cpu className="w-16 h-16 text-gray-200" />
          </div>
          <div className="flex-1 min-w-0 text-center lg:text-left">
            <div className="flex items-center gap-2 mb-2 justify-center lg:justify-start">
              <span className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">Active Mission</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">
              {errorObj ? "Error loading mission" : "No active mission"}
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              {errorObj ? String(errorObj.message || errorObj) : "Start a course to begin your first mission."}
            </p>
            <Link href="/dashboard/college/learn">
              <NeonButton variant="primary">
                <span className="flex items-center gap-2">
                  <Play className="w-4 h-4" />
                  Browse Courses
                  <ArrowRight className="w-3 h-3" />
                </span>
              </NeonButton>
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-sm"
    >
      <div className="absolute top-0 right-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-accent/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

      <div className="relative p-4 flex flex-col lg:flex-row items-start lg:items-center gap-4">
        {/* 3D Preview Placeholder */}
        <div className="w-full lg:w-36 h-24 lg:h-28 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="relative"
          >
            <Cpu className="w-16 h-16 text-primary/30" />
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <div className="w-20 h-20 rounded-full border border-primary/20" />
            </motion.div>
          </motion.div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold tracking-widest text-primary uppercase">Active Mission</span>
            <motion.span
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-primary"
            />
          </div>
          {!loaded ? (
            <h2 className="text-xl font-bold text-gray-300 mb-1">Loading…</h2>
          ) : (
            <>
              <h2 className="text-xl font-bold text-gray-900 mb-1">{mission!.title}</h2>
              <p className="text-sm text-gray-500 mb-4">{mission!.description}</p>

              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-gray-500">
                      Step {mission!.currentStep} of {mission!.totalSteps}: {mission!.stepLabel}
                    </span>
                    <span className="text-primary font-medium">{mission!.progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${mission!.progressPercent}%` }}
                      transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                      className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  <span>{mission!.lastUpdated}</span>
                </div>
              </div>

              <Link href={`/dashboard/college/learn/${mission!.projectId}`}>
                <NeonButton variant="primary">
                  <span className="flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Continue Learning
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </NeonButton>
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
