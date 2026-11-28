-- MedShare Organization Registration & User-Scoped Retrieval RPCs
-- Run this migration in the Supabase SQL Editor.
-- Assumes public.organizations and public.organization_members already exist with RLS enabled.

CREATE OR REPLACE FUNCTION public.register_organization(
  p_name text,
  p_organization_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_name text;
  v_org_type text;
  v_org public.organizations%ROWTYPE;
  v_member public.organization_members%ROWTYPE;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to register an organization.'
      USING ERRCODE = '42501';
  END IF;

  v_name := pg_catalog.btrim(coalesce(p_name, ''));
  v_org_type := pg_catalog.lower(pg_catalog.btrim(coalesce(p_organization_type, '')));

  IF pg_catalog.char_length(v_name) < 2 OR pg_catalog.char_length(v_name) > 150 THEN
    RAISE EXCEPTION 'Organization name must be between 2 and 150 characters.'
      USING ERRCODE = '22023';
  END IF;

  IF v_org_type NOT IN ('hospital', 'pharmacy', 'ngo') THEN
    RAISE EXCEPTION 'Organization type must be hospital, pharmacy, or ngo.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.organizations o
    INNER JOIN public.organization_members m
      ON m.organization_id = o.id
    WHERE m.user_id = v_user_id
      AND pg_catalog.lower(o.name) = pg_catalog.lower(v_name)
      AND o.verification_status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a pending registration for this organization name.'
      USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.organizations (
    name,
    organization_type,
    verification_status
  )
  VALUES (
    v_name,
    v_org_type,
    'pending'
  )
  RETURNING * INTO v_org;

  INSERT INTO public.organization_members (
    organization_id,
    user_id,
    member_role,
    membership_status
  )
  VALUES (
    v_org.id,
    v_user_id,
    'owner',
    'pending'
  )
  RETURNING * INTO v_member;

  RETURN pg_catalog.jsonb_build_object(
    'organization_id', v_org.id,
    'name', v_org.name,
    'organization_type', v_org.organization_type,
    'verification_status', v_org.verification_status,
    'member_role', v_member.member_role,
    'membership_status', v_member.membership_status,
    'created_at', v_org.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.register_organization(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.register_organization(text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.register_organization(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_organizations()
RETURNS TABLE (
  organization_id uuid,
  name text,
  organization_type text,
  verification_status text,
  member_role text,
  membership_status text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to view your organization registrations.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    o.id AS organization_id,
    o.name,
    o.organization_type,
    o.verification_status,
    m.member_role,
    m.membership_status,
    o.created_at
  FROM public.organization_members m
  INNER JOIN public.organizations o
    ON o.id = m.organization_id
  WHERE m.user_id = v_user_id
  ORDER BY o.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_organizations() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_organizations() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_organizations() TO authenticated;
