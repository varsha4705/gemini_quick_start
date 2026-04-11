import { mkdtemp, rm, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

export interface TempDir {
  path: string;
  cleanup: () => Promise<void>;
}

export async function createTempDir(prefix = "vleasy-"): Promise<TempDir> {
  const path = await mkdtemp(join(tmpdir(), prefix));
  return {
    path,
    cleanup: () => rm(path, { recursive: true, force: true }),
  };
}

export async function writeSourceFiles(
  dir: string,
  files: Array<{ name: string; content: string }>,
): Promise<string[]> {
  const paths: string[] = [];
  for (const file of files) {
    const filePath = join(dir, file.name);
    await writeFile(filePath, file.content, "utf-8");
    paths.push(filePath);
  }
  return paths;
}
