import { API_BASE, apiFetch, sessionBearerToken } from "@/lib/api";

export type PhotoWallMedia = { url: string; mime_type: string };
export type PhotoWallVariant = {
  object_ref: string;
  charged_bytes: number;
  width: number;
  height: number;
  format: string;
  quality: "preview" | "zoom";
};
export type PhotoWallPhoto = {
  photo_id: string;
  chapter_id: string;
  position: number;
  caption: string;
  alt_text: string;
  active_variant: PhotoWallVariant;
};
export type PhotoWallProjection = {
  scope?: {wedding_plan_id: string; response_workspace_id: string};
  wall_id: string;
  title: string;
  revision: number;
  cover_photo_id: string | null;
  chapters: Array<{ chapter_id: string; title: string; position: number }>;
  photos: PhotoWallPhoto[];
};
export type PhotoWallResponse = {
  wall: PhotoWallProjection | null;
  media: Record<string, PhotoWallMedia>;
  wall_allowance_bytes: number;
  zoom_available: boolean;
  conversion_available: boolean;
  link_import_available: boolean;
  sharing_available: boolean;
  link_sharing_available?: boolean;
  link_sharing_enabled?: boolean;
  storage_disclosure: string;
};

type WallScope = { weddingPlanId: string; responseWorkspaceId: string };

function scopeQuery(scope: WallScope): string {
  return `wedding_plan_id=${encodeURIComponent(scope.weddingPlanId)}&response_workspace_id=${encodeURIComponent(scope.responseWorkspaceId)}`;
}

export function getPhotoWall(scope: WallScope): Promise<PhotoWallResponse> {
  return apiFetch<PhotoWallResponse>(`/wedding/photo-wall?${scopeQuery(scope)}`, {cache: "no-store"});
}

export async function getAccountStorageRemaining(): Promise<number | null> {
  const status = await apiFetch<{ storage_remaining_bytes?: unknown }>("/billing/status");
  return typeof status.storage_remaining_bytes === "number" ? Math.max(0, status.storage_remaining_bytes) : null;
}

export function appendPhotoWallEvent(scope: WallScope, input: {
  expectedRevision: number;
  idempotencyKey: string;
  kind: Record<string, unknown>;
}): Promise<PhotoWallResponse> {
  return apiFetch<PhotoWallResponse>("/wedding/photo-wall", {
    method: "POST",
    bodyJson: {
      wedding_plan_id: scope.weddingPlanId,
      response_workspace_id: scope.responseWorkspaceId,
      expected_revision: input.expectedRevision,
      idempotency_key: input.idempotencyKey,
      kind: input.kind,
    },
  });
}

export type PhotoWallRenditionQuality = "preview" | "zoom";

export async function uploadPhotoWallRendition(file: File, quality: PhotoWallRenditionQuality, scope?: WallScope): Promise<{
  attachmentId: string;
  sizeBytes: number;
  accountRemainingBytes: number | null;
}> {
  const form = new FormData();
  if (scope) { form.append("wedding_plan_id", scope.weddingPlanId); form.append("response_workspace_id", scope.responseWorkspaceId); }
  form.append("purpose", `wedding_photo_wall_${quality}`);
  form.append("file", file, file.name);
  const headers = new Headers();
  const token = sessionBearerToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}/api/files/upload`, {
    method: "POST",
    credentials: "include",
    headers,
    body: form,
  });
  const text = await response.text();
  let value: Record<string, unknown> | null = null;
  try { value = text ? JSON.parse(text) as Record<string, unknown> : null; } catch { value = null; }
  if (!response.ok || !value || typeof value.attachment_id !== "string" || typeof value.size_bytes !== "number") {
    throw new Error((typeof value?.error === "string" && value.error) || text || "Photo Wall upload could not be completed.");
  }
  return {
    attachmentId: value.attachment_id,
    sizeBytes: value.size_bytes,
    accountRemainingBytes: typeof value.storage_quota_bytes === "number" && typeof value.storage_used_bytes === "number"
      ? Math.max(0, value.storage_quota_bytes - value.storage_used_bytes)
      : null,
  };
}

export function uploadPhotoWallPreview(file: File, scope?: WallScope) {
  return uploadPhotoWallRendition(file, "preview", scope);
}
