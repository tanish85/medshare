-- Migration 003: Organization Medicine Inventory & Verified Public Listing View
-- Run manually in the Supabase SQL Editor AFTER 002_admin_and_org_verification.sql.

CREATE TABLE IF NOT EXISTS public.organization_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  medicine_name text NOT NULL,
  strength text NOT NULL,
  dosage_form text NOT NULL DEFAULT 'Tablets',
  quantity integer NOT NULL CHECK (quantity >= 0),
  expiry_date date NOT NULL,
  batch_reference text,
  storage_requirement text,
  prescription_required boolean NOT NULL DEFAULT true,
  is_available boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_inventory_org_id
  ON public.organization_inventory (organization_id);

CREATE INDEX IF NOT EXISTS idx_org_inventory_med_name
  ON public.organization_inventory (pg_catalog.lower(medicine_name));

ALTER TABLE public.organization_inventory ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.organization_inventory FROM PUBLIC;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.organization_inventory FROM authenticated;
GRANT SELECT ON TABLE public.organization_inventory TO anon, authenticated;

-- Public/Authenticated can view available, unexpired stock ONLY from verified organizations
CREATE POLICY "Anyone can view available inventory of verified organizations"
  ON public.organization_inventory
  FOR SELECT
  TO anon, authenticated
  USING (
    is_available = true
    AND quantity > 0
    AND expiry_date >= CURRENT_DATE
    AND EXISTS (
      SELECT 1
      FROM public.organizations o
      WHERE o.id = organization_inventory.organization_id
        AND o.verification_status = 'verified'
    )
  );

-- Active members of a verified organization can view all inventory items of their organization
CREATE POLICY "Active verified org members can view own org inventory"
  ON public.organization_inventory
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.organizations o
      INNER JOIN public.organization_members m
        ON m.organization_id = o.id
      WHERE o.id = organization_inventory.organization_id
        AND o.verification_status = 'verified'
        AND m.user_id = auth.uid()
        AND m.membership_status = 'active'
    )
  );

-- Direct table writes are disabled; all inventory writes must go through authorized RPCs
DROP POLICY IF EXISTS "Active verified org members can insert inventory"
  ON public.organization_inventory;
DROP POLICY IF EXISTS "Active verified org members can update inventory"
  ON public.organization_inventory;

-- Secure RPC: fetch available, unexpired inventory joined with verified organization details
-- Intentionally omits internal batch_reference from the public listing response.
DROP FUNCTION IF EXISTS public.get_verified_public_inventory();

CREATE OR REPLACE FUNCTION public.get_verified_public_inventory()
RETURNS TABLE (
  inventory_id uuid,
  organization_id uuid,
  organization_name text,
  organization_type text,
  medicine_name text,
  strength text,
  dosage_form text,
  quantity integer,
  expiry_date date,
  storage_requirement text,
  prescription_required boolean,
  is_available boolean,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN QUERY
  SELECT
    i.id AS inventory_id,
    o.id AS organization_id,
    o.name AS organization_name,
    o.organization_type,
    i.medicine_name,
    i.strength,
    i.dosage_form,
    i.quantity,
    i.expiry_date,
    i.storage_requirement,
    i.prescription_required,
    i.is_available,
    i.updated_at
  FROM public.organization_inventory i
  INNER JOIN public.organizations o
    ON o.id = i.organization_id
  WHERE o.verification_status = 'verified'
    AND i.is_available = true
    AND i.quantity > 0
    AND i.expiry_date >= CURRENT_DATE
  ORDER BY i.updated_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_verified_public_inventory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_verified_public_inventory() TO anon, authenticated;

-- Secure RPC: fetch full inventory for an organization (active member of verified org only)
CREATE OR REPLACE FUNCTION public.get_organization_inventory(
  p_organization_id uuid
)
RETURNS TABLE (
  id uuid,
  organization_id uuid,
  medicine_name text,
  strength text,
  dosage_form text,
  quantity integer,
  expiry_date date,
  batch_reference text,
  storage_requirement text,
  prescription_required boolean,
  is_available boolean,
  created_at timestamptz,
  updated_at timestamptz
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
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.organizations o
    INNER JOIN public.organization_members m
      ON m.organization_id = o.id
    WHERE o.id = p_organization_id
      AND o.verification_status = 'verified'
      AND m.user_id = v_user_id
      AND m.membership_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Only active members of a verified organization can access this inventory.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    i.id,
    i.organization_id,
    i.medicine_name,
    i.strength,
    i.dosage_form,
    i.quantity,
    i.expiry_date,
    i.batch_reference,
    i.storage_requirement,
    i.prescription_required,
    i.is_available,
    i.created_at,
    i.updated_at
  FROM public.organization_inventory i
  WHERE i.organization_id = p_organization_id
  ORDER BY i.is_available DESC, i.updated_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_organization_inventory(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_organization_inventory(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_organization_inventory(uuid) TO authenticated;

-- Secure RPC: add organization inventory item
CREATE OR REPLACE FUNCTION public.add_organization_inventory(
  p_organization_id uuid,
  p_medicine_name text,
  p_strength text,
  p_dosage_form text,
  p_quantity integer,
  p_expiry_date date,
  p_batch_reference text DEFAULT NULL,
  p_storage_requirement text DEFAULT NULL,
  p_prescription_required boolean DEFAULT true
)
RETURNS public.organization_inventory
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_name text;
  v_strength text;
  v_dosage text;
  v_batch text;
  v_storage text;
  v_row public.organization_inventory%ROWTYPE;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.organizations o
    INNER JOIN public.organization_members m
      ON m.organization_id = o.id
    WHERE o.id = p_organization_id
      AND o.verification_status = 'verified'
      AND m.user_id = v_user_id
      AND m.membership_status = 'active'
      AND m.member_role IN ('owner', 'coordinator', 'reviewer')
  ) THEN
    RAISE EXCEPTION 'Active membership in a verified organization is required to add inventory.'
      USING ERRCODE = '42501';
  END IF;

  v_name := pg_catalog.btrim(coalesce(p_medicine_name, ''));
  v_strength := pg_catalog.btrim(coalesce(p_strength, ''));
  v_dosage := pg_catalog.btrim(coalesce(p_dosage_form, 'Tablets'));
  v_batch := NULLIF(pg_catalog.btrim(coalesce(p_batch_reference, '')), '');
  v_storage := NULLIF(pg_catalog.btrim(coalesce(p_storage_requirement, '')), '');

  IF pg_catalog.char_length(v_name) < 2 OR pg_catalog.char_length(v_strength) < 1 THEN
    RAISE EXCEPTION 'Medicine name and strength are required.'
      USING ERRCODE = '22023';
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero.'
      USING ERRCODE = '22023';
  END IF;

  IF p_expiry_date IS NULL OR p_expiry_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Expiry date must be today or in the future.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.organization_inventory (
    organization_id,
    medicine_name,
    strength,
    dosage_form,
    quantity,
    expiry_date,
    batch_reference,
    storage_requirement,
    prescription_required,
    is_available,
    created_by,
    updated_by
  )
  VALUES (
    p_organization_id,
    v_name,
    v_strength,
    CASE WHEN v_dosage = '' THEN 'Tablets' ELSE v_dosage END,
    p_quantity,
    p_expiry_date,
    v_batch,
    v_storage,
    coalesce(p_prescription_required, true),
    true,
    v_user_id,
    v_user_id
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.add_organization_inventory(uuid, text, text, text, integer, date, text, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.add_organization_inventory(uuid, text, text, text, integer, date, text, text, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION public.add_organization_inventory(uuid, text, text, text, integer, date, text, text, boolean) TO authenticated;

-- Secure RPC: update quantity/expiry/batch/availability for an inventory item
CREATE OR REPLACE FUNCTION public.update_organization_inventory(
  p_inventory_id uuid,
  p_quantity integer,
  p_expiry_date date,
  p_batch_reference text DEFAULT NULL,
  p_is_available boolean DEFAULT true
)
RETURNS public.organization_inventory
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_existing public.organization_inventory%ROWTYPE;
  v_updated public.organization_inventory%ROWTYPE;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_existing
  FROM public.organization_inventory
  WHERE id = p_inventory_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.organizations o
    INNER JOIN public.organization_members m
      ON m.organization_id = o.id
    WHERE o.id = v_existing.organization_id
      AND o.verification_status = 'verified'
      AND m.user_id = v_user_id
      AND m.membership_status = 'active'
      AND m.member_role IN ('owner', 'coordinator', 'reviewer')
  ) THEN
    RAISE EXCEPTION 'Active membership in the owning verified organization is required.'
      USING ERRCODE = '42501';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 0 THEN
    RAISE EXCEPTION 'Quantity cannot be negative.'
      USING ERRCODE = '22023';
  END IF;

  IF p_expiry_date IS NULL THEN
    RAISE EXCEPTION 'Expiry date is required.'
      USING ERRCODE = '22023';
  END IF;

  IF coalesce(p_is_available, true) = true AND (p_quantity = 0 OR p_expiry_date < CURRENT_DATE) THEN
    RAISE EXCEPTION 'Available inventory must have quantity > 0 and a non-expired date.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.organization_inventory
  SET
    quantity = p_quantity,
    expiry_date = p_expiry_date,
    batch_reference = NULLIF(pg_catalog.btrim(coalesce(p_batch_reference, '')), ''),
    is_available = coalesce(p_is_available, true),
    updated_by = v_user_id,
    updated_at = now()
  WHERE id = p_inventory_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.update_organization_inventory(uuid, integer, date, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_organization_inventory(uuid, integer, date, text, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION public.update_organization_inventory(uuid, integer, date, text, boolean) TO authenticated;
