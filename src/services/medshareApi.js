import { supabase } from '../lib/supabaseClient';

export function formatSupabaseAuthError(error) {
  const message = error?.message || 'Authentication request failed. Please try again.';
  if (/email not confirmed/i.test(message)) {
    return 'Please verify your email address before signing in. Check your inbox (and spam folder) for the confirmation link.';
  }
  if (/invalid login credentials/i.test(message)) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  return message;
}

export function isMissingMigrationObjectError(error) {
  const message = error?.message || '';
  return (
    error?.code === 'PGRST202' ||
    error?.code === '42883' ||
    error?.code === '42P01' ||
    /could not find the function/i.test(message) ||
    /relation .* does not exist/i.test(message)
  );
}

export function formatSupabaseRpcError(error, fallbackMessage, migrationHint = '') {
  if (isMissingMigrationObjectError(error)) {
    return migrationHint
      ? `${fallbackMessage} (${migrationHint})`
      : `${fallbackMessage} Ensure the latest SQL migrations are applied in Supabase.`;
  }
  return error?.message || fallbackMessage;
}

export async function fetchUserProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
}

export async function updateUserProfileDisplayName(userId, displayName) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: displayName })
    .eq('id', userId)
    .select('id, display_name')
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
}

export async function fetchUserDonations(userId) {
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .eq('submitted_by', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function insertUserDonation(payload) {
  const { data, error } = await supabase
    .from('donations')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function fetchUserAssistanceRequests(userId) {
  const { data, error } = await supabase
    .from('assistance_requests')
    .select('*')
    .eq('requested_by', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function insertUserAssistanceRequest(payload) {
  const { data, error } = await supabase
    .from('assistance_requests')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function fetchMyRequestHistory() {
  const { data, error } = await supabase.rpc('get_my_assistance_request_history');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchMyOrganizations() {
  const { data, error } = await supabase.rpc('get_my_organizations');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function registerOrganizationRpc({ name, organizationType }) {
  const { data, error } = await supabase.rpc('register_organization', {
    p_name: name,
    p_organization_type: organizationType,
  });
  if (error) throw error;
  return data;
}

export async function checkIsPlatformAdmin() {
  const { data, error } = await supabase.rpc('is_platform_admin');
  if (error) throw error;
  return Boolean(data);
}

export async function fetchAdminOrganizations(status = null) {
  const { data, error } = await supabase.rpc('admin_list_organizations', {
    p_status: status || null,
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminReviewOrganizationRpc({ organizationId, decision }) {
  const { data, error } = await supabase.rpc('admin_review_organization', {
    p_organization_id: organizationId,
    p_decision: decision,
  });
  if (error) throw error;
  return data;
}

export async function adminUpdateMembershipRpc({ organizationId, userId, membershipStatus }) {
  const { data, error } = await supabase.rpc('admin_update_membership_status', {
    p_organization_id: organizationId,
    p_user_id: userId,
    p_membership_status: membershipStatus,
  });
  if (error) throw error;
  return data;
}

export async function fetchVerifiedPublicInventory() {
  const { data, error } = await supabase.rpc('get_verified_public_inventory');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchOrgInventory(organizationId) {
  const { data, error } = await supabase.rpc('get_organization_inventory', {
    p_organization_id: organizationId,
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function addOrgInventoryRpc(params) {
  const { data, error } = await supabase.rpc('add_organization_inventory', {
    p_organization_id: params.organizationId,
    p_medicine_name: params.medicineName,
    p_strength: params.strength,
    p_dosage_form: params.dosageForm,
    p_quantity: params.quantity,
    p_expiry_date: params.expiryDate,
    p_batch_reference: params.batchReference || null,
    p_storage_requirement: params.storageRequirement || null,
    p_prescription_required: Boolean(params.prescriptionRequired),
  });
  if (error) throw error;
  return data;
}

export async function updateOrgInventoryRpc(params) {
  const { data, error } = await supabase.rpc('update_organization_inventory', {
    p_inventory_id: params.inventoryId,
    p_quantity: params.quantity,
    p_expiry_date: params.expiryDate,
    p_batch_reference: params.batchReference || null,
    p_is_available: Boolean(params.isAvailable),
  });
  if (error) throw error;
  return data;
}

export async function fetchOrgMatchedRequests(organizationId) {
  const { data, error } = await supabase.rpc('get_org_matched_assistance_requests', {
    p_organization_id: organizationId,
  });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function reviewAssistanceRequestRpc({
  requestId,
  organizationId,
  decision,
  inventoryId = null,
  notes = null,
}) {
  const { data, error } = await supabase.rpc('review_assistance_request', {
    p_request_id: requestId,
    p_organization_id: organizationId,
    p_decision: decision,
    p_inventory_id: inventoryId || null,
    p_notes: notes || null,
  });
  if (error) throw error;
  return data;
}
