-- ============================================================================
-- GramSeva: 002_rls_and_storage.sql
-- Row Level Security policies, role protection, RPCs, and Storage buckets
-- ============================================================================

-- ----------------------------------------------------------------------------
-- AUTHORIZATION HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_official()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'official' AND is_active = TRUE
  );
$$;

-- Prevent non-admin users from escalating or modifying their role
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized: only administrators may change user roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- ----------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_admin()
    OR (
      public.is_official() AND EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.citizen_id = profiles.id
          AND c.assigned_official_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- COMPLAINTS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "complaints_select_authorized" ON public.complaints;
CREATE POLICY "complaints_select_authorized"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    citizen_id = auth.uid()
    OR assigned_official_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "complaints_insert_own_citizen" ON public.complaints;
CREATE POLICY "complaints_insert_own_citizen"
  ON public.complaints FOR INSERT
  TO authenticated
  WITH CHECK (
    citizen_id = auth.uid()
    AND assigned_official_id IS NULL
  );

DROP POLICY IF EXISTS "complaints_update_official_or_admin" ON public.complaints;
CREATE POLICY "complaints_update_official_or_admin"
  ON public.complaints FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (public.is_official() AND assigned_official_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR (public.is_official() AND assigned_official_id = auth.uid())
  );

-- ----------------------------------------------------------------------------
-- COMPLAINT UPDATES POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "complaint_updates_select_authorized" ON public.complaint_updates;
CREATE POLICY "complaint_updates_select_authorized"
  ON public.complaint_updates FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_updates.complaint_id
        AND (c.citizen_id = auth.uid() OR c.assigned_official_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "complaint_updates_insert_authorized" ON public.complaint_updates;
CREATE POLICY "complaint_updates_insert_authorized"
  ON public.complaint_updates FOR INSERT
  TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.id = complaint_updates.complaint_id
          AND c.assigned_official_id = auth.uid()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- OFFICIAL ASSIGNMENTS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "official_assignments_select_authorized" ON public.official_assignments;
CREATE POLICY "official_assignments_select_authorized"
  ON public.official_assignments FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR official_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = official_assignments.complaint_id
        AND c.citizen_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "official_assignments_admin_insert" ON public.official_assignments;
CREATE POLICY "official_assignments_admin_insert"
  ON public.official_assignments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() AND assigned_by = auth.uid());

DROP POLICY IF EXISTS "official_assignments_admin_update" ON public.official_assignments;
CREATE POLICY "official_assignments_admin_update"
  ON public.official_assignments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own_read" ON public.notifications;
CREATE POLICY "notifications_update_own_read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_admin_or_official" ON public.notifications;
CREATE POLICY "notifications_insert_admin_or_official"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR public.is_official());

-- ----------------------------------------------------------------------------
-- FEEDBACK POLICIES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "feedback_select_authorized" ON public.feedback;
CREATE POLICY "feedback_select_authorized"
  ON public.feedback FOR SELECT
  TO authenticated
  USING (
    citizen_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = feedback.complaint_id
        AND c.assigned_official_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "feedback_insert_eligible_citizen" ON public.feedback;
CREATE POLICY "feedback_insert_eligible_citizen"
  ON public.feedback FOR INSERT
  TO authenticated
  WITH CHECK (
    citizen_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = feedback.complaint_id
        AND c.citizen_id = auth.uid()
        AND c.status = 'Resolved'
    )
  );

-- ----------------------------------------------------------------------------
-- SECURE RPCs FOR TRUSTED OPERATIONS
-- ----------------------------------------------------------------------------

-- Admin-only role promotion
CREATE OR REPLACE FUNCTION public.promote_user_role(target_user_id UUID, new_role TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  IF new_role NOT IN ('citizen', 'official', 'admin') THEN
    RAISE EXCEPTION 'Invalid role: %', new_role;
  END IF;

  UPDATE public.profiles
  SET role = new_role
  WHERE id = target_user_id;
END;
$$;

-- Secure complaint status update + audit + notification in one transaction
CREATE OR REPLACE FUNCTION public.update_complaint_status_secure(
  p_complaint_id UUID,
  p_new_status TEXT,
  p_remarks TEXT DEFAULT NULL,
  p_resolution_notes TEXT DEFAULT NULL,
  p_resolution_images TEXT[] DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_complaint public.complaints%ROWTYPE;
  v_actor_role TEXT;
BEGIN
  v_actor_role := public.current_user_role();
  IF v_actor_role NOT IN ('admin', 'official') THEN
    RAISE EXCEPTION 'Unauthorized: only officials or admins can update complaint status';
  END IF;

  SELECT * INTO v_complaint FROM public.complaints WHERE id = p_complaint_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Complaint not found';
  END IF;

  IF v_actor_role = 'official' AND v_complaint.assigned_official_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: complaint is not assigned to you';
  END IF;

  UPDATE public.complaints
  SET
    status = p_new_status,
    resolution_notes = COALESCE(p_resolution_notes, resolution_notes),
    resolution_image_paths = COALESCE(p_resolution_images, resolution_image_paths),
    resolved_at = CASE WHEN p_new_status = 'Resolved' THEN NOW() ELSE resolved_at END
  WHERE id = p_complaint_id;

  INSERT INTO public.complaint_updates (complaint_id, actor_id, previous_status, new_status, remarks)
  VALUES (p_complaint_id, auth.uid(), v_complaint.status, p_new_status, p_remarks);

  INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
  VALUES (
    v_complaint.citizen_id,
    p_complaint_id,
    'Status Updated: ' || p_new_status,
    'Complaint ' || v_complaint.reference_id || ' status changed from ' || v_complaint.status || ' to ' || p_new_status ||
      CASE WHEN p_remarks IS NOT NULL AND trim(p_remarks) <> '' THEN '. Remarks: ' || p_remarks ELSE '' END,
    CASE WHEN p_new_status = 'Resolved' THEN 'resolved' ELSE 'status_update' END
  );
END;
$$;

-- Secure official assignment + audit + notification
CREATE OR REPLACE FUNCTION public.assign_complaint_official_secure(
  p_complaint_id UUID,
  p_official_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_complaint public.complaints%ROWTYPE;
  v_official_role TEXT;
  v_official_name TEXT;
  v_next_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: only administrators can assign complaints';
  END IF;

  SELECT * INTO v_complaint FROM public.complaints WHERE id = p_complaint_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Complaint not found';
  END IF;

  SELECT role, full_name INTO v_official_role, v_official_name
  FROM public.profiles WHERE id = p_official_id AND is_active = TRUE;

  IF v_official_role NOT IN ('official', 'admin') THEN
    RAISE EXCEPTION 'Target user is not an active official or admin';
  END IF;

  UPDATE public.official_assignments
  SET is_active = FALSE
  WHERE complaint_id = p_complaint_id AND is_active = TRUE;

  INSERT INTO public.official_assignments (complaint_id, official_id, assigned_by, notes, is_active)
  VALUES (p_complaint_id, p_official_id, auth.uid(), p_notes, TRUE);

  v_next_status := CASE WHEN v_complaint.status = 'Submitted' THEN 'Under Review' ELSE v_complaint.status END;

  UPDATE public.complaints
  SET assigned_official_id = p_official_id,
      status = v_next_status
  WHERE id = p_complaint_id;

  INSERT INTO public.complaint_updates (complaint_id, actor_id, previous_status, new_status, remarks)
  VALUES (
    p_complaint_id,
    auth.uid(),
    v_complaint.status,
    v_next_status,
    'Assigned to ' || v_official_name || COALESCE(' — ' || NULLIF(trim(p_notes), ''), '')
  );

  INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
  VALUES (
    v_complaint.citizen_id,
    p_complaint_id,
    'Official Assigned',
    'Complaint ' || v_complaint.reference_id || ' has been assigned to ' || v_official_name || ' for review.',
    'assignment'
  );

  INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
  VALUES (
    p_official_id,
    p_complaint_id,
    'New Complaint Assigned',
    'Complaint ' || v_complaint.reference_id || ' ("' || v_complaint.title || '") has been assigned to you.',
    'assignment'
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-images', 'complaint-images', FALSE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('resolution-images', 'resolution-images', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Citizens can upload to their own folder: <auth.uid()>/<filename>
DROP POLICY IF EXISTS "complaint_images_citizen_insert" ON storage.objects;
CREATE POLICY "complaint_images_citizen_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'complaint-images'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- Authorized users can read complaint images
DROP POLICY IF EXISTS "complaint_images_authorized_select" ON storage.objects;
CREATE POLICY "complaint_images_authorized_select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'complaint-images'
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.assigned_official_id = auth.uid()
          AND name = ANY(c.image_paths)
      )
    )
  );

-- Officials & admins can upload resolution images
DROP POLICY IF EXISTS "resolution_images_official_admin_insert" ON storage.objects;
CREATE POLICY "resolution_images_official_admin_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resolution-images'
    AND (public.is_admin() OR public.is_official())
  );

-- Authorized users can read resolution images
DROP POLICY IF EXISTS "resolution_images_authorized_select" ON storage.objects;
CREATE POLICY "resolution_images_authorized_select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resolution-images'
    AND (
      public.is_admin()
      OR public.is_official()
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.citizen_id = auth.uid()
          AND name = ANY(c.resolution_image_paths)
      )
    )
  );
