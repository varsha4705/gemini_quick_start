"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { apiFetch, API_BASE } from "@/lib/api";
import { getUser, getToken } from "@/lib/auth";
import ProfileHero from "@/components/profile/ProfileHero";
import ProfileBio from "@/components/profile/ProfileBio";
import ProfileSkills from "@/components/profile/ProfileSkills";
import ProfileProjects from "@/components/profile/ProfileProjects";
import ProfileActivity from "@/components/profile/ProfileActivity";
import ProfileBadges from "@/components/profile/ProfileBadges";
import ProfileEducation from "@/components/profile/ProfileEducation";

interface PublicProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  headline: string;
  bio: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  links: Record<string, string>;
  interests: string[];
  education: { institution: string; degree: string; specialization?: string; year?: string }[];
  experience: { company: string; role: string; duration?: string; description?: string }[];
  collegeName: string | null;
  joinedAt: string;
  stats: {
    totalXp: number;
    globalRank: number;
    dayStreak: number;
    coursesDone: number;
    projectsCompleted: number;
  };
  level: {
    level: number;
    title: string;
    currentXp: number;
    nextLevelXp: number | null;
    progress: number;
  };
  skills: { skill: string; value: number; level: string }[];
  projects: {
    id: string;
    title: string;
    description: string;
    status: string;
    xp: number;
    badge?: string;
    pinned: boolean;
    createdAt: string;
  }[];
  codeActivity: { week: number; day: number; value: number }[];
  badges: {
    earned: { id: string; label: string; icon: string; description: string; earnedAt: string }[];
    total: number;
  };
}

export default function PublicProfilePage() {
  const params = useParams();
  const userId = params.userId as string;
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Follow state
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followCounts, setFollowCounts] = useState({ followers: 0, following: 0 });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  useEffect(() => {
    if (!userId) return;

    const me = getUser();
    const loggedIn = !!me?.id;
    if (loggedIn) {
      setIsLoggedIn(true);
      if (me!.id === userId) setIsOwnProfile(true);
    }

    // Fetch profile — uses apiFetch which sends token if available.
    // The backend uses optionalAuth so this works for both logged-in and anonymous users.
    // We need to handle 403 (private profile) without the auto-redirect for 401.
    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    fetch(`${API_BASE}/api/profile/${userId}`, { headers })
      .then(async res => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Profile not found");
        }
        return res.json();
      })
      .then(setProfile)
      .catch(err => setError(err.message ?? "Profile not found"))
      .finally(() => setLoading(false));

    // Follow counts are public — no auth needed
    fetch(`${API_BASE}/api/follow/counts/${userId}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setFollowCounts(data); })
      .catch(() => {});

    // Follow status requires auth
    if (loggedIn && me!.id !== userId) {
      apiFetch<{ following: boolean }>(`/api/follow/status/${userId}`)
        .then(data => setIsFollowing(data.following))
        .catch(() => {});
    }
  }, [userId]);

  const handleFollowToggle = async () => {
    if (!isLoggedIn || isOwnProfile) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await apiFetch(`/api/follow/${userId}`, { method: "DELETE" });
        setIsFollowing(false);
        setFollowCounts(prev => ({ ...prev, followers: Math.max(0, prev.followers - 1) }));
      } else {
        await apiFetch(`/api/follow/${userId}`, { method: "POST" });
        setIsFollowing(true);
        setFollowCounts(prev => ({ ...prev, followers: prev.followers + 1 }));
      }
    } catch (err) {
      console.error("Follow toggle failed", err);
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        >
          <Loader2 className="w-8 h-8 text-indigo-400" />
        </motion.div>
      </div>
    );
  }

  if (error || !profile) {
    const isPrivate = error?.toLowerCase().includes("private");
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
          {isPrivate ? (
            <svg className="w-10 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          ) : (
            <Search className="w-10 h-10 text-gray-300" />
          )}
        </div>
        <h1 className="text-xl font-bold text-gray-900">
          {isPrivate ? "Private Profile" : "Profile Not Found"}
        </h1>
        <p className="text-sm text-gray-500 text-center max-w-sm">
          {isPrivate
            ? "This user has set their profile to private. Only they can view their profile."
            : "This user profile doesn\u2019t exist."}
        </p>
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to VL-EASY
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Minimal Top Bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-lg font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 uppercase">
            VL-EASY
          </span>
          <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">Profile</span>
        </Link>
        {isLoggedIn ? (
          <Link
            href="/dashboard/college"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Sign In
          </Link>
        )}
      </div>

      {/* Profile Content */}
      <div className="max-w-5xl mx-auto p-6 space-y-6 pb-12">
        {/* Hero */}
        <ProfileHero
          name={profile.name}
          headline={profile.headline}
          avatarUrl={profile.avatarUrl}
          coverUrl={profile.coverUrl}
          collegeName={profile.collegeName}
          joinedAt={profile.joinedAt}
          level={profile.level}
          stats={profile.stats}
          links={profile.links}
          isOwnProfile={isOwnProfile}
          followCounts={followCounts}
          isFollowing={isFollowing}
          followLoading={followLoading}
          onFollowToggle={isLoggedIn && !isOwnProfile ? handleFollowToggle : undefined}
        />

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            <ProfileBio
              bio={profile.bio}
              interests={profile.interests}
            />
            <ProfileBadges badges={profile.badges} />
            <ProfileEducation
              education={profile.education}
              experience={profile.experience}
            />
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-6">
            <ProfileSkills skills={profile.skills} />
            <ProfileActivity codeActivity={profile.codeActivity} />
            <ProfileProjects
              projects={profile.projects}
              isOwnProfile={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
