import { v4 as uuidv4 } from "uuid";

export type JobType = "lint" | "simulate";
export type JobStatusValue = "pending" | "running" | "success" | "error";

export interface SourceFile {
  name: string;
  content: string;
}

export interface JobFiles {
  sources: SourceFile[];
  testbench: SourceFile[];
  constraints: SourceFile[];
}

export interface JobOptions {
  topModule: string;
  targetDevice: string;
}

export interface Job {
  id: string;
  type: JobType;
  status: JobStatusValue;
  files: JobFiles;
  options: JobOptions;
  logs: string[];
  result: Record<string, unknown> | null;
  createdAt: Date;
}

class JobManager {
  private jobs = new Map<string, Job>();

  create(type: JobType, files: JobFiles, options: JobOptions): Job {
    const job: Job = {
      id: `job_${uuidv4().slice(0, 8)}`,
      type,
      status: "pending",
      files,
      options,
      logs: [],
      result: null,
      createdAt: new Date(),
    };
    this.jobs.set(job.id, job);
    return job;
  }

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  appendLog(id: string, line: string): void {
    const job = this.jobs.get(id);
    if (job) job.logs.push(line);
  }

  setStatus(id: string, status: JobStatusValue): void {
    const job = this.jobs.get(id);
    if (job) job.status = status;
  }

  setResult(id: string, result: Record<string, unknown>): void {
    const job = this.jobs.get(id);
    if (job) job.result = result;
  }
}

export const jobManager = new JobManager();
