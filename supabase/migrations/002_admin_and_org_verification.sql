-- Migration 002: Platform Admins & Organization Verification Workflow
-- Run manually in the Supabase SQL Editor AFTER 001_organization_registration_rpc.sql.
-- Does NOT modify 001 or weaken existing RLS policies on organizations / organization_members.

-- 1. Locked platform_admins table (no client-side INSERT/UPDATE/DELETE policies)
CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.platform_admins FROM PUBLIC;
REVOKE ALL ON TABLE public.platform_admins FROM anon;
REVOKE ALL ON TABLE public.platform_admins FROM authenticated;

-- 2. Check whether the current authenticated caller is a platform admin
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    WHERE pa.user_id = v_user_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_platform_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;

-- 3. Admin-only: list organizations (pending, verified, rejected, or all) with member details
CREATE OR REPLACE FUNCTION public.admin_list_organizations(
  p_status text DEFAULT NULL
)
RETURNS TABLE (
  organization_id uuid,
  name text,
  organization_type text,
  verification_status text,
  created_at timestamptz,
  members jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_status text;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'Platform administrator privileges are required.'
      USING ERRCODE = '42501';
  END IF;

  v_status := NULLIF(pg_catalog.lower(pg_catalog.btrim(coalesce(p_status, ''))), '');
  IF v_status IS NOT NULL AND v_status NOT IN ('pending', 'verified', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification status filter.'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    o.id AS organization_id,
    o.name,
    o.organization_type,
    o.verification_status,
    o.created_at,
    coalesce(
      (
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'user_id', m.user_id,
            'display_name', p.display_name,
            'member_role', m.member_role,
            'membership_status', m.membership_status,
            'created_at', m.created_at
          )
          ORDER BY m.created_at ASC
        )
        FROM public.organization_members m
        LEFT JOIN public.profiles p
          ON p.id = m.user_id
        WHERE m.organization_id = o.id
      ),
      '[]'::jsonb
    ) AS members
  FROM public.organizations o
  WHERE v_status IS NULL OR o.verification_status = v_status
  ORDER BY
    CASE WHEN o.verification_status = 'pending' THEN 0 ELSE 1 END,
    o.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_organizations(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_organizations(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_organizations(text) TO authenticated;

-- 4. Admin-only: approve ('verified') or reject ('rejected') an organization
-- Intentionally leaves member statuses separate; admins activate memberships explicitly.
CREATE OR REPLACE FUNCTION public.admin_review_organization(
  p_organization_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_decision text;
  v_org public.organizations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'Platform administrator privileges are required.'
      USING ERRCODE = '42501';
  END IF;

  v_decision := pg_catalog.lower(pg_catalog.btrim(coalesce(p_decision, '')));
  IF v_decision NOT IN ('verified', 'rejected', 'pending') THEN
    RAISE EXCEPTION 'Decision must be verified, rejected, or pending.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.organizations
  SET verification_status = v_decision
  WHERE id = p_organization_id
  RETURNING * INTO v_org;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Organization not found.'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'organization_id', v_org.id,
    'name', v_org.name,
    'organization_type', v_org.organization_type,
    'verification_status', v_org.verification_status,
    'created_at', v_org.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_organization(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_review_organization(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_review_organization(uuid, text) TO authenticated;

-- 5. Admin-only: activate, suspend, or set pending an organization membership
CREATE OR REPLACE FUNCTION public.admin_update_membership_status(
  p_organization_id uuid,
  p_user_id uuid,
  p_membership_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_admin_id uuid;
  v_status text;
  v_member public.organization_members%ROWTYPE;
BEGIN
  v_admin_id := auth.uid();

  IF v_admin_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = v_admin_id
  ) THEN
    RAISE EXCEPTION 'Platform administrator privileges are required.'
      USING ERRCODE = '42501';
  END IF;

  v_status := pg_catalog.lower(pg_catalog.btrim(coalesce(p_membership_status, '')));
  IF v_status NOT IN ('pending', 'active', 'suspended') THEN
    RAISE EXCEPTION 'Membership status must be pending, active, or suspended.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.organization_members
  SET membership_status = v_status
  WHERE organization_id = p_organization_id
    AND user_id = p_user_id
  RETURNING * INTO v_member;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Organization membership record not found.'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'organization_id', v_member.organization_id,
    'user_id', v_member.user_id,
    'member_role', v_member.member_role,
    'membership_status', v_member.membership_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_membership_status(uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_membership_status(uuid, uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_update_membership_status(uuid, uuid, text) TO authenticated;

-- ============================================================================
-- MANUAL FIRST-ADMIN BOOTSTRAP (Run separately in Supabase SQL Editor)
-- Replace <YOUR_AUTH_USER_UUID> with the UUID from Authentication -> Users:
--
-- INSERT INTO public.platform_admins (user_id)
-- VALUES ('<YOUR_AUTH_USER_UUID>')
-- ON CONFLICT (user_id) DO NOTHING;
-- ============================================================================
