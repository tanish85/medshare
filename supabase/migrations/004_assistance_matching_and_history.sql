-- Migration 004: Assistance Request Matching, Explicit Human Review & Status History
-- Run manually in the Supabase SQL Editor AFTER 003_organization_inventory.sql.
-- Protects requester privacy (never returns requester emails or full profiles to organizations).

CREATE TABLE IF NOT EXISTS public.assistance_request_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.assistance_requests(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  inventory_id uuid REFERENCES public.organization_inventory(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('under_review', 'accepted', 'rejected', 'fulfilled')),
  notes text,
  acted_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assist_history_req_id
  ON public.assistance_request_history (request_id, created_at DESC);

ALTER TABLE public.assistance_request_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.assistance_request_history FROM PUBLIC;
REVOKE ALL ON TABLE public.assistance_request_history FROM anon;
GRANT SELECT ON TABLE public.assistance_request_history TO authenticated;

-- Requesters can view status history for their own requests
CREATE POLICY "Requesters can view history for own requests"
  ON public.assistance_request_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.assistance_requests r
      WHERE r.id = assistance_request_history.request_id
        AND r.requested_by = auth.uid()
    )
  );

-- Active members of the reviewing verified organization can view history entries they participated in
CREATE POLICY "Active verified org members can view org request history"
  ON public.assistance_request_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.organizations o
      INNER JOIN public.organization_members m
        ON m.organization_id = o.id
      WHERE o.id = assistance_request_history.organization_id
        AND o.verification_status = 'verified'
        AND m.user_id = auth.uid()
        AND m.membership_status = 'active'
    )
  );

-- Secure RPC: match assistance requests against a verified organization's available inventory
-- Matches by normalized medicine_name (and strength when present on request).
-- Excludes all requester personal identifiers (no user_id, email, or profile fields returned).
CREATE OR REPLACE FUNCTION public.get_org_matched_assistance_requests(
  p_organization_id uuid
)
RETURNS TABLE (
  request_id uuid,
  medicine_name text,
  strength text,
  quantity integer,
  request_status text,
  assigned_organization_id uuid,
  created_at timestamptz,
  matched_inventory_id uuid,
  available_quantity integer,
  inventory_expiry_date date,
  inventory_batch_reference text,
  history jsonb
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
    RAISE EXCEPTION 'Active membership in a verified organization is required.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    r.id AS request_id,
    r.medicine_name,
    r.strength,
    r.quantity,
    r.status AS request_status,
    r.assigned_organization_id,
    r.created_at,
    inv.id AS matched_inventory_id,
    inv.quantity AS available_quantity,
    inv.expiry_date AS inventory_expiry_date,
    inv.batch_reference AS inventory_batch_reference,
    coalesce(
      (
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id', h.id,
            'action', h.action,
            'notes', h.notes,
            'created_at', h.created_at
          )
          ORDER BY h.created_at DESC
        )
        FROM public.assistance_request_history h
        WHERE h.request_id = r.id
          AND h.organization_id = p_organization_id
      ),
      '[]'::jsonb
    ) AS history
  FROM public.assistance_requests r
  INNER JOIN LATERAL (
    SELECT i.id, i.quantity, i.expiry_date, i.batch_reference
    FROM public.organization_inventory i
    WHERE i.organization_id = p_organization_id
      AND i.is_available = true
      AND i.quantity >= r.quantity
      AND i.expiry_date >= CURRENT_DATE
      AND pg_catalog.lower(pg_catalog.btrim(i.medicine_name)) = pg_catalog.lower(pg_catalog.btrim(r.medicine_name))
      AND (
        NULLIF(pg_catalog.btrim(coalesce(r.strength, '')), '') IS NULL
        OR pg_catalog.lower(pg_catalog.btrim(i.strength)) = pg_catalog.lower(pg_catalog.btrim(r.strength))
      )
    ORDER BY i.expiry_date ASC, i.quantity DESC
    LIMIT 1
  ) inv ON true
  WHERE r.status IN ('submitted', 'under_review')
    AND (
      r.assigned_organization_id IS NULL
      OR r.assigned_organization_id = p_organization_id
    )
  ORDER BY r.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_org_matched_assistance_requests(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_org_matched_assistance_requests(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_org_matched_assistance_requests(uuid) TO authenticated;

-- Secure RPC: explicit human review action on a matched assistance request
-- Never auto-dispenses or auto-approves; records audit history in assistance_request_history.
CREATE OR REPLACE FUNCTION public.review_assistance_request(
  p_request_id uuid,
  p_organization_id uuid,
  p_decision text,
  p_inventory_id uuid DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_decision text;
  v_req public.assistance_requests%ROWTYPE;
  v_inv public.organization_inventory%ROWTYPE;
  v_notes text;
  v_target_status text;
  v_resolved_inventory_id uuid;
  v_updated_req public.assistance_requests%ROWTYPE;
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
    RAISE EXCEPTION 'Active authorized membership in a verified organization is required.'
      USING ERRCODE = '42501';
  END IF;

  v_decision := pg_catalog.lower(pg_catalog.btrim(coalesce(p_decision, '')));
  IF v_decision NOT IN ('under_review', 'accepted', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be under_review, accepted, or rejected.'
      USING ERRCODE = '22023';
  END IF;

  -- Lock the assistance request row to prevent concurrent claims by multiple organizations
  SELECT * INTO v_req
  FROM public.assistance_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assistance request not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_req.status NOT IN ('submitted', 'under_review') THEN
    RAISE EXCEPTION 'Only open requests (submitted or under_review) can be reviewed.'
      USING ERRCODE = '22023';
  END IF;

  IF v_req.assigned_organization_id IS NOT NULL
     AND v_req.assigned_organization_id <> p_organization_id THEN
    RAISE EXCEPTION 'This request is already assigned to another organization.'
      USING ERRCODE = '42501';
  END IF;

  IF p_inventory_id IS NOT NULL THEN
    SELECT * INTO v_inv
    FROM public.organization_inventory i
    WHERE i.id = p_inventory_id
      AND i.organization_id = p_organization_id
      AND i.is_available = true
      AND i.expiry_date >= CURRENT_DATE
      AND i.quantity >= v_req.quantity
      AND pg_catalog.lower(pg_catalog.btrim(i.medicine_name)) = pg_catalog.lower(pg_catalog.btrim(v_req.medicine_name))
      AND (
        NULLIF(pg_catalog.btrim(coalesce(v_req.strength, '')), '') IS NULL
        OR pg_catalog.lower(pg_catalog.btrim(i.strength)) = pg_catalog.lower(pg_catalog.btrim(v_req.strength))
      )
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected inventory item does not belong to this organization or does not match the requested medicine, strength, availability, expiry, and quantity.'
        USING ERRCODE = '22023';
    END IF;

    v_resolved_inventory_id := v_inv.id;
  ELSE
    SELECT * INTO v_inv
    FROM public.organization_inventory i
    WHERE i.organization_id = p_organization_id
      AND i.is_available = true
      AND i.expiry_date >= CURRENT_DATE
      AND i.quantity >= v_req.quantity
      AND pg_catalog.lower(pg_catalog.btrim(i.medicine_name)) = pg_catalog.lower(pg_catalog.btrim(v_req.medicine_name))
      AND (
        NULLIF(pg_catalog.btrim(coalesce(v_req.strength, '')), '') IS NULL
        OR pg_catalog.lower(pg_catalog.btrim(i.strength)) = pg_catalog.lower(pg_catalog.btrim(v_req.strength))
      )
    ORDER BY i.expiry_date ASC, i.quantity DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Organization has no eligible matching inventory for this assistance request.'
        USING ERRCODE = '22023';
    END IF;

    v_resolved_inventory_id := v_inv.id;
  END IF;

  v_notes := NULLIF(pg_catalog.btrim(coalesce(p_notes, '')), '');

  v_target_status := CASE
    WHEN v_decision IN ('under_review', 'accepted') THEN 'under_review'
    ELSE 'declined'
  END;

  -- Atomic update of assignment and status; any constraint violation rolls back the entire RPC
  UPDATE public.assistance_requests
  SET
    assigned_organization_id = CASE
      WHEN v_decision = 'rejected' THEN
        CASE
          WHEN assigned_organization_id = p_organization_id THEN NULL
          ELSE assigned_organization_id
        END
      ELSE p_organization_id
    END,
    status = v_target_status
  WHERE id = p_request_id
  RETURNING * INTO v_updated_req;

  INSERT INTO public.assistance_request_history (
    request_id,
    organization_id,
    inventory_id,
    action,
    notes,
    acted_by
  )
  VALUES (
    p_request_id,
    p_organization_id,
    v_resolved_inventory_id,
    v_decision,
    v_notes,
    v_user_id
  );

  RETURN pg_catalog.jsonb_build_object(
    'request_id', v_updated_req.id,
    'assigned_organization_id', v_updated_req.assigned_organization_id,
    'request_status', v_updated_req.status,
    'action', v_decision
  );
END;
$$;

REVOKE ALL ON FUNCTION public.review_assistance_request(uuid, uuid, text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_assistance_request(uuid, uuid, text, uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.review_assistance_request(uuid, uuid, text, uuid, text) TO authenticated;

-- Secure RPC: requester views status history for their own assistance requests
CREATE OR REPLACE FUNCTION public.get_my_assistance_request_history()
RETURNS TABLE (
  history_id uuid,
  request_id uuid,
  organization_name text,
  action text,
  notes text,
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
    RAISE EXCEPTION 'Authentication required.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    h.id AS history_id,
    h.request_id,
    o.name AS organization_name,
    h.action,
    h.notes,
    h.created_at
  FROM public.assistance_request_history h
  INNER JOIN public.assistance_requests r
    ON r.id = h.request_id
  INNER JOIN public.organizations o
    ON o.id = h.organization_id
  WHERE r.requested_by = v_user_id
  ORDER BY h.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_assistance_request_history() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_assistance_request_history() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_assistance_request_history() TO authenticated;
