-- User Feedback & Public Review Approval Queue (Career OS 5.0)
-- Users submit feedback/reviews with optional rating & screenshot (status defaults to 'pending').
-- Admin reviews and sets status = 'approved' -> auto-published publicly (excluding private email/audit fields).

CREATE TABLE IF NOT EXISTS public.user_feedback_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL DEFAULT 'Learner',
  user_email TEXT,
  user_role TEXT DEFAULT 'Learner',
  user_avatar TEXT,
  category TEXT NOT NULL DEFAULT 'feedback' CHECK (category IN ('suggestion', 'bug', 'feature_request', 'feedback', 'other')),
  rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  screenshot_url TEXT,
  page_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_feedback_reviews ENABLE ROW LEVEL SECURITY;

-- Public & authenticated users can read ONLY approved public reviews
DROP POLICY IF EXISTS "Public read approved user feedback" ON public.user_feedback_reviews;
CREATE POLICY "Public read approved user feedback"
  ON public.user_feedback_reviews
  FOR SELECT
  USING (status = 'approved');

-- Authenticated users can read their own submitted feedback
DROP POLICY IF EXISTS "Users read own feedback" ON public.user_feedback_reviews;
CREATE POLICY "Users read own feedback"
  ON public.user_feedback_reviews
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Authenticated or visitor feedback is inserted via trusted server function,
-- while direct RLS INSERT requires pending status and owned user_id
DROP POLICY IF EXISTS "Users insert own pending feedback" ON public.user_feedback_reviews;
CREATE POLICY "Users insert own pending feedback"
  ON public.user_feedback_reviews
  FOR INSERT
  WITH CHECK (
    status = 'pending'
    AND (user_id IS NULL OR auth.uid() = user_id)
  );

-- Only admins/super_admins can moderate or delete feedback
DROP POLICY IF EXISTS "Admins manage all user feedback" ON public.user_feedback_reviews;
CREATE POLICY "Admins manage all user feedback"
  ON public.user_feedback_reviews
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('admin', 'super_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('admin', 'super_admin')
    )
  );
