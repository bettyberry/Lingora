-- ============================================================================
-- Lingora — Initial Normalized PostgreSQL Schema & Row Level Security
-- Target: Supabase PostgreSQL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Languages (Learning & Explanation language catalog)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  native_name TEXT NOT NULL,
  script_direction TEXT NOT NULL DEFAULT 'ltr' CHECK (script_direction IN ('ltr', 'rtl')),
  is_learning_enabled BOOLEAN NOT NULL DEFAULT false,
  is_explanation_enabled BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_name TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  transcript_retention_days INTEGER NOT NULL DEFAULT 90 CHECK (transcript_retention_days IN (7, 30, 90, 365)),
  ai_disclosure_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, preferred_name)
  VALUES (
    NEW.id,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'preferred_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Learning Preferences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  explanation_language_code TEXT NOT NULL REFERENCES public.languages(code),
  target_language_code TEXT NOT NULL REFERENCES public.languages(code),
  proficiency_level TEXT NOT NULL CHECK (
    proficiency_level IN ('beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced')
  ),
  estimated_level TEXT NOT NULL DEFAULT 'beginner' CHECK (
    estimated_level IN ('beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced')
  ),
  learning_goals TEXT[] NOT NULL DEFAULT '{}',
  learning_style TEXT NOT NULL DEFAULT 'gentle_conversation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_learning_preferences_user_id
  ON public.learning_preferences(user_id);

CREATE TRIGGER trg_learning_preferences_updated_at
  BEFORE UPDATE ON public.learning_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. AI Personas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_personas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  tone TEXT NOT NULL,
  bio TEXT NOT NULL,
  system_prompt_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. Scenarios
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  target_language_code TEXT NOT NULL REFERENCES public.languages(code),
  recommended_level TEXT NOT NULL CHECK (
    recommended_level IN ('beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced')
  ),
  persona_id UUID REFERENCES public.ai_personas(id) ON DELETE SET NULL,
  opening_prompt TEXT NOT NULL,
  suggested_starters TEXT[] NOT NULL DEFAULT '{}',
  context_instructions TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_active_lang
  ON public.scenarios(is_active, target_language_code, sort_order);

-- ----------------------------------------------------------------------------
-- 6. Conversations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scenario_id UUID REFERENCES public.scenarios(id) ON DELETE SET NULL,
  persona_id UUID REFERENCES public.ai_personas(id) ON DELETE SET NULL,
  target_language_code TEXT NOT NULL REFERENCES public.languages(code),
  explanation_language_code TEXT NOT NULL REFERENCES public.languages(code),
  difficulty_level TEXT NOT NULL CHECK (
    difficulty_level IN ('beginner', 'elementary', 'intermediate', 'upper_intermediate', 'advanced')
  ),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  message_count INTEGER NOT NULL DEFAULT 0,
  ai_provider_used TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_created
  ON public.conversations(user_id, created_at DESC);

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  explanation_note TEXT,
  gentle_correction TEXT,
  modality TEXT NOT NULL DEFAULT 'text' CHECK (modality IN ('text', 'voice')),
  audio_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON public.messages(conversation_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_messages_user_id
  ON public.messages(user_id);

-- ----------------------------------------------------------------------------
-- 8. Assessments (End-of-session supportive reflection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL UNIQUE REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  what_went_well TEXT[] NOT NULL DEFAULT '{}',
  important_mistakes JSONB NOT NULL DEFAULT '[]',
  better_expressions JSONB NOT NULL DEFAULT '[]',
  new_vocabulary JSONB NOT NULL DEFAULT '[]',
  grammar_suggestions TEXT[] NOT NULL DEFAULT '{}',
  recommended_next_activity TEXT NOT NULL,
  encouragement_summary TEXT NOT NULL,
  estimated_level_snapshot TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assessments_user_created
  ON public.assessments(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. Vocabulary
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language_code TEXT NOT NULL REFERENCES public.languages(code),
  term TEXT NOT NULL,
  part_of_speech TEXT,
  definition TEXT NOT NULL,
  example_sentence TEXT NOT NULL,
  explanation_language_code TEXT REFERENCES public.languages(code),
  explanation_translation TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (language_code, term)
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_lang_term
  ON public.vocabulary(language_code, term);

-- ----------------------------------------------------------------------------
-- 10. User Vocabulary
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocabulary_id UUID NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  source_conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'reviewing', 'learned')),
  personal_note TEXT,
  review_count INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ,
  learned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, vocabulary_id)
);

CREATE INDEX IF NOT EXISTS idx_user_vocabulary_user_status
  ON public.user_vocabulary(user_id, status, created_at DESC);

CREATE TRIGGER trg_user_vocabulary_updated_at
  BEFORE UPDATE ON public.user_vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. Daily Progress
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  practice_date DATE NOT NULL,
  sessions_completed INTEGER NOT NULL DEFAULT 0,
  practice_seconds INTEGER NOT NULL DEFAULT 0,
  messages_sent INTEGER NOT NULL DEFAULT 0,
  words_saved INTEGER NOT NULL DEFAULT 0,
  words_learned INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, practice_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_progress_user_date
  ON public.daily_progress(user_id, practice_date DESC);

CREATE TRIGGER trg_daily_progress_updated_at
  BEFORE UPDATE ON public.daily_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_progress ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog policies
CREATE POLICY "Catalog languages readable by everyone"
  ON public.languages FOR SELECT
  USING (true);

CREATE POLICY "Active AI personas readable by everyone"
  ON public.ai_personas FOR SELECT
  USING (is_active = true);

CREATE POLICY "Active scenarios readable by everyone"
  ON public.scenarios FOR SELECT
  USING (is_active = true);

-- Profiles: strict owner access
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- Learning preferences: strict owner access
CREATE POLICY "Users can manage own learning preferences"
  ON public.learning_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Conversations: strict owner access
CREATE POLICY "Users can manage own conversations"
  ON public.conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Messages: strict owner access + ownership of parent conversation
CREATE POLICY "Users can read own messages"
  ON public.messages FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own messages"
  ON public.messages FOR DELETE
  USING (auth.uid() = user_id);

-- Assessments: strict owner access
CREATE POLICY "Users can manage own assessments"
  ON public.assessments FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Vocabulary: shared readable by authenticated users; creators can modify own
CREATE POLICY "Authenticated users can read vocabulary"
  ON public.vocabulary FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert vocabulary"
  ON public.vocabulary FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Creators can update own vocabulary"
  ON public.vocabulary FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- User Vocabulary: strict owner access
CREATE POLICY "Users can manage own user_vocabulary"
  ON public.user_vocabulary FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Daily Progress: strict owner access
CREATE POLICY "Users can manage own daily_progress"
  ON public.daily_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
