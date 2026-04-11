import { Router, Request, Response } from "express";
import { db } from "../lib/supabase.js";
import { createAuthUser } from "../lib/clerk.js";
import { requireAuth, requireRole } from "../lib/authMiddleware.js";

export const adminRouter = Router();

// All admin routes require auth
adminRouter.use(requireAuth);
const adminOnly = requireRole("admin");

// ── Helpers ─────────────────────────────────────────────────────────────

function formatLastActive(dt: string | null): string {
  if (!dt) return "Never";
  const d    = new Date(dt);
  const now  = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  if (diff === 0)  return "Today";
  if (diff === 1)  return "Yesterday";
  if (diff < 7)   return `${diff} days ago`;
  if (diff < 14)  return "1 week ago";
  return `${Math.floor(diff / 7)} weeks ago`;
}

function buildCollegeStats(college: any, students: any[]) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const activeStudents   = students.filter(s => s.last_active && new Date(s.last_active) >= todayStart).length;
  const totalXp          = students.reduce((sum: number, s: any) => sum + (s.xp ?? 0), 0);
  const avgXp            = students.length ? Math.round(totalXp / students.length) : 0;
  const coursesCompleted = students.reduce((sum: number, s: any) => sum + (s.courses_done ?? 0), 0);

  return {
    id:               college.id,
    name:             college.name,
    code:             college.code,
    location:         college.location ?? "",
    contactEmail:     college.contact_email ?? "",
    subscriptionTier: college.subscription_tier,
    status:           college.status,
    maxStudents:      college.max_students,
    studentCount:     students.length,
    activeStudents,
    totalXp,
    avgXp,
    coursesCompleted,
    createdAt:        college.created_at?.slice?.(0, 10) ?? "",
  };
}

function buildStudentResponse(row: any) {
  return {
    id:          row.id,
    name:        row.profile_name ?? row.name ?? "",
    email:       row.profile_email ?? row.email ?? "",
    type:        row.type,
    collegeId:   row.college_id ?? null,
    collegeName: row.college_name ?? null,
    xp:          row.xp ?? 0,
    dayStreak:   row.day_streak ?? 0,
    coursesDone:  row.courses_done ?? 0,
    globalRank:  row.global_rank ?? 0,
    lastActive:  formatLastActive(row.last_active),
    status:      row.status,
    joinedAt:    row.joined_at?.slice?.(0, 10) ?? "",
  };
}

/** Enrich student rows with profile name/email and college name */
async function enrichStudents(students: any[]) {
  if (students.length === 0) return [];

  const profileIds = [...new Set(students.map(s => s.id))];
  const collegeIds = [...new Set(students.map(s => s.college_id).filter(Boolean))];

  const profiles: Record<string, any> = {};
  const colleges: Record<string, any> = {};

  if (profileIds.length > 0) {
    const { data } = await db.from("profiles").select("id, name, email").in("id", profileIds);
    for (const p of data ?? []) profiles[p.id] = p;
  }

  if (collegeIds.length > 0) {
    const { data } = await db.from("colleges").select("id, name").in("id", collegeIds);
    for (const c of data ?? []) colleges[c.id] = c;
  }

  return students.map(s => ({
    ...s,
    profile_name:  profiles[s.id]?.name ?? "",
    profile_email: profiles[s.id]?.email ?? "",
    college_name:  colleges[s.college_id]?.name ?? null,
  }));
}

// ── GET /api/admin/overview ─────────────────────────────────────────────

adminRouter.get("/overview", adminOnly, async (_req, res: Response) => {
  const [collegesRes, studentsRes] = await Promise.all([
    db.from("colleges").select("*"),
    db.from("students").select("*"),
  ]);

  const colleges = collegesRes.data ?? [];
  const students = await enrichStudents(studentsRes.data ?? []);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const totalStudents   = students.length;
  const collegeStudents = students.filter((s: any) => s.type === "college").length;
  const directStudents  = students.filter((s: any) => s.type === "direct").length;
  const activeToday     = students.filter((s: any) => s.last_active && new Date(s.last_active) >= todayStart).length;
  const totalXp         = students.reduce((sum: number, s: any) => sum + (s.xp ?? 0), 0);
  const avgXp           = totalStudents ? Math.round(totalXp / totalStudents) : 0;
  const totalCourses    = students.reduce((sum: number, s: any) => sum + (s.courses_done ?? 0), 0);

  const topStudents = [...students]
    .sort((a: any, b: any) => (b.xp ?? 0) - (a.xp ?? 0))
    .slice(0, 5)
    .map((s: any) => ({
      id:          s.id,
      name:        s.profile_name ?? "",
      xp:          s.xp ?? 0,
      collegeName: s.college_name ?? null,
      type:        s.type,
    }));

  const recentColleges = [...colleges]
    .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4)
    .map((c: any) => ({
      id:               c.id,
      name:             c.name,
      code:             c.code,
      studentCount:     students.filter((s: any) => s.college_id === c.id).length,
      status:           c.status,
      subscriptionTier: c.subscription_tier,
    }));

  res.json({
    stats: { totalColleges: colleges.length, totalStudents, collegeStudents, directStudents, activeToday, totalXp, avgXp, totalCourses },
    topStudents,
    recentColleges,
  });
});

// ── GET /api/admin/colleges ─────────────────────────────────────────────

adminRouter.get("/colleges", adminOnly, async (req: Request, res: Response) => {
  const { search = "", status, tier } = req.query as Record<string, string>;

  let query = db.from("colleges").select("*");
  if (status) query = query.eq("status", status);
  if (tier)   query = query.eq("subscription_tier", tier);

  const { data: colleges } = await query;
  const { data: allStudents } = await db.from("students").select("*");

  let result = (colleges ?? []).map((c: any) => {
    const cs = (allStudents ?? []).filter((s: any) => s.college_id === c.id);
    return buildCollegeStats(c, cs);
  });

  if (search) {
    const q = (search as string).toLowerCase();
    result = result.filter(c => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  }

  res.json(result);
});

// ── POST /api/admin/colleges ────────────────────────────────────────────

adminRouter.post("/colleges", adminOnly, async (req: Request, res: Response) => {
  const { name, code, location, contactEmail, subscriptionTier, maxStudents,
          staffName, staffEmail, staffPassword } = req.body;

  if (!name || !code) {
    res.status(400).json({ error: "name and code are required" });
    return;
  }

  // Check for duplicate code
  const { data: dups } = await db.from("colleges").select("id").eq("code", code.toUpperCase()).limit(1);
  if (dups && dups.length > 0) {
    res.status(409).json({ error: `College code '${code}' already exists` });
    return;
  }

  const collegeData = {
    name,
    code:              code.toUpperCase(),
    location:          location ?? "",
    contact_email:     contactEmail ?? "",
    subscription_tier: subscriptionTier ?? "free",
    max_students:      maxStudents ?? 100,
    status:            "active",
    student_count:     0,
    created_at:        new Date().toISOString(),
  };

  const { data: college, error: insertErr } = await db
    .from("colleges")
    .insert(collegeData)
    .select()
    .single();

  if (insertErr || !college) {
    res.status(500).json({ error: "Failed to create college" });
    return;
  }

  // Create staff account if credentials provided
  if (staffEmail && staffPassword && staffName) {
    try {
      const authUser = await createAuthUser(staffEmail, staffPassword, staffName, "staff");

      await Promise.all([
        db.from("profiles").insert({ id: authUser.id, name: staffName, email: staffEmail, role: "staff", created_at: new Date().toISOString() }),
        db.from("staff").insert({ id: authUser.id, college_id: college.id, staff_role: "instructor", joined_at: new Date().toISOString() }),
      ]);
    } catch (err: any) {
      res.status(201).json({
        ...buildCollegeStats(college, []),
        staffError: err.message ?? "Failed to create staff account",
      });
      return;
    }
  }

  res.status(201).json(buildCollegeStats(college, []));
});

// ── GET /api/admin/colleges/:id ─────────────────────────────────────────

adminRouter.get("/colleges/:id", adminOnly, async (req: Request<{ id: string }>, res: Response) => {
  const { data: college } = await db.from("colleges").select("*").eq("id", req.params.id).single();
  if (!college) { res.status(404).json({ error: "College not found" }); return; }

  const { data: rawStudents } = await db.from("students").select("*").eq("college_id", college.id);
  const students = await enrichStudents(rawStudents ?? []);

  res.json({ college: buildCollegeStats(college, students), students: students.map(buildStudentResponse) });
});

// ── PATCH /api/admin/colleges/:id ──────────────────────────────────────

adminRouter.patch("/colleges/:id", adminOnly, async (req: Request<{ id: string }>, res: Response) => {
  const { name, location, contactEmail, subscriptionTier, status, maxStudents } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined)             updates.name              = name;
  if (location !== undefined)         updates.location          = location;
  if (contactEmail !== undefined)     updates.contact_email     = contactEmail;
  if (subscriptionTier !== undefined) updates.subscription_tier = subscriptionTier;
  if (status !== undefined)           updates.status            = status;
  if (maxStudents !== undefined)      updates.max_students      = maxStudents;

  const { data: existing } = await db.from("colleges").select("*").eq("id", req.params.id).single();
  if (!existing) { res.status(404).json({ error: "College not found" }); return; }

  await db.from("colleges").update(updates).eq("id", req.params.id);
  const college = { ...existing, ...updates };

  const { data: students } = await db.from("students").select("*").eq("college_id", college.id);
  res.json(buildCollegeStats(college, students ?? []));
});

// ── DELETE /api/admin/colleges/:id ─────────────────────────────────────

adminRouter.delete("/colleges/:id", adminOnly, async (req: Request<{ id: string }>, res: Response) => {
  const { data: existing } = await db.from("colleges").select("id").eq("id", req.params.id).single();
  if (!existing) { res.status(404).json({ error: "College not found" }); return; }

  await db.from("colleges").delete().eq("id", req.params.id);
  res.status(204).end();
});

// ── GET /api/admin/students ─────────────────────────────────────────────

adminRouter.get("/students", adminOnly, async (req: Request, res: Response) => {
  const { type, collegeId, search = "", status, page = "1", limit = "20" } = req.query as Record<string, string>;

  let query = db.from("students").select("*");
  if (type)      query = query.eq("type", type);
  if (collegeId) query = query.eq("college_id", collegeId);
  if (status)    query = query.eq("status", status);

  const { data: rawStudents } = await query;
  const students = await enrichStudents(rawStudents ?? []);

  let items = students.map(buildStudentResponse);

  if (search) {
    const q = (search as string).toLowerCase();
    items = items.filter(s => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
  }

  // Compute global ranks by XP
  const sorted = [...items].sort((a, b) => b.xp - a.xp);
  sorted.forEach((s, i) => { s.globalRank = i + 1; });

  const total    = items.length;
  const pageNum  = Math.max(1, parseInt(page));
  const pageSize = Math.min(100, Math.max(1, parseInt(limit)));
  const paged    = items.slice((pageNum - 1) * pageSize, pageNum * pageSize);

  res.json({ total, page: pageNum, limit: pageSize, items: paged });
});

// ── POST /api/admin/students ────────────────────────────────────────────

adminRouter.post("/students", adminOnly, async (req: Request, res: Response) => {
  const { name, email, password, type, collegeId } = req.body;

  if (!name || !email || !password) {
    res.status(400).json({ error: "name, email, and password are required" });
    return;
  }

  try {
    const authUser = await createAuthUser(email, password, name, "student");

    await db.from("profiles").insert({
      id: authUser.id, name, email, role: "student", created_at: new Date().toISOString(),
    });

    const studentData = {
      id: authUser.id,
      type: type ?? "college",
      college_id: collegeId ?? null,
      xp: 0,
      day_streak: 0,
      courses_done: 0,
      status: "active",
      joined_at: new Date().toISOString(),
      last_active: null,
    };
    await db.from("students").insert(studentData);

    const enriched = await enrichStudents([studentData]);
    res.status(201).json(buildStudentResponse(enriched[0]));
  } catch (err: any) {
    const status = err.message?.includes("already been registered") ? 409 : 500;
    res.status(status).json({ error: err.message ?? "Failed to create user" });
  }
});

// ── GET /api/admin/students/:id ─────────────────────────────────────────

adminRouter.get("/students/:id", adminOnly, async (req: Request<{ id: string }>, res: Response) => {
  const { data: student } = await db.from("students").select("*").eq("id", req.params.id).single();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const enriched = await enrichStudents([student]);
  res.json(buildStudentResponse(enriched[0]));
});

// ── PATCH /api/admin/students/:id ──────────────────────────────────────

adminRouter.patch("/students/:id", adminOnly, async (req: Request<{ id: string }>, res: Response) => {
  const { name, email, status, type, collegeId } = req.body;

  const studentUpdates: Record<string, unknown> = {};
  if (status    !== undefined) studentUpdates.status     = status;
  if (type      !== undefined) studentUpdates.type       = type;
  if (collegeId !== undefined) studentUpdates.college_id = collegeId;

  const profileUpdates: Record<string, unknown> = {};
  if (name  !== undefined) profileUpdates.name  = name;
  if (email !== undefined) profileUpdates.email = email;

  await Promise.all([
    Object.keys(studentUpdates).length > 0
      ? db.from("students").update(studentUpdates).eq("id", req.params.id)
      : Promise.resolve(),
    Object.keys(profileUpdates).length > 0
      ? db.from("profiles").update(profileUpdates).eq("id", req.params.id)
      : Promise.resolve(),
  ]);

  const { data: student } = await db.from("students").select("*").eq("id", req.params.id).single();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const enriched = await enrichStudents([student]);
  res.json(buildStudentResponse(enriched[0]));
});

// ── GET /api/admin/staff/:staffId/college ───────────────────────────────

adminRouter.get("/staff/:staffId/college", async (req: Request<{ staffId: string }>, res: Response) => {
  const { staffId } = req.params;
  const user = req.user!;

  if (user.role !== "admin" && user.id !== staffId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { data: staffRow } = await db.from("staff").select("*").eq("id", staffId).single();
  if (!staffRow) { res.status(404).json({ error: "Staff not found" }); return; }

  const { data: staffProfile } = await db.from("profiles").select("name, email").eq("id", staffId).single();

  const { data: college } = await db.from("colleges").select("*").eq("id", staffRow.college_id).single();
  if (!college) { res.status(404).json({ error: "College not found" }); return; }

  const { data: rawStudents } = await db.from("students").select("*").eq("college_id", college.id);
  const students = await enrichStudents(rawStudents ?? []);

  res.json({
    staff: {
      id:        staffRow.id,
      name:      staffProfile?.name ?? "",
      email:     staffProfile?.email ?? "",
      collegeId: staffRow.college_id,
      staffRole: staffRow.staff_role,
    },
    college:  buildCollegeStats(college, students),
    students: students.map(buildStudentResponse),
  });
});

// ── POST /api/admin/staff/:staffId/students ─────────────────────────────

adminRouter.post("/staff/:staffId/students", async (req: Request<{ staffId: string }>, res: Response) => {
  const { staffId } = req.params;
  const user = req.user!;

  if (user.role !== "admin" && user.id !== staffId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "name, email, and password are required" });
    return;
  }

  const { data: staffRow } = await db.from("staff").select("college_id").eq("id", staffId).single();
  if (!staffRow) { res.status(404).json({ error: "Staff not found" }); return; }
  const collegeId = staffRow.college_id;
  if (!collegeId) { res.status(400).json({ error: "Staff is not assigned to a college" }); return; }

  try {
    const authUser = await createAuthUser(email, password, name, "student");

    await db.from("profiles").insert({
      id: authUser.id, name, email, role: "student", created_at: new Date().toISOString(),
    });

    const studentData = {
      id: authUser.id,
      type: "college",
      college_id: collegeId,
      xp: 0,
      day_streak: 0,
      courses_done: 0,
      status: "active",
      joined_at: new Date().toISOString(),
      last_active: null,
    };
    await db.from("students").insert(studentData);

    const enriched = await enrichStudents([studentData]);
    res.status(201).json(buildStudentResponse(enriched[0]));
  } catch (err: any) {
    const status = err.message?.includes("already been registered") ? 409 : 500;
    res.status(status).json({ error: err.message ?? "Failed to create student" });
  }
});
