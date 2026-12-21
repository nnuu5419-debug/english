-- FLUENTUP — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Paste and run this file inside Supabase Dashboard -> SQL Editor -> New Query

-- 1. Users & Profiles (passwords stored strictly as salted scrypt hashes)
CREATE TABLE IF NOT EXISTS public.fluentup_users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  current_level TEXT NOT NULL DEFAULT 'A1' CHECK (current_level IN ('A1', 'A2', 'B1', 'B2', 'C1')),
  avatar_url TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  preferred_lang TEXT NOT NULL DEFAULT 'kg' CHECK (preferred_lang IN ('kg', 'ru', 'en')),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Courses (CEFR Levels A1 - C1)
CREATE TABLE IF NOT EXISTS public.fluentup_courses (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1')),
  sort_order INT NOT NULL DEFAULT 1,
  title JSONB NOT NULL,
  subtitle JSONB NOT NULL,
  description JSONB NOT NULL,
  image_url TEXT NOT NULL,
  estimated_hours INT NOT NULL DEFAULT 20,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 3. Lessons (including video URLs, vocabulary, grammar, examples, practice tasks, and quizzes)
CREATE TABLE IF NOT EXISTS public.fluentup_lessons (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.fluentup_courses(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1')),
  sort_order INT NOT NULL DEFAULT 1,
  title JSONB NOT NULL,
  summary JSONB NOT NULL,
  explanation JSONB NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 15,
  video_url TEXT NOT NULL DEFAULT '',
  video_duration TEXT NOT NULL DEFAULT '05:00',
  vocabulary JSONB NOT NULL DEFAULT '[]'::jsonb,
  grammar_title JSONB NOT NULL,
  grammar_rule JSONB NOT NULL,
  examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  practice_tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  quiz JSONB NOT NULL DEFAULT '[]'::jsonb,
  pass_score INT NOT NULL DEFAULT 60,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Progress Records
CREATE TABLE IF NOT EXISTS public.fluentup_progress (
  user_id TEXT NOT NULL REFERENCES public.fluentup_users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES public.fluentup_lessons(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  video_watched BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, lesson_id)
);

-- 5. Test Results
CREATE TABLE IF NOT EXISTS public.fluentup_test_results (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.fluentup_users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  level TEXT NOT NULL,
  score INT NOT NULL,
  correct_count INT NOT NULL,
  wrong_count INT NOT NULL,
  total_questions INT NOT NULL,
  passed BOOLEAN NOT NULL,
  details JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Certificates
CREATE TABLE IF NOT EXISTS public.fluentup_certificates (
  id TEXT PRIMARY KEY,
  certificate_number TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES public.fluentup_users(id) ON DELETE CASCADE,
  user_full_name TEXT NOT NULL,
  level TEXT NOT NULL,
  course_title JSONB NOT NULL,
  average_score INT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Activities
CREATE TABLE IF NOT EXISTS public.fluentup_activities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.fluentup_users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Contact Messages
CREATE TABLE IF NOT EXISTS public.fluentup_contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Single-row App State Snapshot (used by the server sync adapter for atomic reads/writes)
CREATE TABLE IF NOT EXISTS public.fluentup_state (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
ALTER TABLE public.fluentup_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fluentup_state ENABLE ROW LEVEL SECURITY;

-- Public catalog read policies (courses only; lessons without exposing quiz answers directly via client)
DROP POLICY IF EXISTS "courses_public_read" ON public.fluentup_courses;
CREATE POLICY "courses_public_read" ON public.fluentup_courses
  FOR SELECT USING (true);

-- Note: All writes and private user reads are performed strictly via the FLUENTUP server
-- using SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS safely on the server while keeping
-- browser clients completely blocked from private user data, hashes, and admin tables).
