"use client";

import { motion } from "framer-motion";
import { Sparkles, BookOpen } from "lucide-react";

interface ProfileBioProps {
  bio: string;
  interests: string[];
  currentCourse?: string | null;
}

const INTEREST_COLORS = [
  "bg-blue-50 text-blue-700 border-blue-200",
  "bg-violet-50 text-violet-700 border-violet-200",
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-rose-50 text-rose-700 border-rose-200",
  "bg-indigo-50 text-indigo-700 border-indigo-200",
  "bg-teal-50 text-teal-700 border-teal-200",
  "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
];

export default function ProfileBio({ bio, interests, currentCourse }: ProfileBioProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-indigo-500" />
        About
      </h3>

      {bio ? (
        <p className="text-sm text-gray-600 leading-relaxed mb-4">{bio}</p>
      ) : (
        <p className="text-sm text-gray-400 italic mb-4">No bio yet — tell the world about your VLSI journey!</p>
      )}

      {/* Interest Tags */}
      {interests.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Interests</h4>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest, i) => (
              <motion.span
                key={interest}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.05 * i }}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border ${INTEREST_COLORS[i % INTEREST_COLORS.length]}`}
              >
                {interest}
              </motion.span>
            ))}
          </div>
        </div>
      )}

      {/* Currently Learning */}
      {currentCourse && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-gradient-to-r from-indigo-50 to-violet-50 rounded-xl border border-indigo-100">
          <BookOpen className="w-4 h-4 text-indigo-500 flex-shrink-0" />
          <span className="text-xs text-gray-600">
            Currently learning: <span className="font-semibold text-indigo-700">{currentCourse}</span>
          </span>
        </div>
      )}
    </motion.div>
  );
}
