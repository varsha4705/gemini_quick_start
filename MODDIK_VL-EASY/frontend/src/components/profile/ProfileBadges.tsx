"use client";

import { motion } from "framer-motion";
import { Trophy, Star, GraduationCap, Wrench, Flame, Zap, CheckCircle, Medal } from "lucide-react";

interface Badge {
  id: string;
  label: string;
  icon: string;
  description: string;
  earnedAt: string;
}

interface ProfileBadgesProps {
  badges: {
    earned: Badge[];
    total: number;
  };
}

const ICON_MAP: Record<string, any> = {
  "star": Star,
  "graduation-cap": GraduationCap,
  "trophy": Trophy,
  "wrench": Wrench,
  "flame": Flame,
  "zap": Zap,
  "check-circle": CheckCircle,
  "medal": Medal,
};

export default function ProfileBadges({ badges }: ProfileBadgesProps) {
  const { earned, total } = badges;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          Achievements
        </h3>
        <span className="text-xs text-gray-400 font-medium">
          {earned.length}/{total} earned
        </span>
      </div>

      {earned.length === 0 ? (
        <div className="text-center py-6 text-sm text-gray-400">
          <Trophy className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          No badges earned yet — keep learning!
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {earned.map((badge, i) => (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.08 * i, type: "spring", bounce: 0.3 }}
              whileHover={{ scale: 1.05, y: -2 }}
              className="flex flex-col items-center p-4 rounded-xl bg-gradient-to-b from-gray-50 to-white border border-gray-100 hover:border-amber-200 hover:shadow-md transition-all cursor-default"
            >
              {(() => {
                const IconComponent = ICON_MAP[badge.icon] || Trophy;
                return (
                  <div className="w-10 h-10 mb-2 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center">
                    <IconComponent className="w-5 h-5" />
                  </div>
                );
              })()}
              <span className="text-xs font-semibold text-gray-800 text-center leading-tight">{badge.label}</span>
              <span className="text-[10px] text-gray-400 text-center mt-1 line-clamp-2">{badge.description}</span>
            </motion.div>
          ))}
        </div>
      )}

      {/* Progress bar for badge completion */}
      <div className="mt-4">
        <div className="flex justify-between text-[10px] text-gray-400 mb-1">
          <span>Badge Progress</span>
          <span>{Math.round((earned.length / total) * 100)}%</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(earned.length / total) * 100}%` }}
            transition={{ duration: 1, delay: 0.5 }}
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500"
          />
        </div>
      </div>
    </motion.div>
  );
}
