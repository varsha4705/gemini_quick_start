import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";

export const leaderboardRouter = Router();
leaderboardRouter.use(requireAuth);

// GET /api/leaderboard — college-scoped leaderboard
leaderboardRouter.get("/", async (req, res) => {
  try {
    const uid = req.user!.id;

    // 1. Get the current user's college_id
    const { data: studentData, error: studentError } = await db
      .from("students")
      .select("*")
      .eq("id", uid)
      .single();

    if (studentError || !studentData) {
      res.status(404).json({ error: "Student record not found" });
      return;
    }
    const collegeId = studentData.college_id;
    if (!collegeId) {
      res.status(400).json({ error: "No college associated with this student" });
      return;
    }

    // 2. Fetch all students in the same college
    const { data: collegeStudents, error: collegeError } = await db
      .from("students")
      .select("*")
      .eq("college_id", collegeId);

    if (collegeError) throw collegeError;

    if (!collegeStudents || collegeStudents.length === 0) {
      res.json([]);
      return;
    }

    // 3. For each student, gather stats from student doc + quiz_attempts + profile
    const leaderboard = await Promise.all(
      collegeStudents.map(async (student: any) => {
        const studentId = student.id;

        // Quiz attempts — keyed by user_id in our schema
        const { data: attemptsData } = await db
          .from("quiz_attempts")
          .select("*")
          .eq("user_id", studentId);

        const uniqueQuizIds = new Set<string>();
        let totalScore = 0;
        let attemptCount = 0;

        for (const attempt of attemptsData || []) {
          uniqueQuizIds.add(attempt.quiz_id);
          totalScore += attempt.score ?? 0;
          attemptCount += 1;
        }

        // Profile
        const { data: profileData } = await db
          .from("profiles")
          .select("name, avatar_url")
          .eq("id", studentId)
          .single();

        const profile = profileData || { name: null as string | null, avatar_url: null as string | null };

        return {
          userId: studentId,
          name: profile.name || "Student",
          avatarUrl: profile.avatar_url || null,
          totalXp: student.xp ?? 0,
          quizzesDone: uniqueQuizIds.size,
          avgScore: attemptCount > 0 ? Math.round(totalScore / attemptCount) : 0,
          dayStreak: student.day_streak ?? 0,
          coursesDone: student.courses_done ?? 0,
        };
      })
    );

    // 4. Sort by totalXp descending and assign ranks
    leaderboard.sort((a, b) => b.totalXp - a.totalXp);

    const ranked = leaderboard.map((entry, index) => ({
      rank: index + 1,
      ...entry,
    }));

    res.json(ranked);
  } catch (err: any) {
    console.error("[leaderboard] error:", err.message);
    res.status(500).json({ error: "Failed to load leaderboard" });
  }
});
