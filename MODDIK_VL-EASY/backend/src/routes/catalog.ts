import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { boostSkills, recalcSkillTree } from "../lib/studentProgress.js";

export const catalogRouter = Router();

// GET /api/courses — requires auth
catalogRouter.get("/courses", requireAuth, async (_req, res) => {
  try {
    const { data, error } = await db.from("courses").select("*").order("order");
    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/courses/:courseId — requires auth, includes enrollment status + student count
catalogRouter.get("/courses/:courseId", requireAuth, async (req, res) => {
  try {
    const courseId = req.params.courseId as string;
    const uid = req.user!.id;

    const [courseResult, enrollmentResult, countResult] = await Promise.all([
      db.from("courses").select("*").eq("id", courseId).single(),
      db.from("course_enrollments").select("id").eq("user_id", uid).eq("course_id", courseId).maybeSingle(),
      db.from("course_enrollments").select("id", { count: "exact", head: true }).eq("course_id", courseId),
    ]);

    if (courseResult.error || !courseResult.data) { res.status(404).json({ error: "Course not found" }); return; }

    res.json({
      ...courseResult.data,
      enrolled: !!enrollmentResult.data,
      student_count: countResult.count ?? 0,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/courses/:courseId/enroll — enroll in a course (free or paid)
catalogRouter.post("/courses/:courseId/enroll", requireAuth, async (req, res) => {
  try {
    const courseId = req.params.courseId as string;
    const uid = req.user!.id;

    // Check course exists
    const { data: course, error: courseErr } = await db.from("courses").select("*").eq("id", courseId).single();
    if (courseErr || !course) { res.status(404).json({ error: "Course not found" }); return; }

    // Check if already enrolled
    const { data: existing } = await db.from("course_enrollments")
      .select("id").eq("user_id", uid).eq("course_id", courseId).maybeSingle();
    if (existing) { return res.json({ success: true, alreadyEnrolled: true }); }

    // For paid courses, payment integration would go here
    // For now, enroll directly (supports free courses + future payment hook)
    const paidAmount = course.is_free ? 0 : (course.discount_price ?? course.price ?? 0);

    const { error: insertErr } = await db.from("course_enrollments").insert({
      user_id: uid,
      course_id: courseId,
      paid_amount: paidAmount,
      currency: course.currency ?? "INR",
    });
    if (insertErr) throw insertErr;

    res.json({ success: true, alreadyEnrolled: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/courses/:courseId/modules — requires auth
catalogRouter.get("/courses/:courseId/modules", requireAuth, async (req, res) => {
  try {
    const courseId = req.params.courseId as string;
    const { data, error } = await db
      .from("course_modules")
      .select("*")
      .eq("course_id", courseId)
      .order("order");
    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/courses/:courseId/modules/:moduleId — requires auth
catalogRouter.get("/courses/:courseId/modules/:moduleId", requireAuth, async (req, res) => {
  try {
    const courseId = req.params.courseId as string;
    const moduleId = req.params.moduleId as string;
    const { data, error } = await db
      .from("course_modules")
      .select("*")
      .eq("id", moduleId)
      .eq("course_id", courseId)
      .single();
    if (error || !data) { res.status(404).json({ error: "Module not found" }); return; }
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quizzes — returns quizzes with per-user attempt data
catalogRouter.get("/quizzes", requireAuth, async (req, res) => {
  try {
    const uid = req.user!.id;

    // Fetch quizzes and user's attempts in parallel
    const [quizResult, attemptsResult] = await Promise.all([
      db.from("quizzes").select("*").order("created_at"),
      db.from("quiz_attempts").select("*").eq("user_id", uid),
    ]);

    if (quizResult.error) throw quizResult.error;
    if (attemptsResult.error) throw attemptsResult.error;

    // Build a map of quizId → best attempt data
    const attemptMap: Record<string, { score: number; attempts: number; bestTime: string }> = {};
    for (const a of attemptsResult.data) {
      const qid = a.quiz_id;
      if (!attemptMap[qid]) {
        attemptMap[qid] = { score: a.score, attempts: 1, bestTime: a.time_taken ?? "" };
      } else {
        attemptMap[qid].attempts += 1;
        if (a.score > attemptMap[qid].score) {
          attemptMap[qid].score = a.score;
        }
        if (a.time_taken && (!attemptMap[qid].bestTime || a.time_taken < attemptMap[qid].bestTime)) {
          attemptMap[qid].bestTime = a.time_taken;
        }
      }
    }

    const quizzes = quizResult.data.map((q: any) => {
      const attempt = attemptMap[q.id];
      return {
        id: q.id,
        title: q.title,
        questions: q.question_count,
        duration: q.duration,
        difficulty: q.difficulty,
        status: attempt ? "completed" as const : "available" as const,
        score: attempt?.score ?? null,
        attempts: attempt?.attempts ?? 0,
        bestTime: attempt?.bestTime ?? null,
      };
    });
    res.json(quizzes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/quizzes/:quizId/questions — requires auth, hides correct answers
catalogRouter.get("/quizzes/:quizId/questions", requireAuth, async (req, res) => {
  try {
    const quizId = req.params.quizId as string;
    const { data: quiz, error: quizError } = await db.from("quizzes").select("*").eq("id", quizId).single();
    if (quizError || !quiz) { res.status(404).json({ error: "Quiz not found" }); return; }

    const { data: questionsData, error: qError } = await db.from("quiz_questions")
      .select("*")
      .eq("quiz_id", quizId);
    if (qError) throw qError;

    const sorted = questionsData
      .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));

    const questions = sorted.map((q: any, i: number) => {
      return {
        id: i + 1,
        text: q.text,
        options: q.options,
        // Do NOT send correct answer or explanation — grading happens server-side on submit
      };
    });
    res.json(questions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quizzes/:quizId/submit — submit quiz answers, save attempt, award XP
catalogRouter.post("/quizzes/:quizId/submit", requireAuth, async (req, res) => {
  try {
    const uid = req.user!.id;
    const quizId = req.params.quizId as string;
    const { answers, timeTaken } = req.body as { answers: (number | null)[]; timeTaken: string };

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: "Missing answers array" });
    }

    // Fetch quiz to validate
    const { data: quizDoc, error: quizError } = await db.from("quizzes").select("*").eq("id", quizId).single();
    if (quizError || !quizDoc) {
      return res.status(404).json({ error: "Quiz not found" });
    }

    // Fetch questions to grade
    const { data: questionsData, error: qError } = await db.from("quiz_questions")
      .select("*")
      .eq("quiz_id", quizId);
    if (qError) throw qError;

    // Validate answers array length matches question count
    if (answers.length !== questionsData.length) {
      return res.status(400).json({ error: `Expected ${questionsData.length} answers, got ${answers.length}` });
    }

    // Validate each answer is null or a valid index
    for (let i = 0; i < answers.length; i++) {
      if (answers[i] !== null && (typeof answers[i] !== "number" || answers[i]! < 0 || answers[i]! > 10)) {
        return res.status(400).json({ error: `Invalid answer at index ${i}` });
      }
    }

    const sorted = questionsData
      .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));

    // Grade
    let correct = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (answers[i] === sorted[i].correct_index) correct++;
    }
    const total = sorted.length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Save attempt
    const { error: insertError } = await db.from("quiz_attempts").insert({
      user_id: uid,
      quiz_id: quizId,
      answers,
      correct,
      total,
      score,
      time_taken: timeTaken ?? null,
      created_at: new Date().toISOString(),
    });
    if (insertError) throw insertError;

    // Award XP based on score (10 XP per correct answer)
    const xpEarned = correct * 10;
    if (xpEarned > 0) {
      const { data: student } = await db.from("students").select("xp").eq("id", uid).single();
      if (student) {
        const currentXp = student.xp ?? 0;
        await db.from("students").update({ xp: currentXp + xpEarned }).eq("id", uid);
      }
    }

    // Update skill proficiency and skill tree based on quiz topic
    const quizTitle = quizDoc.title ?? "";
    const skillPoints = Math.max(1, Math.round(score / 15)); // 1-7 points based on score
    await boostSkills(uid, quizTitle, skillPoints);
    await recalcSkillTree(uid);

    // Return results with correct answers and explanations for review
    const reviewData = sorted.map((q: any, i: number) => ({
      correct_index: q.correct_index,
      explanation: q.explanation ?? "",
      user_answer: answers[i] ?? null,
    }));

    return res.json({ correct, total, score, xpEarned, review: reviewData });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/search — requires auth
catalogRouter.get("/search", requireAuth, async (req, res) => {
  try {
    const q = (req.query.q as string || "").toLowerCase();
    if (!q) return res.json({ courses: [] });

    const { data, error } = await db.from("courses").select("*");
    if (error) throw error;

    const courses = data.filter((c: any) =>
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
    );

    res.json({ courses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
