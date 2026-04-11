import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { uploadLimiter } from "../lib/rateLimiter.js";

export const userRouter = Router();
userRouter.use(requireAuth);

const DEFAULT_SKILLS = [
  { skill: "Logic Design", value: 0 },
  { skill: "Timing", value: 0 },
  { skill: "Debugging", value: 0 },
  { skill: "Synthesis", value: 0 },
  { skill: "Testbench", value: 0 },
  { skill: "RTL Coding", value: 0 },
];

const DEFAULT_SKILL_TREE = {
  nodes: [
    { id: 1, label: "Digital Basics", status: "active", x: 50, y: 20 },
    { id: 2, label: "Logic Gates", status: "locked", x: 20, y: 35 },
    { id: 3, label: "Boolean Algebra", status: "locked", x: 80, y: 35 },
    { id: 4, label: "Combinational", status: "locked", x: 30, y: 52 },
    { id: 5, label: "Sequential", status: "locked", x: 70, y: 52 },
    { id: 6, label: "Verilog Basics", status: "locked", x: 20, y: 70 },
    { id: 7, label: "FSM Design", status: "locked", x: 50, y: 70 },
    { id: 8, label: "FPGA Arch", status: "locked", x: 80, y: 70 },
    { id: 9, label: "Advanced RTL", status: "locked", x: 50, y: 88 },
  ],
  edges: [{ from: 1, to: 2 }, { from: 1, to: 3 }, { from: 2, to: 4 }, { from: 3, to: 5 }, { from: 4, to: 6 }, { from: 4, to: 7 }, { from: 5, to: 7 }, { from: 5, to: 8 }, { from: 6, to: 9 }, { from: 7, to: 9 }, { from: 8, to: 9 }],
};

// GET /api/user/stats
userRouter.get("/stats", async (req, res) => {
  const { data: student, error } = await db.from("students").select("*").eq("id", req.user!.id).single();
  if (error || !student) { res.status(404).json({ error: "Student record not found" }); return; }

  let currentStreak = student.day_streak ?? 0;
  const today = new Date().toISOString().slice(0, 10);
  const lastActive = student.last_active ? student.last_active.slice(0, 10) : null;

  if (lastActive !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    currentStreak = lastActive === yesterday ? currentStreak + 1 : 1;
    db.from("students").update({ day_streak: currentStreak, last_active: new Date().toISOString() }).eq("id", req.user!.id).then(() => {});
  }

  // Compute global rank
  const { data: allStudents } = await db.from("students").select("id, xp").order("xp", { ascending: false });
  const rank = (allStudents ?? []).findIndex(d => d.id === req.user!.id) + 1;

  res.json({
    totalXp: student.xp ?? 0,
    dayStreak: currentStreak,
    globalRank: rank || 1,
    coursesDone: student.courses_done ?? 0,
  });
});

// GET /api/user/skills
userRouter.get("/skills", async (req, res) => {
  const { data } = await db.from("students").select("skills").eq("id", req.user!.id).single();
  res.json(Array.isArray(data?.skills) ? data.skills : DEFAULT_SKILLS);
});

// GET /api/user/projects
userRouter.get("/projects", async (req, res) => {
  const { data: rows } = await db.from("projects").select("*").eq("student_id", req.user!.id);

  const projects = (rows ?? [])
    .map(p => ({ id: p.id, title: p.title, description: p.description, status: p.status, xp: p.xp, badge: p.badge, _created: p.created_at ?? "" }))
    .sort((a, b) => a._created.localeCompare(b._created))
    .map(({ _created, ...rest }) => rest);
  res.json(projects);
});

// GET /api/user/active-mission — dynamically computed from progress
userRouter.get("/active-mission", async (req, res) => {
  try {
    const uid = req.user!.id;

    // Fetch all courses ordered by their sequence
    const { data: courses } = await db.from("courses").select("*").order("order", { ascending: true });
    if (!courses || courses.length === 0) return res.json(null);

    // Fetch user progress
    const { data: progress } = await db.from("progress").select("*").eq("id", uid).single();
    const completedModules = progress?.completed_modules ?? {};

    // Find the first course with an incomplete module
    for (const course of courses) {
      const courseId = course.id;

      const { data: modules } = await db
        .from("course_modules")
        .select("*")
        .eq("course_id", courseId)
        .order("order", { ascending: true });

      if (!modules || modules.length === 0) continue;

      const totalModules = modules.length;
      const completedCount = modules.filter(
        (m) => completedModules[`${courseId}__${m.id}`]
      ).length;

      // Skip fully completed courses
      if (completedCount >= totalModules) continue;

      // Find the first incomplete module (the "active" one)
      const activeModule = modules.find(
        (m) => !completedModules[`${courseId}__${m.id}`]
      );

      if (!activeModule) continue;

      // Determine step label
      const activeOrder = (activeModule as any).order ?? 1;
      const stepLabel = (activeModule as any).title ?? `Module ${activeOrder}`;

      return res.json({
        title: course.title,
        description: course.description ?? `Continue your progress in ${course.title}`,
        currentStep: completedCount + 1,
        totalSteps: totalModules,
        stepLabel,
        progressPercent: Math.round((completedCount / totalModules) * 100),
        lastUpdated: progress?.completed_modules
          ? "In progress"
          : "Not started",
        projectId: `${courseId}/${activeModule.id}`,
      });
    }

    // All courses completed
    return res.json(null);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/user/skill-tree
userRouter.get("/skill-tree", async (req, res) => {
  const { data } = await db.from("students").select("skill_tree").eq("id", req.user!.id).single();
  res.json(data?.skill_tree ?? DEFAULT_SKILL_TREE);
});

// GET /api/user/profile — name, role, college name, xp for topbar
userRouter.get("/profile", async (req, res) => {
  try {
    const [{ data: profile }, { data: student }] = await Promise.all([
      db.from("profiles").select("*").eq("id", req.user!.id).single(),
      db.from("students").select("*").eq("id", req.user!.id).single(),
    ]);

    let collegeName: string | null = null;
    if (student?.college_id) {
      const { data: college } = await db.from("colleges").select("name").eq("id", student.college_id).single();
      collegeName = college?.name ?? null;
    }

    res.json({
      name: profile?.name ?? req.user!.name,
      email: profile?.email ?? req.user!.email,
      role: profile?.role ?? req.user!.role,
      collegeName,
      xp: student?.xp ?? 0,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/user/code-activity — heatmap data from student doc
userRouter.get("/code-activity", async (req, res) => {
  try {
    const { data } = await db.from("students").select("code_activity").eq("id", req.user!.id).single();
    res.json(data?.code_activity ?? []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/user/profile/full — aggregated profile for profile page
userRouter.get("/profile/full", async (req, res) => {
  try {
    const uid = req.user!.id;

    const [{ data: profile }, { data: student }, { data: projectRows }] = await Promise.all([
      db.from("profiles").select("*").eq("id", uid).single(),
      db.from("students").select("*").eq("id", uid).single(),
      db.from("projects").select("*").eq("student_id", uid),
    ]);

    const profileData = profile ?? {} as any;
    const studentData = student ?? {} as any;

    // Rank
    const { data: allStudents } = await db.from("students").select("id, xp").order("xp", { ascending: false });
    const rank = (allStudents ?? []).findIndex(d => d.id === uid) + 1;

    // Projects
    const projects = (projectRows ?? [])
      .map(p => ({ id: p.id, title: p.title, description: p.description, status: p.status, xp: p.xp, badge: p.badge, pinned: p.pinned ?? false, createdAt: p.created_at ?? "" }))
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return a.createdAt.localeCompare(b.createdAt);
      });

    // Skills with levels
    const rawSkills = Array.isArray(studentData.skills) ? studentData.skills : DEFAULT_SKILLS;
    const skillLevelFn = (v: number) => v >= 80 ? "Expert" : v >= 55 ? "Advanced" : v >= 30 ? "Intermediate" : "Beginner";
    const skills = rawSkills.map((s: any) => ({ ...s, level: skillLevelFn(s.value) }));

    // Badges
    const { computeBadges, computeLevel } = await import("./profile.js");
    const badges = computeBadges(studentData, rank, projects.length);
    const level = computeLevel(studentData.xp ?? 0);

    // College name
    let collegeName: string | null = null;
    if (studentData.college_id) {
      const { data: college } = await db.from("colleges").select("name").eq("id", studentData.college_id).single();
      collegeName = college?.name ?? null;
    }

    res.json({
      id: uid,
      name: profileData.name ?? req.user!.name,
      email: profileData.email ?? req.user!.email,
      role: profileData.role ?? req.user!.role,
      headline: profileData.headline ?? "",
      bio: profileData.bio ?? "",
      avatarUrl: profileData.avatar_url ?? null,
      coverUrl: profileData.cover_url ?? null,
      links: profileData.links ?? {},
      interests: profileData.interests ?? [],
      education: profileData.education ?? [],
      experience: profileData.experience ?? [],
      collegeName,
      joinedAt: profileData.created_at ?? "",
      stats: {
        totalXp: studentData.xp ?? 0,
        globalRank: rank || 1,
        dayStreak: studentData.day_streak ?? 0,
        coursesDone: studentData.courses_done ?? 0,
        projectsCompleted: projects.filter(p => p.status === "completed").length,
      },
      level,
      skills,
      skillTree: studentData.skill_tree ?? DEFAULT_SKILL_TREE,
      projects,
      codeActivity: studentData.code_activity ?? [],
      badges,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/user/profile — update editable profile fields
userRouter.put("/profile", async (req, res) => {
  try {
    const uid = req.user!.id;
    const { headline, bio, links, interests, education, experience } = req.body;

    const updates: Record<string, any> = {};
    if (headline !== undefined) {
      if (typeof headline !== "string" || headline.length > 200) {
        res.status(400).json({ error: "Headline must be a string under 200 characters" }); return;
      }
      updates.headline = headline;
    }
    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 2000) {
        res.status(400).json({ error: "Bio must be a string under 2000 characters" }); return;
      }
      updates.bio = bio;
    }
    if (links !== undefined) {
      if (typeof links !== "object" || links === null || Array.isArray(links)) {
        res.status(400).json({ error: "Links must be an object" }); return;
      }
      updates.links = links;
    }
    if (interests !== undefined) {
      if (!Array.isArray(interests) || interests.length > 20) {
        res.status(400).json({ error: "Interests must be an array of max 20 items" }); return;
      }
      updates.interests = interests;
    }
    if (education !== undefined) {
      if (!Array.isArray(education) || education.length > 10) {
        res.status(400).json({ error: "Education must be an array of max 10 items" }); return;
      }
      updates.education = education;
    }
    if (experience !== undefined) {
      if (!Array.isArray(experience) || experience.length > 10) {
        res.status(400).json({ error: "Experience must be an array of max 10 items" }); return;
      }
      updates.experience = experience;
    }
    updates.updated_at = new Date().toISOString();

    await db.from("profiles").update(updates).eq("id", uid);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── Upload validation ──────────────────────────────────────────────
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB decoded

// POST /api/user/profile/avatar — upload profile photo via Supabase Storage
userRouter.post("/profile/avatar", uploadLimiter, async (req, res) => {
  try {
    const uid = req.user!.id;
    const { imageBase64, contentType } = req.body;

    if (!imageBase64 || !contentType) {
      res.status(400).json({ error: "imageBase64 and contentType are required" });
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
      res.status(400).json({ error: "Only JPEG, PNG, and WebP images are allowed" });
      return;
    }

    const buffer = Buffer.from(imageBase64, "base64");
    if (buffer.length > MAX_IMAGE_BYTES) {
      res.status(400).json({ error: "Image too large (max 2MB)" });
      return;
    }

    const { supabase, AVATAR_BUCKET, isSupabaseConfigured } = await import("../lib/supabase.js");
    if (!isSupabaseConfigured()) {
      res.status(503).json({ error: "File storage is not configured" });
      return;
    }

    const ext = contentType.split("/")[1] ?? "jpg";
    const fileName = `${uid}.${ext}`;

    const { error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(fileName, buffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      res.status(500).json({ error: "Failed to upload avatar" });
      return;
    }

    const { data: urlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(fileName);

    const avatarUrl = urlData.publicUrl;

    // Save URL to profile
    await db.from("profiles").update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() }).eq("id", uid);

    res.json({ avatarUrl });
  } catch (err: any) {
    console.error("[user] avatar upload error:", err.message);
    res.status(500).json({ error: "Failed to upload avatar" });
  }
});

// POST /api/user/profile/cover — upload cover image via Supabase Storage
userRouter.post("/profile/cover", uploadLimiter, async (req, res) => {
  try {
    const uid = req.user!.id;
    const { imageBase64, contentType } = req.body;

    if (!imageBase64 || !contentType) {
      res.status(400).json({ error: "imageBase64 and contentType are required" });
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
      res.status(400).json({ error: "Only JPEG, PNG, and WebP images are allowed" });
      return;
    }

    const buffer = Buffer.from(imageBase64, "base64");
    if (buffer.length > MAX_IMAGE_BYTES) {
      res.status(400).json({ error: "Image too large (max 2MB)" });
      return;
    }

    const { supabase, AVATAR_BUCKET, isSupabaseConfigured } = await import("../lib/supabase.js");
    if (!isSupabaseConfigured()) {
      res.status(503).json({ error: "File storage is not configured" });
      return;
    }

    const ext = contentType.split("/")[1] ?? "jpg";
    const fileName = `covers/${uid}.${ext}`;

    const { error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(fileName, buffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      res.status(500).json({ error: "Failed to upload cover image" });
      return;
    }

    const { data: urlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(fileName);

    const coverUrl = urlData.publicUrl;

    await db.from("profiles").update({ cover_url: coverUrl, updated_at: new Date().toISOString() }).eq("id", uid);

    res.json({ coverUrl });
  } catch (err: any) {
    console.error("[user] cover upload error:", err.message);
    res.status(500).json({ error: "Failed to upload cover image" });
  }
});

// GET /api/user/profile/visibility — get profile visibility setting
userRouter.get("/profile/visibility", async (req, res) => {
  try {
    const { data } = await db.from("profiles").select("profile_visibility").eq("id", req.user!.id).single();
    const visibility = data?.profile_visibility ?? "public";
    res.json({ visibility });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/user/profile/visibility — toggle profile visibility (public/private)
userRouter.put("/profile/visibility", async (req, res) => {
  try {
    const { visibility } = req.body;
    if (!["public", "private"].includes(visibility)) {
      res.status(400).json({ error: "Visibility must be 'public' or 'private'" });
      return;
    }
    await db.from("profiles").update({
      profile_visibility: visibility,
      updated_at: new Date().toISOString(),
    }).eq("id", req.user!.id);
    res.json({ visibility });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/user/projects/:projectId/pin — toggle pin on a project
userRouter.put("/projects/:projectId/pin", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { data: project, error } = await db.from("projects").select("*").eq("id", projectId).single();

    if (error || !project || project.student_id !== req.user!.id) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const currentPinned = project.pinned ?? false;
    await db.from("projects").update({ pinned: !currentPinned }).eq("id", projectId);
    res.json({ pinned: !currentPinned });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
