-- ============================================================
-- iStudent - Guided Career Intelligence System Schema
-- ============================================================

-- 1. Students Table
CREATE TABLE IF NOT EXISTS public.students (
  user_id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  mobile_number TEXT,
  college_name TEXT,
  course TEXT,
  department TEXT,
  current_year TEXT,
  city TEXT,
  field_of_interest TEXT,
  hobbies TEXT,
  favorite_activities TEXT,
  preferred_learning_style TEXT,
  career_goal TEXT,
  skill_score INTEGER DEFAULT 0,
  skill_level TEXT DEFAULT 'Beginner',
  placement_readiness INTEGER DEFAULT 0,
  growth_score INTEGER DEFAULT 0,
  role TEXT DEFAULT 'student',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Progress Table
CREATE TABLE IF NOT EXISTS public.progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES public.students(user_id) ON DELETE CASCADE,
  completed_tasks INTEGER DEFAULT 0,
  roadmap_stage TEXT DEFAULT 'Discovery',
  growth_score INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Activities Table
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES public.students(user_id) ON DELETE CASCADE,
  pages_visited TEXT,
  session_time INTEGER DEFAULT 0,
  last_login TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Roadmaps Table
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES public.students(user_id) ON DELETE CASCADE,
  career_goal TEXT,
  roadmap_data JSONB,
  progress_percent INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Questions Table
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT,
  question_text TEXT,
  options JSONB,
  correct_answer INTEGER,
  weight INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Assessments Table
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES public.students(user_id) ON DELETE CASCADE,
  score INTEGER,
  category_scores JSONB,
  skill_level TEXT,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Opportunities Table
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT,
  type TEXT,
  company TEXT,
  link TEXT,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT,
  content TEXT,
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Basic user policies
CREATE POLICY "Users can manage own student record" ON public.students FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "Users can manage own progress" ON public.progress FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "Users can manage own roadmap" ON public.roadmaps FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "Users can manage own assessments" ON public.assessments FOR ALL USING (auth.uid()::text = user_id);
CREATE POLICY "Users can manage own activities" ON public.activities FOR ALL USING (auth.uid()::text = user_id);

-- Read only for shared content
CREATE POLICY "Auth users can read questions" ON public.questions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can read opportunities" ON public.opportunities FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can read announcements" ON public.announcements FOR SELECT TO authenticated USING (true);

-- Admin policies
CREATE POLICY "Admins have full access" ON public.students FOR ALL USING ((SELECT role FROM public.students WHERE user_id = auth.uid()::text) = 'admin');
