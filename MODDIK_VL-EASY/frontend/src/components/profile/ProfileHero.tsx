"use client";

import { motion } from "framer-motion";
import { Camera, MapPin, Calendar, ExternalLink, Award, ImagePlus, UserPlus, UserCheck, Loader2 } from "lucide-react";

interface ProfileHeroProps {
  name: string;
  headline: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  collegeName: string | null;
  joinedAt: string;
  level: {
    level: number;
    title: string;
    currentXp: number;
    nextLevelXp: number | null;
    progress: number;
  };
  stats: {
    totalXp: number;
    globalRank: number;
    dayStreak: number;
    coursesDone: number;
    projectsCompleted: number;
  };
  links: Record<string, string>;
  isOwnProfile?: boolean;
  onEditClick?: () => void;
  onAvatarUpload?: (file: File) => void;
  onCoverUpload?: (file: File) => void;
  followCounts?: { followers: number; following: number };
  isFollowing?: boolean;
  followLoading?: boolean;
  onFollowToggle?: () => void;
}

const LEVEL_COLORS: Record<number, string> = {
  1: "from-gray-400 to-gray-500",
  2: "from-emerald-400 to-emerald-600",
  3: "from-blue-400 to-blue-600",
  4: "from-indigo-400 to-indigo-600",
  5: "from-violet-400 to-violet-600",
  6: "from-purple-400 to-purple-600",
  7: "from-amber-400 to-amber-600",
  8: "from-rose-400 to-rose-600",
  9: "from-yellow-300 to-yellow-500",
};

export default function ProfileHero({
  name, headline, avatarUrl, coverUrl, collegeName, joinedAt,
  level, stats, links, isOwnProfile, onEditClick, onAvatarUpload, onCoverUpload,
  followCounts, isFollowing, followLoading, onFollowToggle,
}: ProfileHeroProps) {
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "Recently";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } catch { return "Recently"; }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onAvatarUpload) onAvatarUpload(file);
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onCoverUpload) onCoverUpload(file);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
    >
      {/* Cover Banner */}
      <div
        className="h-48 relative overflow-hidden"
        style={{
          background: coverUrl
            ? `url(${coverUrl}) center/cover`
            : "linear-gradient(135deg, #1e3a5f 0%, #0f2439 25%, #1a3654 50%, #0d1f33 75%, #162d47 100%)",
        }}
      >
        {/* Circuit pattern overlay */}
        {!coverUrl && (
          <div className="absolute inset-0 opacity-10">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="circuit" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
                  <path d="M10 10h10v10H10z" fill="none" stroke="#60a5fa" strokeWidth="0.5"/>
                  <circle cx="15" cy="15" r="2" fill="#60a5fa"/>
                  <path d="M20 15h20" stroke="#60a5fa" strokeWidth="0.5"/>
                  <circle cx="40" cy="15" r="1.5" fill="#60a5fa"/>
                  <path d="M40 15v20" stroke="#60a5fa" strokeWidth="0.5"/>
                  <path d="M15 20v15h10" stroke="#60a5fa" strokeWidth="0.5"/>
                  <circle cx="25" cy="35" r="2" fill="#60a5fa"/>
                  <path d="M25 37v10" stroke="#60a5fa" strokeWidth="0.5"/>
                  <circle cx="50" cy="45" r="1.5" fill="#60a5fa"/>
                  <path d="M42 35h8v10" stroke="#60a5fa" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#circuit)"/>
            </svg>
          </div>
        )}
        {/* Gradient overlay for readability */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/30 to-transparent" />

        {/* Cover Edit Button */}
        {isOwnProfile && (
          <label className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/50 text-white text-xs font-medium hover:bg-black/70 cursor-pointer transition-colors backdrop-blur-sm">
            <ImagePlus className="w-3.5 h-3.5" />
            Edit Cover
            <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
          </label>
        )}
      </div>

      {/* Profile Content */}
      <div className="px-8 pb-8 relative">
        <div className="flex flex-col md:flex-row items-start md:items-end gap-6">
          {/* Avatar */}
          <div className="relative z-10 group">
            <div className="w-32 h-32 rounded-2xl border-4 border-white bg-gray-100 overflow-hidden shadow-lg">
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center">
                  <span className="text-4xl font-bold text-white">
                    {name?.charAt(0)?.toUpperCase() || "?"}
                  </span>
                </div>
              )}
            </div>
            {isOwnProfile && (
              <label className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-gray-500 hover:text-indigo-600 cursor-pointer transition-colors opacity-0 group-hover:opacity-100">
                <Camera className="w-4 h-4" />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            )}
          </div>

          {/* Name + actions */}
          <div className="flex-1 pt-4 md:pt-0">
            <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
              {/* Level Badge */}
              <motion.div
                whileHover={{ scale: 1.05 }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${LEVEL_COLORS[level.level] || LEVEL_COLORS[1]} shadow-md`}
              >
                <Award className="w-3.5 h-3.5" />
                Lv.{level.level} · {level.title}
              </motion.div>
            </div>
            {headline && <p className="text-sm text-gray-600 mb-2">{headline}</p>}
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
              {collegeName && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {collegeName}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Joined {formatDate(joinedAt)}
              </span>
              {Object.entries(links).filter(([, v]) => v).map(([key, value]) => (
                <a
                  key={key}
                  href={value}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-indigo-500 hover:text-indigo-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> {key}
                </a>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {isOwnProfile ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onEditClick}
                className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                Edit Profile
              </motion.button>
            ) : onFollowToggle && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onFollowToggle}
                disabled={followLoading}
                className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50 ${
                  isFollowing
                    ? "bg-gray-100 text-gray-700 border border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                    : "bg-gradient-to-r from-indigo-500 to-violet-500 text-white"
                }`}
              >
                {followLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isFollowing ? (
                  <><UserCheck className="w-4 h-4" /> Following</>
                ) : (
                  <><UserPlus className="w-4 h-4" /> Follow</>
                )}
              </motion.button>
            )}
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="mt-6 mb-6">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
            <span>{level.currentXp.toLocaleString()} XP</span>
            {level.nextLevelXp && (
              <span>{level.nextLevelXp.toLocaleString()} XP for Lv.{level.level + 1}</span>
            )}
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${level.progress}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={`h-full rounded-full bg-gradient-to-r ${LEVEL_COLORS[level.level] || LEVEL_COLORS[1]}`}
            />
          </div>
        </div>

        {/* Quick Stats */}
        <div className={`grid grid-cols-2 gap-3 ${followCounts ? "sm:grid-cols-7" : "sm:grid-cols-5"}`}>
          {[
            { label: "Total XP", value: stats.totalXp.toLocaleString(), color: "text-indigo-600" },
            { label: "Global Rank", value: `#${stats.globalRank}`, color: "text-amber-600" },
            { label: "Day Streak", value: `${stats.dayStreak}d`, color: "text-orange-600" },
            { label: "Courses", value: stats.coursesDone.toString(), color: "text-emerald-600" },
            { label: "Projects", value: stats.projectsCompleted.toString(), color: "text-violet-600" },
            ...(followCounts ? [
              { label: "Followers", value: followCounts.followers.toString(), color: "text-pink-600" },
              { label: "Following", value: followCounts.following.toString(), color: "text-cyan-600" },
            ] : []),
          ].map((stat) => (
            <motion.div
              key={stat.label}
              whileHover={{ y: -2 }}
              className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100 hover:border-gray-200 transition-all"
            >
              <div className={`text-lg font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-[10px] text-gray-500 uppercase tracking-wider font-medium">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
