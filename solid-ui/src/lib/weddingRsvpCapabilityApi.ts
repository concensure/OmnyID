// @locs-version: 1.0
import { apiFetch, apiUrlForPath } from "@/lib/api";

export type WeddingRsvpCapabilityQuestion = {
  id: string;
  label: string;
  required: boolean;
  sensitive: boolean;
  prompt?: string | null;
  options: string[];
};

export type WeddingRsvpCapabilityInvitation = {
  invitation_id: string;
  person_id: string;
  event_id: string;
  display_name: string;
  invitation_status: string;
  response_revision: number;
  plus_one_allowed: boolean;
  children_invited: boolean;
  age_band: string;
  guest_role: "primary" | "plus_one" | "child";
  companion_to_person_id?: string | null;
  name_pending: boolean;
  seat_requirement: "standard" | "high_chair" | "booster" | "none" | "unknown";
  meal_requirement: "adult" | "child" | "none" | "unknown";
  seat_assignment?: {
    table_label: string;
    seat_label?: string | null;
    seating_revision: number;
  } | null;
};

export type WeddingRsvpCapabilityLatestResponse = {
  invitation_id: string;
  person_id: string;
  event_id: string;
  attendance: "pending" | "attending" | "not_attending";
  answers: Record<string, string>;
  private_answer_question_ids: string[];
  has_private_answers: boolean;
  revision: number;
  submitted_at: string;
  complete: boolean;
  locked_at?: string | null;
};

export type WeddingRsvpCapabilityScope = {
  capability_id: string;
  household_id: string;
  host_label: string;
  event_id: string;
  event_label: string;
  response_deadline: string;
  event_date?: string | null;
  event_local_time?: string | null;
  event_time_zone?: string | null;
  venue_name?: string | null;
  venue_address?: string | null;
  encryption_key_id: string;
  encryption_public_key_hex: string;
  questions: WeddingRsvpCapabilityQuestion[];
  expires_at: string;
  request_contact_details: boolean;
  loom_video_url?: string | null;
  invitations: WeddingRsvpCapabilityInvitation[];
  latest_responses?: WeddingRsvpCapabilityLatestResponse[];
};

export type WeddingRsvpCapabilityGrant = {
  grant_id: string;
  wedding_plan_id: string;
  response_workspace_id: string;
  household_id: string;
  invitation_ids: string[];
  expires_at: string;
  revoked_at?: string | null;
  replaced_by_grant_id?: string | null;
  open_count: number;
  last_opened_at?: string | null;
  created_at: string;
  request_contact_details: boolean;
  loom_video_url?: string | null;
};

function scopeQuery(weddingPlanId: string, responseWorkspaceId: string): string {
  return new URLSearchParams({
    wedding_plan_id: weddingPlanId,
    response_workspace_id: responseWorkspaceId,
  }).toString();
}

export function loadWeddingRsvpCapabilityStatus(weddingPlanId: string, responseWorkspaceId: string) {
  return apiFetch<{ enabled: boolean; max_expiry_days: number; token_in_fragment: boolean }>(`/wedding/rsvp/capabilities/status?${scopeQuery(weddingPlanId, responseWorkspaceId)}`);
}

export function listWeddingRsvpCapabilities(weddingPlanId: string, responseWorkspaceId: string) {
  return apiFetch<WeddingRsvpCapabilityGrant[]>(`/wedding/rsvp/capabilities?${scopeQuery(weddingPlanId, responseWorkspaceId)}`);
}

export function createWeddingRsvpCapability(input: {
  weddingPlanId: string;
  responseWorkspaceId: string;
  householdId: string;
  invitationIds: string[];
  expiresAt: string;
  requestContactDetails?: boolean;
  loomVideoUrl?: string | null;
  recipientEmail?: string;
}) {
  return apiFetch<{ grant: WeddingRsvpCapabilityGrant; token: string }>("/wedding/rsvp/capabilities", {
    method: "POST",
    bodyJson: {
      wedding_plan_id: input.weddingPlanId,
      response_workspace_id: input.responseWorkspaceId,
      household_id: input.householdId,
      invitation_ids: input.invitationIds,
      expires_at: input.expiresAt,
      recipient_email: input.recipientEmail?.trim() || null,
      request_contact_details: input.requestContactDetails === true,
      loom_video_url: input.loomVideoUrl?.trim() || null,
    },
  });
}

export function revokeWeddingRsvpCapability(input: { grantId: string; weddingPlanId: string; responseWorkspaceId: string }) {
  return apiFetch<WeddingRsvpCapabilityGrant>(`/wedding/rsvp/capabilities/${encodeURIComponent(input.grantId)}/revoke`, {
    method: "POST",
    bodyJson: {
      wedding_plan_id: input.weddingPlanId,
      response_workspace_id: input.responseWorkspaceId,
    },
  });
}

async function publicRsvpFetch<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(apiUrlForPath(path), {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await response.text() || "This RSVP invitation is not available.");
  return response.json() as Promise<T>;
}

export function openWeddingRsvpCapability(token: string) {
  return publicRsvpFetch<WeddingRsvpCapabilityScope>("/wedding/rsvp/capabilities/open", { token });
}

export function weddingRsvpProtectedLink(token: string, origin = window.location.origin): string {
  return `${origin}/workspace/rsvp.html#${token}`;
}

export function weddingRsvpInvitationProtectedLink(
  publicId: string,
  token: string,
  guestSelector?: string | null,
  origin = window.location.origin,
): string {
  const id = publicId.trim();
  if (!/^[a-z0-9_-]{24,128}$/i.test(id)) return weddingRsvpProtectedLink(token, origin);
  const selector = guestSelector?.trim();
  const query = selector && /^[a-z0-9:_-]{1,120}$/i.test(selector) ? `?g=${encodeURIComponent(selector)}` : "";
  return `${origin}/wedding/invite/${encodeURIComponent(id)}${query}#${token}`;
}

export function submitWeddingRsvpCapabilityResponse(input: {
  token: string;
  invitationId: string;
  personId: string;
  eventId: string;
  attendance: "pending" | "attending" | "not_attending";
  expectedRevision: number;
  idempotencyKey: string;
  answers: Record<string, string>;
  privateAnswerQuestionIds: string[];
  privateAnswersCiphertext?: string | null;
  encryptedResponseEnvelope?: string | null;
  envelopeContractVersion?: number | null;
  complete?: boolean;
  hasPrivateAnswers?: boolean;
  contactDetails?: {
    displayName: string;
    email: string;
    phone: string;
    relationshipToCouple: string;
  } | null;
}) {
  return publicRsvpFetch<{ replayed: boolean; explanation: string; response: Record<string, unknown>; impact_receipt: Record<string, unknown> }>("/wedding/rsvp/capabilities/respond", {
    token: input.token,
    invitation_id: input.invitationId,
    person_id: input.personId,
    event_id: input.eventId,
    attendance: input.attendance,
    expected_revision: input.expectedRevision,
    idempotency_key: input.idempotencyKey,
    answers: input.answers,
    private_answer_question_ids: input.privateAnswerQuestionIds,
    private_answers_ciphertext: input.privateAnswersCiphertext ?? null,
    encrypted_response_envelope: input.encryptedResponseEnvelope ?? null,
    envelope_contract_version: input.envelopeContractVersion ?? null,
    complete: input.complete === true,
    has_private_answers: input.hasPrivateAnswers === true,
    contact_details: input.contactDetails ? {
      display_name: input.contactDetails.displayName,
      email: input.contactDetails.email,
      phone: input.contactDetails.phone,
      relationship_to_couple: input.contactDetails.relationshipToCouple,
    } : null,
  });
}
