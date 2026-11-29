-- ==============================================================================
-- 2026-11-29 · Security hardening
-- 1. Users may update their own profiles/teachers/institutes rows through RLS,
--    but nothing stopped them changing privileged columns (role, verification,
--    featured, fee paid, unlocked contacts) with a direct Supabase call.
--    is_admin() reads profiles.role, so self-setting role = 'ADMIN' would have
--    opened every admin policy. These triggers reject such changes unless the
--    caller is the API's service role, a real admin, or the SQL editor.
-- 2. SECURITY DEFINER helpers get a fixed search_path.
-- Safe to run more than once.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN');
$$;

-- True for the API (service_role key), the SQL editor / migrations, and admins.
CREATE OR REPLACE FUNCTION public.is_privileged_writer()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role TEXT := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    (NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  );
BEGIN
  IF v_role = 'service_role' THEN RETURN TRUE; END IF;
  -- No JWT: a direct database session (SQL editor, migrations, cron, Supabase Auth's signup trigger).
  IF v_role IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin') THEN RETURN TRUE; END IF;
  RETURN public.is_admin();
END;
$$;

-- Rejects a change to any column named in TG_ARGV by a non-privileged caller.
CREATE OR REPLACE FUNCTION public.guard_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_col TEXT;
  v_new JSONB := to_jsonb(NEW);
  v_old JSONB := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE '{}'::jsonb END;
BEGIN
  IF public.is_privileged_writer() THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    -- Self-created profiles may only take a self-service role.
    IF TG_TABLE_NAME = 'profiles' AND UPPER(COALESCE(v_new ->> 'role', '')) NOT IN ('', 'TEACHER', 'INSTITUTE') THEN
      RAISE EXCEPTION 'Not allowed to set role %', v_new ->> 'role' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  FOREACH v_col IN ARRAY TG_ARGV LOOP
    IF v_new ? v_col AND (v_new -> v_col) IS DISTINCT FROM (v_old -> v_col) THEN
      RAISE EXCEPTION 'Not allowed to change %.%', TG_TABLE_NAME, v_col USING ERRCODE = '42501';
    END IF;
  END LOOP;

  -- Payment flags inside custom_fields are server-written too.
  IF v_new ? 'custom_fields' AND (
       (v_new -> 'custom_fields' -> 'is_platform_fee_paid') IS DISTINCT FROM (v_old -> 'custom_fields' -> 'is_platform_fee_paid')
    OR (v_new -> 'custom_fields' -> 'platform_fee_paid_at') IS DISTINCT FROM (v_old -> 'custom_fields' -> 'platform_fee_paid_at')
  ) THEN
    RAISE EXCEPTION 'Not allowed to change payment status' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profiles_privileged ON public.profiles;
CREATE TRIGGER guard_profiles_privileged
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_privileged_columns('role', 'email', 'id');

DROP TRIGGER IF EXISTS guard_teachers_privileged ON public.teachers;
CREATE TRIGGER guard_teachers_privileged
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.guard_privileged_columns(
    'id', 'verification_status', 'verified_at', 'verified_by', 'verification_notes',
    'featured_on_homepage', 'is_admin_created', 'admin_notes', 'flagged',
    'is_platform_fee_paid', 'platform_fee_paid_at', 'profile_status'
  );

DROP TRIGGER IF EXISTS guard_institutes_privileged ON public.institutes;
CREATE TRIGGER guard_institutes_privileged
  BEFORE UPDATE ON public.institutes
  FOR EACH ROW EXECUTE FUNCTION public.guard_privileged_columns(
    'id', 'verification_status', 'verified', 'verified_at', 'verified_by', 'verification_notes',
    'featured_on_homepage', 'is_admin_created', 'admin_notes', 'flagged', 'status', 'unlocked_teachers'
  );

-- Applications: the institute may move the status, but never re-point the row.
DROP TRIGGER IF EXISTS guard_applications_privileged ON public.applications;
CREATE TRIGGER guard_applications_privileged
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_privileged_columns('id', 'vacancy_id', 'teacher_id', 'institute_id');

-- Vacancies: an institute can't hand a vacancy to another institute.
DROP TRIGGER IF EXISTS guard_vacancies_privileged ON public.vacancies;
CREATE TRIGGER guard_vacancies_privileged
  BEFORE UPDATE ON public.vacancies
  FOR EACH ROW EXECUTE FUNCTION public.guard_privileged_columns('id', 'institute_id');

REVOKE ALL ON FUNCTION public.is_privileged_writer() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.guard_privileged_columns() FROM PUBLIC, anon, authenticated;
