-- ============================================================
-- VL-EASY Row Level Security Policies
-- Run this AFTER schema.sql in Supabase SQL Editor
-- ============================================================
-- Note: The backend uses the service_role key which bypasses RLS.
-- These policies secure direct client/anon key access.
-- ============================================================

-- Helper: get the current user's role from profiles
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM profiles WHERE id = auth.uid()::text;
$$;

-- ── Profiles ──────────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can read any public profile
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  USING (true);

-- Users can update only their own profile
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (id = auth.uid()::text)
  WITH CHECK (id = auth.uid()::text);

-- Only service_role can insert/delete (backend handles user creation)
CREATE POLICY "profiles_insert_service"
  ON profiles FOR INSERT
  WITH CHECK (false);

CREATE POLICY "profiles_delete_service"
  ON profiles FOR DELETE
  USING (false);

-- ── Colleges ──────────────────────────────────────────────────
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read colleges
CREATE POLICY "colleges_select_authenticated"
  ON colleges FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only service_role can modify (admin routes handle this)
CREATE POLICY "colleges_modify_deny"
  ON colleges FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Students ──────────────────────────────────────────────────
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- Students can read their own record; admin/staff can read all
CREATE POLICY "students_select"
  ON students FOR SELECT
  USING (
    id = auth.uid()::text
    OR get_my_role() IN ('admin', 'staff')
  );

-- Students can update their own record
CREATE POLICY "students_update_own"
  ON students FOR UPDATE
  USING (id = auth.uid()::text)
  WITH CHECK (id = auth.uid()::text);

-- Only service_role can insert/delete
CREATE POLICY "students_insert_deny"
  ON students FOR INSERT
  WITH CHECK (false);

CREATE POLICY "students_delete_deny"
  ON students FOR DELETE
  USING (false);

-- ── Staff ─────────────────────────────────────────────────────
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

-- Staff can read their own; admin can read all
CREATE POLICY "staff_select"
  ON staff FOR SELECT
  USING (
    id = auth.uid()::text
    OR get_my_role() = 'admin'
  );

-- Only service_role can modify
CREATE POLICY "staff_modify_deny"
  ON staff FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Courses (public read) ─────────────────────────────────────
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "courses_select_authenticated"
  ON courses FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "courses_modify_deny"
  ON courses FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Course Modules (public read) ──────────────────────────────
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "course_modules_select_authenticated"
  ON course_modules FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "course_modules_modify_deny"
  ON course_modules FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Quizzes (public read) ─────────────────────────────────────
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quizzes_select_authenticated"
  ON quizzes FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "quizzes_modify_deny"
  ON quizzes FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Quiz Questions (public read) ──────────────────────────────
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quiz_questions_select_authenticated"
  ON quiz_questions FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "quiz_questions_modify_deny"
  ON quiz_questions FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Quiz Attempts ─────────────────────────────────────────────
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Users can read their own attempts
CREATE POLICY "quiz_attempts_select_own"
  ON quiz_attempts FOR SELECT
  USING (user_id = auth.uid()::text);

-- Users can insert their own attempts
CREATE POLICY "quiz_attempts_insert_own"
  ON quiz_attempts FOR INSERT
  WITH CHECK (user_id = auth.uid()::text);

-- No direct update/delete
CREATE POLICY "quiz_attempts_modify_deny"
  ON quiz_attempts FOR UPDATE
  USING (false);

CREATE POLICY "quiz_attempts_delete_deny"
  ON quiz_attempts FOR DELETE
  USING (false);

-- ── Progress ──────────────────────────────────────────────────
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "progress_select_own"
  ON progress FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "progress_modify_deny"
  ON progress FOR INSERT
  WITH CHECK (false);

CREATE POLICY "progress_update_deny"
  ON progress FOR UPDATE
  USING (false);

CREATE POLICY "progress_delete_deny"
  ON progress FOR DELETE
  USING (false);

-- ── Projects ──────────────────────────────────────────────────
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Users can read their own projects; public projects visible to all authenticated
CREATE POLICY "projects_select"
  ON projects FOR SELECT
  USING (
    student_id = auth.uid()::text
    OR auth.role() = 'authenticated'
  );

-- Only service_role can modify (backend handles project CRUD)
CREATE POLICY "projects_modify_deny"
  ON projects FOR INSERT
  WITH CHECK (false);

CREATE POLICY "projects_update_deny"
  ON projects FOR UPDATE
  USING (false);

CREATE POLICY "projects_delete_deny"
  ON projects FOR DELETE
  USING (false);

-- ── Announcements ─────────────────────────────────────────────
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "announcements_select_authenticated"
  ON announcements FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "announcements_modify_deny"
  ON announcements FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Notifications ─────────────────────────────────────────────
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only read their own notifications
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "notifications_modify_deny"
  ON notifications FOR INSERT
  WITH CHECK (false);

CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  USING (user_id = auth.uid()::text);

CREATE POLICY "notifications_delete_deny"
  ON notifications FOR DELETE
  USING (false);

-- ── Conversations ─────────────────────────────────────────────
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversations_select_own"
  ON conversations FOR SELECT
  USING (user_id = auth.uid()::text);

CREATE POLICY "conversations_modify_deny"
  ON conversations FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Conversation Messages ─────────────────────────────────────
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;

-- Users can read messages from their own conversations
CREATE POLICY "conv_messages_select_own"
  ON conversation_messages FOR SELECT
  USING (
    conversation_id IN (
      SELECT id FROM conversations WHERE user_id = auth.uid()::text
    )
  );

CREATE POLICY "conv_messages_modify_deny"
  ON conversation_messages FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Activity Feed ─────────────────────────────────────────────
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read the feed
CREATE POLICY "activity_feed_select_authenticated"
  ON activity_feed FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "activity_feed_modify_deny"
  ON activity_feed FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Activity Feed Comments ────────────────────────────────────
ALTER TABLE activity_feed_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "feed_comments_select_authenticated"
  ON activity_feed_comments FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "feed_comments_modify_deny"
  ON activity_feed_comments FOR ALL
  USING (false)
  WITH CHECK (false);

-- ── Follows ───────────────────────────────────────────────────
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;

-- Authenticated users can see follow relationships
CREATE POLICY "follows_select_authenticated"
  ON follows FOR SELECT
  USING (auth.role() = 'authenticated');

-- Users can manage their own follows
CREATE POLICY "follows_insert_own"
  ON follows FOR INSERT
  WITH CHECK (follower_id = auth.uid()::text);

CREATE POLICY "follows_delete_own"
  ON follows FOR DELETE
  USING (follower_id = auth.uid()::text);

-- ── Group Chats ───────────────────────────────────────────────
ALTER TABLE group_chats ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read group chats
CREATE POLICY "group_chats_select_authenticated"
  ON group_chats FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "group_chats_modify_deny"
  ON group_chats FOR ALL
  USING (false)
  WITH CHECK (false);
