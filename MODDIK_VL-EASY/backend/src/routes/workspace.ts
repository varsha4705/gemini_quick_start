import { Router } from "express";
import { db } from "../lib/supabase.js";
import { requireAuth } from "../lib/authMiddleware.js";
import { recordCodeActivity } from "../lib/studentProgress.js";

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

// GET /api/workspace/projects
workspaceRouter.get("/projects", async (req, res) => {
  try {
    const { data, error } = await db.from("projects")
      .select("*")
      .eq("student_id", req.user!.id);
    if (error) throw error;

    const projects = data
      .map((p: any) => {
        return {
          id: p.id,
          title: p.title,
          board: p.board,
          language: p.language,
          lastEdited: formatRelative(p.updated_at),
          status: p.status,
          files: (p.files?.sources?.length ?? 0) + (p.files?.testbench?.length ?? 0) + (p.files?.constraints?.length ?? 0),
          _updated: p.updated_at ?? "",
        };
      })
      .sort((a: any, b: any) => b._updated.localeCompare(a._updated))
      .map(({ _updated, ...rest }: any) => rest);
    res.json(projects);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/workspace/projects
workspaceRouter.post("/projects", async (req, res) => {
  try {
    const { title, board, language } = req.body;

    if (!title || !board || !language) {
      return res.status(400).json({ error: "Missing required fields: title, board, language" });
    }

    const newProject = {
      title,
      board,
      language,
      student_id: req.user!.id,
      status: "in-progress",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      files: {
        sources: [],
        testbench: [],
        constraints: []
      }
    };

    const { data, error } = await db.from("projects").insert(newProject).select().single();
    if (error) throw error;

    return res.status(201).json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/workspace/projects/:id/files
workspaceRouter.get("/projects/:id/files", async (req, res) => {
  try {
    const projectId = req.params.id;
    const { data, error } = await db.from("projects").select("*").eq("id", projectId).single();

    if (error || !data) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Ensure security - only owner can access
    if (data.student_id !== req.user!.id) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    if (data.files) {
      return res.json(data.files);
    }

    // Default structure if no files exist yet
    const defaultFiles = {
      sources: [],
      testbench: [],
      constraints: []
    };

    // Save default structure so it's persisted
    await db.from("projects").update({ files: defaultFiles }).eq("id", projectId);

    return res.json(defaultFiles);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/workspace/projects/:id/files
workspaceRouter.put("/projects/:id/files", async (req, res) => {
  try {
    const projectId = req.params.id;
    const { sources, testbench, constraints } = req.body;

    if (!sources || !testbench || !constraints) {
      return res.status(400).json({ error: "Invalid payload: missing categories" });
    }

    const { data, error } = await db.from("projects").select("*").eq("id", projectId).single();

    if (error || !data) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Ensure security - only owner can access
    if (data.student_id !== req.user!.id) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const filesToSave = { sources, testbench, constraints };

    const { error: updateError } = await db.from("projects").update({
      files: filesToSave,
      updated_at: new Date().toISOString()
    }).eq("id", projectId);
    if (updateError) throw updateError;

    // Track code activity for heatmap
    recordCodeActivity(req.user!.id).catch(() => { });

    return res.json({ success: true, message: "Files saved successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/workspace/projects/:id/status — update project status (e.g. mark as finished)
workspaceRouter.patch("/projects/:id/status", async (req, res) => {
  try {
    const projectId = req.params.id;
    const { status } = req.body;

    const allowed = ["in-progress", "finished"];
    if (!status || !allowed.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Allowed: ${allowed.join(", ")}` });
    }

    const { data, error } = await db.from("projects").select("*").eq("id", projectId).single();
    if (error || !data) {
      return res.status(404).json({ error: "Project not found" });
    }
    if (data.student_id !== req.user!.id) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const { error: updateError } = await db.from("projects").update({
      status,
      updated_at: new Date().toISOString(),
    }).eq("id", projectId);
    if (updateError) throw updateError;

    return res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/workspace/projects/:id
workspaceRouter.delete("/projects/:id", async (req, res) => {
  try {
    const projectId = req.params.id;
    const { data, error } = await db.from("projects").select("*").eq("id", projectId).single();

    if (error || !data) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Ensure security - only owner can delete
    if (data.student_id !== req.user!.id) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const { error: deleteError } = await db.from("projects").delete().eq("id", projectId);
    if (deleteError) throw deleteError;

    return res.json({ success: true, message: "Project deleted successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

function formatRelative(dt: string | null): string {
  if (!dt) return "Never";
  const diff = new Date().getTime() - new Date(dt).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins} minutes ago`;
  const hrs = Math.floor(diff / 3_600_000);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(diff / 86_400_000);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}
