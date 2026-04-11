/**
 * Helper functions to update student skills, skill tree, and code activity
 * based on real user actions (module completions, quiz scores, workspace edits).
 */

import { db } from "./supabase.js";

// ── Skill Proficiency ───────────────────────────────────────────────

const DEFAULT_SKILLS = [
  { skill: "Logic Design", value: 0 },
  { skill: "Timing",       value: 0 },
  { skill: "Debugging",    value: 0 },
  { skill: "Synthesis",    value: 0 },
  { skill: "Testbench",    value: 0 },
  { skill: "RTL Coding",   value: 0 },
];

/**
 * Maps course/quiz titles (lowercase) to skill names they contribute to.
 * A single course can boost multiple skills.
 */
const TOPIC_SKILL_MAP: Record<string, string[]> = {
  "digital basics":    ["Logic Design"],
  "logic gates":       ["Logic Design", "Debugging"],
  "boolean algebra":   ["Logic Design"],
  "combinational":     ["Logic Design", "Synthesis"],
  "sequential":        ["Logic Design", "Timing"],
  "verilog basics":    ["RTL Coding"],
  "verilog":           ["RTL Coding"],
  "fsm design":        ["RTL Coding", "Logic Design"],
  "fsm":               ["RTL Coding", "Logic Design"],
  "fpga arch":         ["Synthesis"],
  "fpga architecture": ["Synthesis"],
  "fpga":              ["Synthesis"],
  "advanced rtl":      ["RTL Coding", "Timing", "Synthesis"],
  "testbench":         ["Testbench", "Debugging"],
  "verification":      ["Testbench", "Debugging"],
  "simulation":        ["Debugging", "Testbench"],
  "timing":            ["Timing"],
  "timing analysis":   ["Timing"],
  "synthesis":         ["Synthesis"],
  "debugging":         ["Debugging"],
};

function matchSkills(title: string): string[] {
  const lower = title.toLowerCase();
  for (const [keyword, skills] of Object.entries(TOPIC_SKILL_MAP)) {
    if (lower.includes(keyword)) return skills;
  }
  // Default: small boost to RTL Coding for any unmatched topic
  return ["RTL Coding"];
}

/**
 * Boost skill values for a student after completing a module or quiz.
 */
export async function boostSkills(uid: string, topicTitle: string, points: number = 5): Promise<void> {
  const { data: student } = await db.from("students").select("skills").eq("id", uid).single();
  const currentSkills: { skill: string; value: number }[] = student?.skills ?? [...DEFAULT_SKILLS];

  const skillsToBoost = matchSkills(topicTitle);

  const updated = currentSkills.map((s) => {
    if (skillsToBoost.includes(s.skill)) {
      return { ...s, value: Math.min(100, s.value + points) };
    }
    return s;
  });

  await db.from("students").update({ skills: updated }).eq("id", uid);
}

// ── Skill Tree ──────────────────────────────────────────────────────

const DEFAULT_SKILL_TREE = {
  nodes: [
    { id: 1, label: "Digital Basics",   status: "active",    x: 50, y: 20 },
    { id: 2, label: "Logic Gates",      status: "locked",    x: 20, y: 35 },
    { id: 3, label: "Boolean Algebra",  status: "locked",    x: 80, y: 35 },
    { id: 4, label: "Combinational",    status: "locked",    x: 30, y: 52 },
    { id: 5, label: "Sequential",       status: "locked",    x: 70, y: 52 },
    { id: 6, label: "Verilog Basics",   status: "locked",    x: 20, y: 70 },
    { id: 7, label: "FSM Design",       status: "locked",    x: 50, y: 70 },
    { id: 8, label: "FPGA Arch",        status: "locked",    x: 80, y: 70 },
    { id: 9, label: "Advanced RTL",     status: "locked",    x: 50, y: 88 },
  ],
  edges: [{from:1,to:2},{from:1,to:3},{from:2,to:4},{from:3,to:5},{from:4,to:6},{from:4,to:7},{from:5,to:7},{from:5,to:8},{from:6,to:9},{from:7,to:9},{from:8,to:9}],
};

/**
 * Recalculate skill tree node statuses based on user's current progress.
 */
export async function recalcSkillTree(uid: string): Promise<void> {
  const { data: student } = await db.from("students").select("skill_tree").eq("id", uid).single();
  const tree = student?.skill_tree ?? JSON.parse(JSON.stringify(DEFAULT_SKILL_TREE));

  // Fetch user progress
  const { data: progressRow } = await db.from("progress").select("completed_modules").eq("user_id", uid).single();
  const completedModules = progressRow?.completed_modules ?? {};

  // Fetch all courses and their modules to build a list of completed topic titles
  const { data: courses } = await db.from("courses").select("id, title").order("order");
  const completedTopics: string[] = [];

  for (const course of courses ?? []) {
    const { data: modules } = await db
      .from("course_modules")
      .select("id, title")
      .eq("course_id", course.id)
      .order("order");

    const totalModules = modules?.length ?? 0;
    let completedCount = 0;

    for (const mod of modules ?? []) {
      const key = `${course.id}__${mod.id}`;
      if (completedModules[key]) {
        completedCount++;
        completedTopics.push((mod.title ?? "").toLowerCase());
      }
    }

    if (totalModules > 0 && completedCount === totalModules) {
      completedTopics.push((course.title ?? "").toLowerCase());
    }
  }

  // Also check quiz completions
  const { data: attempts } = await db.from("quiz_attempts").select("quiz_id").eq("user_id", uid);
  const completedQuizIds = new Set<string>();
  for (const a of attempts ?? []) {
    completedQuizIds.add(a.quiz_id);
  }
  if (completedQuizIds.size > 0) {
    const { data: quizzes } = await db.from("quizzes").select("id, title");
    for (const q of quizzes ?? []) {
      if (completedQuizIds.has(q.id)) {
        completedTopics.push((q.title ?? "").toLowerCase());
      }
    }
  }

  // Determine node statuses
  const nodeMap = new Map<number, typeof tree.nodes[0]>();
  for (const node of tree.nodes) {
    nodeMap.set(node.id, node);
  }

  function isNodeCompleted(node: { label: string }): boolean {
    const label = node.label.toLowerCase();
    return completedTopics.some((t) => t.includes(label) || label.includes(t));
  }

  function getParents(nodeId: number): number[] {
    return tree.edges
      .filter((e: { from: number; to: number }) => e.to === nodeId)
      .map((e: { from: number; to: number }) => e.from);
  }

  for (const node of tree.nodes) {
    if (isNodeCompleted(node)) {
      node.status = "completed";
    } else {
      const parents = getParents(node.id);
      const allParentsCompleted = parents.length === 0 || parents.every((pid) => {
        const parent = nodeMap.get(pid);
        return parent && isNodeCompleted(parent);
      });
      node.status = allParentsCompleted ? "active" : "locked";
    }
  }

  await db.from("students").update({ skill_tree: tree }).eq("id", uid);
}

// ── Code Activity Heatmap ───────────────────────────────────────────

/**
 * Record a code activity event for today.
 */
export async function recordCodeActivity(uid: string): Promise<void> {
  const { data: student } = await db.from("students").select("code_activity").eq("id", uid).single();
  const existing: { week: number; day: number; value: number }[] = student?.code_activity ?? [];

  const now = new Date();
  const dayOfWeek = now.getDay();

  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - startOfYear.getTime();
  const weekOfYear = Math.floor(diff / (7 * 24 * 60 * 60 * 1000));

  const cellIdx = existing.findIndex((c) => c.week === weekOfYear && c.day === dayOfWeek);

  if (cellIdx >= 0) {
    existing[cellIdx].value = Math.min(3, existing[cellIdx].value + 1);
  } else {
    existing.push({ week: weekOfYear, day: dayOfWeek, value: 1 });
  }

  await db.from("students").update({ code_activity: existing }).eq("id", uid);
}
