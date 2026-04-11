/**
 * Probe columns of empty tables by attempting single-column selects.
 * Usage: npx tsx src/scripts/probeColumns.ts
 */
import "dotenv/config";
import { db } from "../lib/supabase.js";

async function probeTable(table: string, candidates: string[]) {
  const found: string[] = [];
  const missing: string[] = [];

  for (const col of candidates) {
    const { error } = await db.from(table).select(col).limit(0);
    if (error) {
      missing.push(col);
    } else {
      found.push(col);
    }
  }

  console.log(`\n${table}:`);
  console.log(`  columns: ${found.join(", ")}`);
  if (missing.length) console.log(`  missing: ${missing.join(", ")}`);
}

async function main() {
  // Probe courses table
  await probeTable("courses", [
    "id", "title", "description", "order", "category", "level", "duration",
    "image_url", "instructor_name", "instructor_title", "instructor_avatar",
    "what_you_learn", "prerequisites", "price", "discount_price", "currency",
    "is_free", "module_count", "created_at",
  ]);

  // Probe course_modules table
  await probeTable("course_modules", [
    "id", "course_id", "title", "description", "order", "xp", "duration",
    "theory", "practice", "category", "created_at",
  ]);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
