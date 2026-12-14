-- ============================================================================
-- GramSeva: 003_security_tests.sql
-- Verification test cases for RLS, role escalation, and unauthorized access.
-- Run inside a transaction that rolls back so test data is not persisted.
-- ============================================================================

BEGIN;

-- Test 1: Unauthenticated user (anon) cannot read complaints or profiles
SET LOCAL ROLE anon;
DO $$
DECLARE
  cnt INT;
BEGIN
  SELECT count(*) INTO cnt FROM public.complaints;
  IF cnt <> 0 THEN
    RAISE EXCEPTION 'SECURITY FAILURE: anon could read % complaints', cnt;
  END IF;
END $$;

-- Test 2: Citizen role escalation must fail
-- Simulate authenticated citizen trying to update own role to 'admin'
RESET ROLE;
-- Note: In Supabase SQL Editor, test with actual auth.users UUIDs via:
-- SELECT set_config('request.jwt.claims', '{"sub":"<CITIZEN_A_UUID>","role":"authenticated"}', true);
-- SET LOCAL ROLE authenticated;
-- UPDATE public.profiles SET role = 'admin' WHERE id = '<CITIZEN_A_UUID>';
-- Expected: ERROR: Unauthorized: only administrators may change user roles

-- Test 3: Citizen A cannot read Citizen B's complaints
-- SELECT count(*) FROM public.complaints WHERE citizen_id = '<CITIZEN_B_UUID>';
-- Expected: 0 rows

-- Test 4: Official cannot update an unassigned complaint
-- SELECT public.update_complaint_status_secure('<UNASSIGNED_COMPLAINT_UUID>', 'In Progress', 'Test');
-- Expected: ERROR: Unauthorized: complaint is not assigned to you

ROLLBACK;
