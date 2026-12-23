-- =============================================================================
-- Migration: 20280105000000_career_os_5_foundation.sql
-- Purpose: Additive Career OS 5.0 Schema, Canonical Source-of-Truth Tables,
--          AI Credit Ledger, Coach Ownership Hardening, Integration Registry,
--          Job Freshness Tracking, and Performance Indexes for RLS.
-- =============================================================================

-- 1. Canonical Career Profile (Single Source of Truth)
CREATE TABLE IF NOT EXISTS public.career_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline text DEFAULT '',
  target_roles text[] NOT NULL DEFAULT ARRAY[]::text[],
  career_goals text DEFAULT '',
  location text DEFAULT '',
  work_preferences jsonb NOT NULL DEFAULT '{"remote": true, "hybrid": true, "onsite": true, "notice_period": ""}'::jsonb,
  salary_preferences jsonb NOT NULL DEFAULT '{"currency": "INR", "min_lpa": null, "target_lpa": null}'::jsonb,
  education jsonb NOT NULL DEFAULT '[]'::jsonb,
  experience jsonb NOT NULL DEFAULT '[]'::jsonb,
  projects jsonb NOT NULL DEFAULT '[]'::jsonb,
  latest_resume_text text DEFAULT '',
  source_labels jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_visibility jsonb NOT NULL DEFAULT '{
    "email": false,
    "phone": false,
    "location": true,
    "education": true,
    "experience": true,
    "skills": true,
    "projects": true,
    "certificates": true,
    "resume": false,
    "portfolio": true,
    "career_goals": true
  }'::jsonb,
  ai_memory_enabled boolean NOT NULL DEFAULT true,
  completeness_score integer NOT NULL DEFAULT 0 CHECK (completeness_score >= 0 AND completeness_score <= 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.career_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own career profile" ON public.career_profiles;
CREATE POLICY "Users read own career profile"
  ON public.career_profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Users upsert own career profile" ON public.career_profiles;
CREATE POLICY "Users upsert own career profile"
  ON public.career_profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own career profile" ON public.career_profiles;
CREATE POLICY "Users update own career profile"
  ON public.career_profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages career profiles" ON public.career_profiles;
CREATE POLICY "Service role manages career profiles"
  ON public.career_profiles FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 2. Canonical User Skill Evidence (Never auto-mastered without evidence)
CREATE TABLE IF NOT EXISTS public.user_skill_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  state text NOT NULL DEFAULT 'self_reported' CHECK (
    state IN (
      'unknown',
      'self_reported',
      'resume_detected',
      'course_verified',
      'project_verified',
      'mentor_verified',
      'assessment_verified',
      'mastered'
    )
  ),
  proficiency integer NOT NULL DEFAULT 1 CHECK (proficiency >= 0 AND proficiency <= 5),
  source text NOT NULL DEFAULT 'user_entered' CHECK (
    source IN (
      'user_entered',
      'resume_parsed',
      'linkedin_imported',
      'course_verified',
      'mentor_verified',
      'admin_verified',
      'ai_inferred'
    )
  ),
  confirmed boolean NOT NULL DEFAULT false,
  evidence_ref text,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_skill_unique_ci ON public.user_skill_evidence (user_id, lower(skill_name));
CREATE INDEX IF NOT EXISTS idx_user_skill_user_id ON public.user_skill_evidence (user_id);

ALTER TABLE public.user_skill_evidence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own skill evidence" ON public.user_skill_evidence;
CREATE POLICY "Users read own skill evidence"
  ON public.user_skill_evidence FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Users manage own skill evidence" ON public.user_skill_evidence;
CREATE POLICY "Users manage own skill evidence"
  ON public.user_skill_evidence FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages skill evidence" ON public.user_skill_evidence;
CREATE POLICY "Service role manages skill evidence"
  ON public.user_skill_evidence FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 3. Canonical AI Credit Ledger (Reserve -> Execute -> Settle / Release)
CREATE TABLE IF NOT EXISTS public.ai_credit_accounts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id text,
  balance integer NOT NULL DEFAULT 100 CHECK (balance >= 0),
  reserved_balance integer NOT NULL DEFAULT 0 CHECK (reserved_balance >= 0),
  monthly_allowance integer NOT NULL DEFAULT 100 CHECK (monthly_allowance >= 0),
  rollover integer NOT NULL DEFAULT 0 CHECK (rollover >= 0),
  reset_at timestamptz,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'exhausted', 'suspended')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('grant', 'purchase', 'reserve', 'usage', 'refund', 'release', 'adjustment', 'expiration')),
  amount integer NOT NULL,
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  feature text NOT NULL,
  model text,
  provider text,
  request_id text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_credit_tx_idempotency
  ON public.ai_credit_transactions (user_id, type, request_id)
  WHERE request_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_credit_tx_user_id ON public.ai_credit_transactions (user_id, created_at DESC);

ALTER TABLE public.ai_credit_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_credit_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own credit account" ON public.ai_credit_accounts;
CREATE POLICY "Users read own credit account"
  ON public.ai_credit_accounts FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Service role manages credit accounts" ON public.ai_credit_accounts;
CREATE POLICY "Service role manages credit accounts"
  ON public.ai_credit_accounts FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users read own credit transactions" ON public.ai_credit_transactions;
CREATE POLICY "Users read own credit transactions"
  ON public.ai_credit_transactions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Service role manages credit transactions" ON public.ai_credit_transactions;
CREATE POLICY "Service role manages credit transactions"
  ON public.ai_credit_transactions FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 4. Career Roadmaps, ATS Analyses, Resume Versions, Interview Sessions
CREATE TABLE IF NOT EXISTS public.career_roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_role text NOT NULL,
  source_type text NOT NULL DEFAULT 'manual' CHECK (source_type IN ('manual', 'ai_mentor', 'human_coach')),
  source_label text,
  timeline_months integer NOT NULL DEFAULT 6,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_milestones text[] NOT NULL DEFAULT ARRAY[]::text[],
  total_milestones integer NOT NULL DEFAULT 0,
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_roadmaps_user ON public.career_roadmaps (user_id, updated_at DESC);
ALTER TABLE public.career_roadmaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own roadmaps" ON public.career_roadmaps;
CREATE POLICY "Users manage own roadmaps"
  ON public.career_roadmaps FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages roadmaps" ON public.career_roadmaps;
CREATE POLICY "Service role manages roadmaps"
  ON public.career_roadmaps FOR ALL TO service_role USING (true) WITH CHECK (true);


CREATE TABLE IF NOT EXISTS public.ats_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_role text NOT NULL,
  industry text DEFAULT '',
  overall_score integer NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  format_score integer CHECK (format_score >= 0 AND format_score <= 100),
  keywords_score integer CHECK (keywords_score >= 0 AND keywords_score <= 100),
  readability_score integer CHECK (readability_score >= 0 AND readability_score <= 100),
  impact_score integer CHECK (impact_score >= 0 AND impact_score <= 100),
  grade text,
  present_keywords text[] NOT NULL DEFAULT ARRAY[]::text[],
  missing_keywords text[] NOT NULL DEFAULT ARRAY[]::text[],
  analysis_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ats_analyses_user ON public.ats_analyses (user_id, created_at DESC);
ALTER TABLE public.ats_analyses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own ats analyses" ON public.ats_analyses;
CREATE POLICY "Users manage own ats analyses"
  ON public.ats_analyses FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages ats analyses" ON public.ats_analyses;
CREATE POLICY "Service role manages ats analyses"
  ON public.ats_analyses FOR ALL TO service_role USING (true) WITH CHECK (true);


CREATE TABLE IF NOT EXISTS public.resume_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version_number integer NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT 'Resume',
  target_role text DEFAULT '',
  template text DEFAULT 'modern',
  document jsonb NOT NULL DEFAULT '{}'::jsonb,
  markdown text DEFAULT '',
  source text NOT NULL DEFAULT 'user_entered',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON public.resume_versions (user_id, version_number DESC);
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own resume versions" ON public.resume_versions;
CREATE POLICY "Users manage own resume versions"
  ON public.resume_versions FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages resume versions" ON public.resume_versions;
CREATE POLICY "Service role manages resume versions"
  ON public.resume_versions FOR ALL TO service_role USING (true) WITH CHECK (true);


CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL,
  difficulty text NOT NULL DEFAULT 'medium',
  mode text NOT NULL DEFAULT 'studio',
  interviewer_id text,
  rubric_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  overall_score integer CHECK (overall_score >= 0 AND overall_score <= 100),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON public.interview_sessions (user_id, created_at DESC);
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users manage own interview sessions"
  ON public.interview_sessions FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages interview sessions" ON public.interview_sessions;
CREATE POLICY "Service role manages interview sessions"
  ON public.interview_sessions FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 5. Portfolio Projects & Deployments
CREATE TABLE IF NOT EXISTS public.portfolio_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL DEFAULT 'My Portfolio',
  files_map jsonb NOT NULL DEFAULT '{}'::jsonb,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  version_number integer NOT NULL DEFAULT 1,
  build_status text NOT NULL DEFAULT 'idle' CHECK (build_status IN ('idle', 'building', 'ready', 'failed')),
  deployment_status text NOT NULL DEFAULT 'draft' CHECK (deployment_status IN ('draft', 'building', 'published', 'failed')),
  published_url text,
  last_build_log text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_portfolio_projects_slug ON public.portfolio_projects (lower(slug));
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_user ON public.portfolio_projects (user_id, updated_at DESC);
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own portfolios" ON public.portfolio_projects;
CREATE POLICY "Users manage own portfolios"
  ON public.portfolio_projects FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id OR deployment_status = 'published')
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages portfolios" ON public.portfolio_projects;
CREATE POLICY "Service role manages portfolios"
  ON public.portfolio_projects FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 6. OAuth Integration Connections (Secrets remain server-only; status visible to owner/admin)
CREATE TABLE IF NOT EXISTS public.integration_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('google_calendar', 'linkedin', 'github', 'google_workspace')),
  provider_member_id text,
  status text NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'expired', 'disconnected', 'error', 'permission_limited')),
  scopes text[] NOT NULL DEFAULT ARRAY[]::text[],
  expires_at timestamptz,
  last_checked_at timestamptz,
  last_error text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_integration_conn_user_provider ON public.integration_connections (user_id, provider);
ALTER TABLE public.integration_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own integration status" ON public.integration_connections;
CREATE POLICY "Users view own integration status"
  ON public.integration_connections FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

DROP POLICY IF EXISTS "Service role manages integration connections" ON public.integration_connections;
CREATE POLICY "Service role manages integration connections"
  ON public.integration_connections FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 7. Username Aliases & Audit Trail
CREATE TABLE IF NOT EXISTS public.username_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  old_username text NOT NULL,
  new_username text NOT NULL,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_username_aliases_old ON public.username_aliases (lower(old_username));
CREATE INDEX IF NOT EXISTS idx_username_aliases_user ON public.username_aliases (user_id, created_at DESC);
ALTER TABLE public.username_aliases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can resolve username aliases" ON public.username_aliases;
CREATE POLICY "Public can resolve username aliases"
  ON public.username_aliases FOR SELECT TO public
  USING (true);

DROP POLICY IF EXISTS "Service role manages username aliases" ON public.username_aliases;
CREATE POLICY "Service role manages username aliases"
  ON public.username_aliases FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 8. Evidence-Based Career Outcomes
CREATE TABLE IF NOT EXISTS public.career_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  outcome_type text NOT NULL CHECK (outcome_type IN ('interview', 'offer', 'promotion', 'course_completion', 'project', 'skill_milestone')),
  title text NOT NULL,
  organization text,
  compensation_inr numeric(12,2),
  source text NOT NULL DEFAULT 'user_entered' CHECK (source IN ('user_entered', 'mentor_verified', 'platform_evidence', 'integration_verified')),
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'achieved', 'verified')),
  evidence_url text,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_career_outcomes_user ON public.career_outcomes (user_id, created_at DESC);
ALTER TABLE public.career_outcomes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own outcomes" ON public.career_outcomes;
CREATE POLICY "Users manage own outcomes"
  ON public.career_outcomes FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id OR visibility = 'public')
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Service role manages outcomes" ON public.career_outcomes;
CREATE POLICY "Service role manages outcomes"
  ON public.career_outcomes FOR ALL TO service_role USING (true) WITH CHECK (true);


-- 9. Coach Ownership Hardening & Indexes
ALTER TABLE IF EXISTS public.coaches ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE IF EXISTS public.creators ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_coaches_owner ON public.coaches (owner_user_id);
CREATE INDEX IF NOT EXISTS idx_coach_bookings_coach_sched ON public.coach_bookings (coach_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_coach_bookings_user ON public.coach_bookings (user_id);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'coaches') THEN
    DROP POLICY IF EXISTS "Coaches can update own profile" ON public.coaches;
    CREATE POLICY "Coaches can update own profile"
      ON public.coaches FOR UPDATE TO authenticated
      USING ((select auth.uid()) = owner_user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'))
      WITH CHECK ((select auth.uid()) = owner_user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

    DROP POLICY IF EXISTS "Anyone can view published coaches" ON public.coaches;
    CREATE POLICY "Anyone can view published coaches"
      ON public.coaches FOR SELECT TO public
      USING (visibility = 'published' AND is_demo = false);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'coach_bookings') THEN
    DROP POLICY IF EXISTS "Users view own bookings" ON public.coach_bookings;
    CREATE POLICY "Users view own bookings"
      ON public.coach_bookings FOR SELECT TO authenticated
      USING ((select auth.uid()) = user_id OR public.has_role((select auth.uid()), 'super_admin') OR public.has_role((select auth.uid()), 'admin'));

    DROP POLICY IF EXISTS "Service role manages coach bookings" ON public.coach_bookings;
    CREATE POLICY "Service role manages coach bookings"
      ON public.coach_bookings FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;
