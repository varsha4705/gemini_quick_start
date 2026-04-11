/**
 * Check actual database schema — list all tables and their columns.
 * Usage: npx tsx src/scripts/checkSchema.ts
 */
import "dotenv/config";
import { db } from "../lib/supabase.js";

async function checkSchema() {
  // Get all tables in the public schema
  const { data: tables, error: tablesErr } = await db.rpc("", undefined as any).then(
    () => ({ data: null, error: null }),
    () => ({ data: null, error: null })
  );

  // Use raw SQL via Supabase's postgres endpoint
  const { data, error } = await db
    .from("information_schema.columns" as any)
    .select("table_name, column_name, data_type, is_nullable")
    .eq("table_schema", "public")
    .order("table_name")
    .order("ordinal_position");

  if (error) {
    // Fallback: try querying known tables to see which exist
    console.log("Cannot query information_schema directly. Probing tables...\n");

    const tableNames = [
      "profiles", "students", "staff", "colleges",
      "courses", "course_modules", "course_enrollments",
      "quizzes", "quiz_questions", "quiz_attempts",
      "progress", "projects", "announcements", "notifications",
      "conversations", "conversation_messages",
      "activity_feed", "activity_feed_comments",
      "follows", "group_chats",
    ];

    for (const table of tableNames) {
      const { data: row, error: err } = await db.from(table).select("*").limit(0);
      if (err) {
        console.log(`  ✗ ${table} — does NOT exist (${err.code})`);
      } else {
        // Probe columns by fetching one row
        const { data: sample } = await db.from(table).select("*").limit(1);
        const cols = sample && sample.length > 0
          ? Object.keys(sample[0])
          : "(empty — no rows to infer columns)";
        console.log(`  ✓ ${table} — exists, columns: ${Array.isArray(cols) ? cols.join(", ") : cols}`);
      }
    }
  } else {
    // Group by table
    const grouped: Record<string, string[]> = {};
    for (const row of data as any[]) {
      if (!grouped[row.table_name]) grouped[row.table_name] = [];
      grouped[row.table_name].push(`${row.column_name} (${row.data_type})`);
    }
    for (const [table, cols] of Object.entries(grouped)) {
      console.log(`\n${table}:`);
      cols.forEach((c) => console.log(`  - ${c}`));
    }
  }
}

checkSchema().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
