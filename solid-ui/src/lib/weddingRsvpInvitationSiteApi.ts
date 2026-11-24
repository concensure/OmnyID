import { apiFetch, apiUrlForPath } from "@/lib/api";
import type { WeddingRsvpInvitationSiteState } from "@/lib/weddingRsvpInvitationSiteState";

export type WeddingRsvpInvitationSiteReply = {
  site: WeddingRsvpInvitationSiteState;
  public_id: string;
  draft_revision: number;
  publication_status: "draft" | "published" | "unpublished";
  published_revision?: number | null;
  publication_receipt_id?: string | null;
  published_at?: string | null;
};

function scope(weddingPlanId: string, responseWorkspaceId: string): string {
  return new URLSearchParams({ wedding_plan_id: weddingPlanId, response_workspace_id: responseWorkspaceId }).toString();
}
export function weddingRsvpInvitationSiteStatus(weddingPlanId: string, responseWorkspaceId: string) {
  return apiFetch<{ enabled: boolean; max_blocks: number; max_site_bytes: number; public_ids_are_opaque: boolean }>(`/wedding/rsvp/sites/status?${scope(weddingPlanId, responseWorkspaceId)}`);
}
export function loadWeddingRsvpInvitationSite(weddingPlanId: string, responseWorkspaceId: string) {
  return apiFetch<WeddingRsvpInvitationSiteReply | null>(`/wedding/rsvp/sites?${scope(weddingPlanId, responseWorkspaceId)}`);
}
export function loadWeddingRsvpKeyRecovery(weddingPlanId: string, responseWorkspaceId: string) {
  return apiFetch<Record<string, unknown> | null>(`/wedding/rsvp/sites/key-recovery?${scope(weddingPlanId, responseWorkspaceId)}`);
}
export function saveWeddingRsvpInvitationSite(input: { weddingPlanId: string; responseWorkspaceId: string; expectedRevision: number; site: WeddingRsvpInvitationSiteState; idempotencyKey: string }) {
  return apiFetch<WeddingRsvpInvitationSiteReply>("/wedding/rsvp/sites", { method: "POST", bodyJson: {
    wedding_plan_id: input.weddingPlanId, response_workspace_id: input.responseWorkspaceId,
    expected_revision: input.expectedRevision, idempotency_key: input.idempotencyKey, site: input.site,
  } });
}
export function publishWeddingRsvpInvitationSite(input: { weddingPlanId: string; responseWorkspaceId: string; expectedRevision: number; encryptionKeyId: string; idempotencyKey: string }) {
  return apiFetch<WeddingRsvpInvitationSiteReply>("/wedding/rsvp/sites/publish", { method: "POST", bodyJson: {
    wedding_plan_id: input.weddingPlanId, response_workspace_id: input.responseWorkspaceId,
    expected_revision: input.expectedRevision, encryption_key_id: input.encryptionKeyId, idempotency_key: input.idempotencyKey,
  } });
}
export function unpublishWeddingRsvpInvitationSite(input: { weddingPlanId: string; responseWorkspaceId: string; expectedRevision: number; idempotencyKey: string }) {
  return apiFetch<WeddingRsvpInvitationSiteReply>("/wedding/rsvp/sites/unpublish", { method: "POST", bodyJson: {
    wedding_plan_id: input.weddingPlanId, response_workspace_id: input.responseWorkspaceId,
    expected_revision: input.expectedRevision, idempotency_key: input.idempotencyKey,
  } });
}
export function weddingRsvpInvitationSiteUrl(publicId: string, origin = window.location.origin): string {
  return `${origin}/wedding/invite/${encodeURIComponent(publicId)}`;
}
export async function uploadWeddingRsvpInvitationSiteAsset(input: { weddingPlanId: string; responseWorkspaceId: string; file: File; altText: string }) {
  const body = new FormData();
  body.set("wedding_plan_id", input.weddingPlanId); body.set("response_workspace_id", input.responseWorkspaceId);
  body.set("alt_text", input.altText.trim()); body.set("file", input.file);
  const response = await fetch(apiUrlForPath("/wedding/rsvp/sites/assets"), { method: "POST", credentials: "include", body });
  if (!response.ok) throw new Error(await response.text() || "The invitation photo could not be uploaded.");
  return response.json() as Promise<{ asset_ref: string; asset_url: string; alt_text?: string | null; metadata_removed: boolean }>;
}
