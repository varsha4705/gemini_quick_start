import { Router } from "express";
import { db } from "../lib/supabase.js";
import { optionalAuth } from "../lib/authMiddleware.js";

export const profileRouter = Router();

// ── Badge definitions ───────────────────────────────────────────────
const BADGE_DEFINITIONS = [
  { id: "first_simulation", label: "First Simulation", icon: "play-circle", description: "Ran your first Verilog simulation" },
  { id: "streak_7", label: "7-Day Streak", icon: "flame", description: "Coded for 7 consecutive days" },
  { id: "streak_30", label: "30-Day Streak", icon: "flame-kindling", description: "Coded for 30 consecutive days" },
  { id: "course_master", label: "Course Master", icon: "graduation-cap", description: "Completed an entire course" },
  { id: "xp_1000", label: "XP Milestone", icon: "star", description: "Earned 1,000 XP" },
  { id: "xp_5000", label: "XP Legend", icon: "gem", description: "Earned 5,000 XP" },
  { id: "top_10", label: "Top 10 Global", icon: "trophy", description: "Reached top 10 in global leaderboard" },
  { id: "project_5", label: "Builder", icon: "wrench", description: "Completed 5 projects" },
  { id: "rtl_expert", label: "RTL Guru", icon: "zap", description: "Expert level in RTL Coding skill" },
];

// ── XP Level Thresholds ─────────────────────────────────────────────
const LEVELS = [
  { level: 1, xp: 0, title: "Apprentice" },
  { level: 2, xp: 500, title: "Circuit Trainee" },
  { level: 3, xp: 1500, title: "Logic Designer" },
  { level: 4, xp: 3000, title: "RTL Engineer" },
  { level: 5, xp: 5000, title: "Synthesis Specialist" },
  { level: 6, xp: 8000, title: "Verification Expert" },
  { level: 7, xp: 12000, title: "Chip Architect" },
  { level: 8, xp: 18000, title: "VLSI Master" },
  { level: 9, xp: 25000, title: "Silicon Legend" },
];

function computeLevel(xp: number) {
  let current = LEVELS[0];
  for (const l of LEVELS) {
    if (xp >= l.xp) current = l;
    else break;
  }
  const nextLevel = LEVELS.find(l => l.xp > xp);
  return {
    level: current.level,
    title: current.title,
    currentXp: xp,
    nextLevelXp: nextLevel?.xp ?? null,
    nextLevelTitle: nextLevel?.title ?? null,
    progress: nextLevel ? Math.round(((xp - current.xp) / (nextLevel.xp - current.xp)) * 100) : 100,
  };
}

function computeBadges(student: Record<string, any>, rank: number, projectCount: number) {
  const earned: { id: string; label: string; icon: string; description: string; earnedAt: string }[] = [];
  const xp = student.xp ?? 0;
  const streak = student.day_streak ?? 0;
  const coursesDone = student.courses_done ?? 0;
  const skills = Array.isArray(student.skills) ? student.skills : [];

  const now = new Date().toISOString();

  if (xp >= 1000) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "xp_1000")!, earnedAt: now });
  if (xp >= 5000) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "xp_5000")!, earnedAt: now });
  if (streak >= 7) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "streak_7")!, earnedAt: now });
  if (streak >= 30) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "streak_30")!, earnedAt: now });
  if (coursesDone >= 1) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "course_master")!, earnedAt: now });
  if (rank <= 10 && rank > 0) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "top_10")!, earnedAt: now });
  if (projectCount >= 5) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "project_5")!, earnedAt: now });

  const rtlSkill = skills.find((s: any) => s.skill === "RTL Coding");
  if (rtlSkill && rtlSkill.value >= 90) earned.push({ ...BADGE_DEFINITIONS.find(b => b.id === "rtl_expert")!, earnedAt: now });

  return { earned, total: BADGE_DEFINITIONS.length };
}

function computeSkillLevel(value: number): string {
  if (value >= 80) return "Expert";
  if (value >= 55) return "Advanced";
  if (value >= 30) return "Intermediate";
  return "Beginner";
}

// ── GET /api/profile/:userId — public with optional auth ────────────
profileRouter.get("/:userId", optionalAuth, async (req, res) => {
  try {
    const userId = req.params.userId as string;
    const viewerId = req.user?.id;

    // Fetch all data in parallel
    const [{ data: profile, error: profileErr }, { data: student }, { data: projectRows }] = await Promise.all([
      db.from("profiles").select("*").eq("id", userId).single(),
      db.from("students").select("*").eq("id", userId).single(),
      db.from("projects").select("*").eq("student_id", userId),
    ]);

    if (profileErr || !profile) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }

    // Check profile visibility — private profiles are only visible to the owner
    const visibility = profile.profile_visibility ?? "public";
    if (visibility === "private" && viewerId !== userId) {
      res.status(403).json({ error: "This profile is private" });
      return;
    }

    const studentData = student ?? {} as any;

    // Compute rank
    const { data: allStudents } = await db.from("students").select("id, xp").order("xp", { ascending: false });
    const rank = (allStudents ?? []).findIndex(d => d.id === userId) + 1;

    // Projects
    const projects = (projectRows ?? [])
      .map(p => ({ id: p.id, title: p.title, description: p.description, status: p.status, xp: p.xp, badge: p.badge, pinned: p.pinned ?? false, createdAt: p.created_at ?? "" }))
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return a.createdAt.localeCompare(b.createdAt);
      });

    // Skills with levels
    const rawSkills = studentData.skills ?? [];
    const skills = rawSkills.map((s: any) => ({
      ...s,
      level: computeSkillLevel(s.value),
    }));

    // Badges
    const badges = computeBadges(studentData, rank, projects.length);

    // Level
    const level = computeLevel(studentData.xp ?? 0);

    // Streak
    let currentStreak = studentData.day_streak ?? 0;

    // Code activity
    const codeActivity = studentData.code_activity ?? [];

    // College name
    let collegeName: string | null = null;
    if (studentData.college_id) {
      const { data: college } = await db.from("colleges").select("name").eq("id", studentData.college_id).single();
      collegeName = college?.name ?? null;
    }

    res.json({
      // Identity
      id: userId,
      name: profile.name ?? "Unknown",
      role: profile.role ?? "student",
      headline: profile.headline ?? "",
      bio: profile.bio ?? "",
      avatarUrl: profile.avatar_url ?? null,
      coverUrl: profile.cover_url ?? null,
      links: profile.links ?? {},
      interests: profile.interests ?? [],
      education: profile.education ?? [],
      experience: profile.experience ?? [],
      collegeName,
      joinedAt: profile.created_at ?? "",

      // Stats
      stats: {
        totalXp: studentData.xp ?? 0,
        globalRank: rank || 1,
        dayStreak: currentStreak,
        coursesDone: studentData.courses_done ?? 0,
        projectsCompleted: projects.filter(p => p.status === "completed").length,
      },

      // Level
      level,

      // Skills
      skills,

      // Skill tree
      skillTree: studentData.skill_tree ?? null,

      // Projects
      projects,

      // Code activity heatmap
      codeActivity,

      // Badges
      badges,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export { BADGE_DEFINITIONS, LEVELS, computeLevel, computeBadges, computeSkillLevel };
