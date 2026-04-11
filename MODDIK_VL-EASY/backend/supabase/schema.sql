-- ============================================================
-- VL-EASY Supabase Schema (replaces Firestore collections)
-- Run this against your Supabase project via SQL Editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Colleges ────────────────────────────────────────────────
CREATE TABLE colleges (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  code            TEXT NOT NULL UNIQUE,
  location        TEXT DEFAULT '',
  contact_email   TEXT DEFAULT '',
  subscription_tier TEXT DEFAULT 'free',
  max_students    INT DEFAULT 100,
  status          TEXT DEFAULT 'active',
  student_count   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Profiles (Supabase Auth user ID as PK) ──────────────────
CREATE TABLE profiles (
  id                  TEXT PRIMARY KEY,  -- Supabase Auth UUID (stored as text)
  name                TEXT NOT NULL,
  email               TEXT NOT NULL,
  role                TEXT NOT NULL CHECK (role IN ('admin', 'staff', 'student')),
  headline            TEXT DEFAULT '',
  bio                 TEXT DEFAULT '',
  avatar_url          TEXT DEFAULT '',
  cover_url           TEXT DEFAULT '',
  links               JSONB DEFAULT '[]',
  interests           JSONB DEFAULT '[]',
  education           JSONB DEFAULT '[]',
  experience          JSONB DEFAULT '[]',
  profile_visibility  TEXT DEFAULT 'public',
  last_chat_activity  TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- ── Students ────────────────────────────────────────────────
CREATE TABLE students (
  id            TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  type          TEXT DEFAULT 'college',
  college_id    UUID REFERENCES colleges(id) ON DELETE SET NULL,
  xp            INT DEFAULT 0,
  day_streak    INT DEFAULT 0,
  courses_done  INT DEFAULT 0,
  status        TEXT DEFAULT 'active',
  joined_at     TIMESTAMPTZ DEFAULT now(),
  last_active   TIMESTAMPTZ,
  skills        JSONB DEFAULT '{}',
  skill_tree    JSONB DEFAULT '{}',
  code_activity JSONB DEFAULT '[]'
);

-- ── Staff ───────────────────────────────────────────────────
CREATE TABLE staff (
  id          TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  college_id  UUID REFERENCES colleges(id) ON DELETE SET NULL,
  staff_role  TEXT DEFAULT 'instructor',
  joined_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Courses ─────────────────────────────────────────────────
CREATE TABLE courses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           TEXT NOT NULL,
  description     TEXT DEFAULT '',
  "order"         INT DEFAULT 0,
  category        TEXT DEFAULT '',
  level           TEXT DEFAULT 'Beginner',
  duration        TEXT DEFAULT '',
  image_url       TEXT DEFAULT '',
  instructor_name TEXT DEFAULT '',
  instructor_title TEXT DEFAULT '',
  instructor_avatar TEXT DEFAULT '',
  what_you_learn  JSONB DEFAULT '[]',
  prerequisites   JSONB DEFAULT '[]',
  price           NUMERIC(10,2) DEFAULT 0,
  discount_price  NUMERIC(10,2),
  currency        TEXT DEFAULT 'INR',
  is_free         BOOLEAN DEFAULT true,
  module_count    INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Course Enrollments ────────────────────────────────────────
CREATE TABLE course_enrollments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status      TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'refunded')),
  paid_amount NUMERIC(10,2) DEFAULT 0,
  currency    TEXT DEFAULT 'INR',
  enrolled_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, course_id)
);

-- ── Course Modules (replaces subcollection courses/{id}/modules) ──
CREATE TABLE course_modules (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id   UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT DEFAULT '',
  "order"     INT DEFAULT 0,
  xp          INT DEFAULT 0,
  duration    TEXT DEFAULT '',
  theory      JSONB DEFAULT '[]',
  practice    JSONB,
  category    TEXT DEFAULT ''
);

-- ── Quizzes ─────────────────────────────────────────────────
CREATE TABLE quizzes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           TEXT NOT NULL,
  question_count  INT DEFAULT 0,
  duration        INT DEFAULT 0,
  difficulty      TEXT DEFAULT 'medium',
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Quiz Questions ──────────────────────────────────────────
CREATE TABLE quiz_questions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id       UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  text          TEXT NOT NULL,
  options       JSONB NOT NULL DEFAULT '[]',
  correct_index INT NOT NULL,
  explanation   TEXT DEFAULT '',
  order_index   INT DEFAULT 0
);

-- ── Quiz Attempts ───────────────────────────────────────────
CREATE TABLE quiz_attempts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quiz_id     UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  answers     JSONB DEFAULT '[]',
  correct     INT DEFAULT 0,
  total       INT DEFAULT 0,
  score       NUMERIC DEFAULT 0,
  time_taken  INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Progress ────────────────────────────────────────────────
CREATE TABLE progress (
  user_id           TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  completed_modules JSONB DEFAULT '{}'
);

-- ── Projects ────────────────────────────────────────────────
CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title       TEXT NOT NULL,
  student_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  board       TEXT DEFAULT '',
  language    TEXT DEFAULT '',
  status      TEXT DEFAULT 'draft',
  files       JSONB DEFAULT '{}',
  description TEXT DEFAULT '',
  xp          INT DEFAULT 0,
  badge       TEXT DEFAULT '',
  pinned      BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Announcements ───────────────────────────────────────────
CREATE TABLE announcements (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title       TEXT NOT NULL,
  content     TEXT DEFAULT '',
  author      TEXT DEFAULT '',
  category    TEXT DEFAULT '',
  is_pinned   BOOLEAN DEFAULT false,
  priority    INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Notifications ───────────────────────────────────────────
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  unread      BOOLEAN DEFAULT true,
  link        TEXT DEFAULT '',
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Conversations (AI chat) ─────────────────────────────────
CREATE TABLE conversations (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  context     TEXT DEFAULT '',
  title       TEXT DEFAULT '',
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Conversation Messages ───────────────────────────────────
CREATE TABLE conversation_messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content         TEXT NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Activity Feed ───────────────────────────────────────────
CREATE TABLE activity_feed (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_name       TEXT DEFAULT '',
  user_avatar     TEXT DEFAULT '',
  user_headline   TEXT DEFAULT '',
  type            TEXT DEFAULT '',
  title           TEXT DEFAULT '',
  description     TEXT DEFAULT '',
  metadata        JSONB DEFAULT '{}',
  likes           JSONB DEFAULT '[]',
  likes_count     INT DEFAULT 0,
  comments_count  INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Activity Feed Comments ──────────────────────────────────
CREATE TABLE activity_feed_comments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     UUID NOT NULL REFERENCES activity_feed(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL,
  user_name   TEXT DEFAULT '',
  user_avatar TEXT DEFAULT '',
  text        TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Follows ─────────────────────────────────────────────────
CREATE TABLE follows (
  id           TEXT PRIMARY KEY,  -- {follower_id}_{following_id}
  follower_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT now(),
  UNIQUE (follower_id, following_id)
);

-- ── Group Chats ─────────────────────────────────────────────
CREATE TABLE group_chats (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     TEXT NOT NULL,
  user_name   TEXT DEFAULT '',
  avatar      TEXT DEFAULT '',
  text        TEXT DEFAULT '',
  time        TEXT DEFAULT '',
  timestamp   TIMESTAMPTZ DEFAULT now(),
  college_id  UUID REFERENCES colleges(id) ON DELETE SET NULL,
  reactions   JSONB DEFAULT '{}'
);

-- ============================================================
-- Indexes
-- ============================================================

CREATE INDEX idx_students_college_id ON students(college_id);
CREATE INDEX idx_students_xp ON students(xp DESC);
CREATE INDEX idx_staff_college_id ON staff(college_id);
CREATE INDEX idx_course_modules_course_id ON course_modules(course_id);
CREATE INDEX idx_course_modules_order ON course_modules(course_id, "order");
CREATE INDEX idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);
CREATE INDEX idx_quiz_attempts_user_id ON quiz_attempts(user_id);
CREATE INDEX idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);
CREATE INDEX idx_projects_student_id ON projects(student_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_conversation_messages_conv ON conversation_messages(conversation_id);
CREATE INDEX idx_activity_feed_created ON activity_feed(created_at DESC);
CREATE INDEX idx_activity_feed_user ON activity_feed(user_id);
CREATE INDEX idx_activity_feed_comments_post ON activity_feed_comments(post_id);
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_group_chats_college ON group_chats(college_id, timestamp DESC);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_course_enrollments_user ON course_enrollments(user_id);
CREATE INDEX idx_course_enrollments_course ON course_enrollments(course_id);

-- ============================================================
-- RPC Functions for atomic operations
-- ============================================================

-- Increment a numeric field on the students table
CREATE OR REPLACE FUNCTION increment_student_field(
  student_id TEXT,
  field_name TEXT,
  amount INT
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE format(
    'UPDATE students SET %I = COALESCE(%I, 0) + $1 WHERE id = $2',
    field_name, field_name
  ) USING amount, student_id;
END;
$$;
