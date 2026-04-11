"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Loader2, Globe, Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import PageTransition from "@/components/ui/PageTransition";
import ProfileHero from "@/components/profile/ProfileHero";
import ProfileBio from "@/components/profile/ProfileBio";
import ProfileSkills from "@/components/profile/ProfileSkills";
import ProfileProjects from "@/components/profile/ProfileProjects";
import ProfileActivity from "@/components/profile/ProfileActivity";
import ProfileBadges from "@/components/profile/ProfileBadges";
import ProfileEducation from "@/components/profile/ProfileEducation";
import EditProfileModal, { ProfileFormData } from "@/components/profile/EditProfileModal";

interface FullProfile {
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
  skillTree: any;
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

export default function ProfilePage() {
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [followCounts, setFollowCounts] = useState({ followers: 0, following: 0 });
  const [profileVisibility, setProfileVisibility] = useState<"public" | "private">("public");
  const [visibilityLoading, setVisibilityLoading] = useState(false);

  const fetchProfile = () => {
    setLoading(true);
    apiFetch<FullProfile>("/api/user/profile/full")
      .then(setProfile)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Fetch follow counts and visibility whenever profile loads
  useEffect(() => {
    if (profile?.id) {
      apiFetch<{ followers: number; following: number }>(`/api/follow/counts/${profile.id}`)
        .then(setFollowCounts)
        .catch(() => {});
      apiFetch<{ visibility: "public" | "private" }>("/api/user/profile/visibility")
        .then(data => setProfileVisibility(data.visibility))
        .catch(() => {});
    }
  }, [profile?.id]);

  const toggleVisibility = async () => {
    const newVisibility = profileVisibility === "public" ? "private" : "public";
    setVisibilityLoading(true);
    try {
      await apiFetch("/api/user/profile/visibility", {
        method: "PUT",
        body: JSON.stringify({ visibility: newVisibility }),
      });
      setProfileVisibility(newVisibility);
    } catch (err) {
      console.error("Failed to update visibility", err);
    } finally {
      setVisibilityLoading(false);
    }
  };

  const handleSaveProfile = async (data: ProfileFormData) => {
    await apiFetch("/api/user/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
    fetchProfile();
  };

  const handleAvatarUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      try {
        const result = await apiFetch<{ avatarUrl: string }>("/api/user/profile/avatar", {
          method: "POST",
          body: JSON.stringify({ imageBase64: base64, contentType: file.type }),
        });
        setProfile(prev => prev ? { ...prev, avatarUrl: result.avatarUrl } : null);
      } catch (err) {
        console.error("Avatar upload failed", err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTogglePin = async (projectId: string) => {
    try {
      await apiFetch(`/api/user/projects/${projectId}/pin`, { method: "PUT" });
      fetchProfile();
    } catch (err) {
      console.error("Pin toggle failed", err);
    }
  };

  const handleCoverUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      try {
        const result = await apiFetch<{ coverUrl: string }>("/api/user/profile/cover", {
          method: "POST",
          body: JSON.stringify({ imageBase64: base64, contentType: file.type }),
        });
        setProfile(prev => prev ? { ...prev, coverUrl: result.coverUrl } : null);
      } catch (err) {
        console.error("Cover upload failed", err);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        >
          <Loader2 className="w-8 h-8 text-indigo-400" />
        </motion.div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gray-400">
        Failed to load profile
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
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
          isOwnProfile={true}
          onEditClick={() => setEditOpen(true)}
          onAvatarUpload={handleAvatarUpload}
          onCoverUpload={handleCoverUpload}
          followCounts={followCounts}
        />

        {/* Profile Visibility Toggle */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {profileVisibility === "public" ? (
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Globe className="w-4 h-4 text-emerald-600" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                <Lock className="w-4 h-4 text-amber-600" />
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Profile Visibility
              </p>
              <p className="text-xs text-gray-500">
                {profileVisibility === "public"
                  ? "Your profile is visible to everyone."
                  : "Only you can see your profile."}
              </p>
            </div>
          </div>
          <button
            onClick={toggleVisibility}
            disabled={visibilityLoading}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 ${
              profileVisibility === "public" ? "bg-emerald-500" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                profileVisibility === "public" ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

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

          {/* Right Column (wider) */}
          <div className="lg:col-span-2 space-y-6">
            <ProfileSkills skills={profile.skills} />
            <ProfileActivity codeActivity={profile.codeActivity} />
            <ProfileProjects
              projects={profile.projects}
              isOwnProfile={true}
              onTogglePin={handleTogglePin}
            />
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <EditProfileModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveProfile}
        initialData={{
          headline: profile.headline,
          bio: profile.bio,
          links: profile.links as any,
          interests: profile.interests,
          education: profile.education,
          experience: profile.experience,
        }}
      />
    </PageTransition>
  );
}
