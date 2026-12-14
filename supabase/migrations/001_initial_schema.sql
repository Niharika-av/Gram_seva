-- ============================================================================
-- GramSeva: 001_initial_schema.sql
-- Complete PostgreSQL schema, sequences, triggers, and workflow automation
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Sequence for human-readable complaint reference IDs (e.g. GS-2026-00001)
CREATE SEQUENCE IF NOT EXISTS public.complaint_ref_seq START 1;

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE (linked to auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  village TEXT,
  ward_number TEXT,
  address TEXT,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'official', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_village ON public.profiles(village);

-- ----------------------------------------------------------------------------
-- 2. COMPLAINTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id TEXT UNIQUE NOT NULL,
  citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_official_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 5),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 10),
  category TEXT NOT NULL CHECK (
    category IN ('Roads', 'Water Supply', 'Sanitation', 'Drainage', 'Streetlights', 'Other')
  ),
  village TEXT NOT NULL CHECK (char_length(trim(village)) >= 2),
  location TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  image_paths TEXT[] NOT NULL DEFAULT '{}',
  resolution_image_paths TEXT[] NOT NULL DEFAULT '{}',
  resolution_notes TEXT,
  resolved_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Submitted' CHECK (
    status IN ('Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected')
  ),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (
    priority IN ('Low', 'Medium', 'High', 'Urgent')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_citizen_id ON public.complaints(citizen_id);
CREATE INDEX IF NOT EXISTS idx_complaints_official_id ON public.complaints(assigned_official_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_village ON public.complaints(village);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_reference_id ON public.complaints(reference_id);

-- ----------------------------------------------------------------------------
-- 3. COMPLAINT UPDATES (Immutable Audit Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaint_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (
    new_status IN ('Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected')
  ),
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaint_updates_complaint_id ON public.complaint_updates(complaint_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 4. OFFICIAL ASSIGNMENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.official_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  official_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_official_assignments_complaint ON public.official_assignments(complaint_id);
CREATE INDEX IF NOT EXISTS idx_official_assignments_official ON public.official_assignments(official_id, is_active);

-- ----------------------------------------------------------------------------
-- 5. NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'status_update', 'assignment', 'resolved', 'alert')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. FEEDBACK
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL UNIQUE REFERENCES public.complaints(id) ON DELETE CASCADE,
  citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_unsatisfactory BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_citizen_id ON public.feedback(citizen_id);

-- ----------------------------------------------------------------------------
-- HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Safely create citizen profile on auth.users signup (never trusts client role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, village, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data ->> 'phone',
    NEW.raw_user_meta_data ->> 'village',
    'citizen'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Generate unique human-readable reference ID (GS-YYYY-NNNNN)
CREATE OR REPLACE FUNCTION public.generate_complaint_reference_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_num BIGINT;
BEGIN
  seq_num := nextval('public.complaint_ref_seq');
  NEW.reference_id := 'GS-' || to_char(NOW(), 'YYYY') || '-' || lpad(seq_num::TEXT, 5, '0');
  NEW.status := 'Submitted';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaints_generate_ref ON public.complaints;
CREATE TRIGGER trg_complaints_generate_ref
  BEFORE INSERT ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.generate_complaint_reference_id();

-- Create initial complaint_updates entry and citizen notification on complaint creation
CREATE OR REPLACE FUNCTION public.handle_complaint_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.complaint_updates (complaint_id, actor_id, previous_status, new_status, remarks)
  VALUES (NEW.id, NEW.citizen_id, NULL, 'Submitted', 'Complaint registered by citizen.');

  INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
  VALUES (
    NEW.citizen_id,
    NEW.id,
    'Complaint Submitted',
    'Your complaint ' || NEW.reference_id || ' ("' || NEW.title || '") has been received.',
    'info'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_created_audit ON public.complaints;
CREATE TRIGGER trg_complaint_created_audit
  AFTER INSERT ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.handle_complaint_created();

-- Enforce valid status transitions and set resolved_at
CREATE OR REPLACE FUNCTION public.validate_complaint_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF OLD.status = 'Submitted' AND NEW.status NOT IN ('Under Review', 'In Progress', 'Rejected') THEN
      RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'Under Review' AND NEW.status NOT IN ('In Progress', 'Resolved', 'Rejected') THEN
      RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status = 'In Progress' AND NEW.status NOT IN ('Resolved', 'Rejected') THEN
      RAISE EXCEPTION 'Invalid status transition from % to %', OLD.status, NEW.status;
    ELSIF OLD.status IN ('Resolved', 'Rejected') THEN
      RAISE EXCEPTION 'Cannot transition complaint out of terminal status %', OLD.status;
    END IF;

    IF NEW.status = 'Resolved' AND NEW.resolved_at IS NULL THEN
      NEW.resolved_at := NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_complaint_transition ON public.complaints;
CREATE TRIGGER trg_validate_complaint_transition
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.validate_complaint_transition();
