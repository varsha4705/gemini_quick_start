import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { boostSkills, recalcSkillTree } from "../lib/studentProgress.js";

export const progressRouter = Router();
progressRouter.use(requireAuth);

// GET /api/progress — all completed modules for the user
progressRouter.get("/", async (req, res) => {
  try {
    const { data, error } = await db.from("progress").select("*").eq("user_id", req.user!.id).single();
    if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows
    res.json({ completed_modules: data?.completed_modules ?? {} });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/progress/:courseId — module statuses for a course
progressRouter.get("/:courseId", async (req, res) => {
  try {
    const { courseId } = req.params;

    // Fetch user progress + course modules in parallel
    const [progressResult, modulesResult] = await Promise.all([
      db.from("progress").select("*").eq("user_id", req.user!.id).single(),
      db.from("course_modules").select("*").eq("course_id", courseId).order("order"),
    ]);

    // PGRST116 = no rows found, which is fine (no progress yet)
    if (progressResult.error && progressResult.error.code !== "PGRST116") throw progressResult.error;
    if (modulesResult.error) throw modulesResult.error;

    const completedModules = progressResult.data?.completed_modules ?? {};

    const modules = modulesResult.data.map((m: any) => {
      return {
        moduleId: m.id,
        title: m.title,
        order: m.order,
        xp: m.xp ?? 0,
        duration: m.duration ?? "",
        hasPractice: !!m.practice,
        status: "locked" as "completed" | "active" | "locked",
      };
    });

    // Determine statuses: completed modules keep status, first non-completed = active, rest locked
    let foundActive = false;
    for (const mod of modules) {
      const key = `${courseId}__${mod.moduleId}`;
      if (completedModules[key]) {
        mod.status = "completed";
      } else if (!foundActive) {
        mod.status = "active";
        foundActive = true;
      }
      // else stays "locked"
    }

    const completedCount = modules.filter((m: any) => m.status === "completed").length;

    res.json({
      completedCount,
      totalCount: modules.length,
      modules,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/progress/:courseId/:moduleId/complete — mark a module complete
progressRouter.post("/:courseId/:moduleId/complete", async (req, res) => {
  try {
    const { courseId, moduleId } = req.params;
    const uid = req.user!.id;
    const key = `${courseId}__${moduleId}`;

    // Check if already completed (idempotent)
    const { data: progressData, error: progressError } = await db.from("progress").select("*").eq("user_id", uid).single();
    if (progressError && progressError.code !== "PGRST116") throw progressError;

    const completedModules = progressData?.completed_modules ?? {};
    if (completedModules[key]) {
      const { data: studentData } = await db.from("students").select("xp").eq("id", uid).single();
      return res.json({
        success: true,
        xpEarned: 0,
        totalXp: studentData?.xp ?? 0,
        courseCompleted: false,
        alreadyCompleted: true,
      });
    }

    // Validate module exists
    const { data: moduleDoc, error: moduleError } = await db
      .from("course_modules")
      .select("*")
      .eq("id", moduleId)
      .eq("course_id", courseId)
      .single();
    if (moduleError || !moduleDoc) {
      return res.status(404).json({ error: "Module not found" });
    }

    const moduleOrder = moduleDoc.order ?? 1;
    const xpEarned = moduleDoc.xp ?? 0;

    // Check sequential unlock — previous module must be completed (skip for first)
    if (moduleOrder > 1) {
      const { data: allModules, error: allModError } = await db
        .from("course_modules")
        .select("*")
        .eq("course_id", courseId)
        .order("order");
      if (allModError) throw allModError;

      const prevModule = allModules.find((m: any) => m.order === moduleOrder - 1);
      if (prevModule) {
        const prevKey = `${courseId}__${prevModule.id}`;
        if (!completedModules[prevKey]) {
          return res.status(400).json({ error: "Previous module not completed yet" });
        }
      }
    }

    // Save completion — read existing, merge, then upsert
    const updatedCompleted = {
      ...completedModules,
      [key]: {
        completed_at: new Date().toISOString(),
        xp_earned: xpEarned,
      },
    };

    const { error: upsertError } = await db.from("progress").upsert({
      user_id: uid,
      completed_modules: updatedCompleted,
    });
    if (upsertError) throw upsertError;

    // Update student XP
    await db.rpc("increment_student_field", { student_id: uid, field_name: "xp", amount: xpEarned });

    // Update day streak
    const { data: student, error: studentError } = await db.from("students").select("*").eq("id", uid).single();
    if (studentError) throw studentError;

    const today = new Date().toISOString().slice(0, 10);
    const lastActive = student.last_active ? student.last_active.slice(0, 10) : null;

    if (lastActive !== today) {
      const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      const newStreak = lastActive === yesterday ? (student.day_streak ?? 0) + 1 : 1;
      await db.from("students").update({ day_streak: newStreak, last_active: new Date().toISOString() }).eq("id", uid);
    }

    // Check if all modules in course are now completed
    const { data: allModulesData, error: allModError } = await db
      .from("course_modules")
      .select("*")
      .eq("course_id", courseId);
    if (allModError) throw allModError;

    const totalModules = allModulesData.length;
    const completedInCourse = allModulesData.filter(
      (m: any) => updatedCompleted[`${courseId}__${m.id}`]
    ).length;

    let courseCompleted = false;
    if (completedInCourse === totalModules) {
      courseCompleted = true;
      await db.rpc("increment_student_field", { student_id: uid, field_name: "courses_done", amount: 1 });
    }

    // Update skill proficiency and skill tree
    const { data: courseDoc } = await db.from("courses").select("*").eq("id", courseId).single();
    const courseTitle = courseDoc?.title ?? "";
    const moduleTitle = moduleDoc.title ?? "";
    const topicTitle = moduleTitle || courseTitle;
    await boostSkills(uid, topicTitle, 5);
    await recalcSkillTree(uid);

    if (courseCompleted) {
      await db.rpc("increment_student_field", { student_id: uid, field_name: "courses_done", amount: 1 });
    }

    const { data: updatedStudent } = await db.from("students").select("*").eq("id", uid).single();

    res.json({
      success: true,
      xpEarned,
      totalXp: updatedStudent?.xp ?? 0,
      courseCompleted,
      alreadyCompleted: false,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
