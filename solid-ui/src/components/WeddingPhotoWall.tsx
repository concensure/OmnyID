import { createEffect, createSignal, For, onCleanup, onMount, Show, untrack } from "solid-js";

import {
  appendPhotoWallEvent,
  getPhotoWall,
  uploadPhotoWallRendition,
  uploadPhotoWallPreview,
  type PhotoWallProjection,
  type PhotoWallResponse,
} from "@/lib/photoWallApi";
import { createBillingCheckoutSession, getBillingStatus, apiFetch } from "@/lib/api";
import { PHOTO_WALL_DIRECT_IMAGE_ACCEPT, PHOTO_WALL_SOURCE_IMAGE_ACCEPT, PHOTO_WALL_SOURCE_SUPPORT_TEXT, photoWallSourceCapability } from "@/lib/photoWallFormatCapabilities";
import { downloadPhotoWallDirectLink } from "@/lib/photoWallDirectLink";
import { photoWallSourcePreflightError } from "@/lib/photoWallSourceIntegrity";
import { PhotoWallRiverCanvas } from "@/components/PhotoWallRiverCanvas";

const PREVIEW_BYTES = 1_000_000;
const MAX_ZOOM_BYTES = 10_000_000;
const MAX_PHOTOS = 100;

type ImportStatus = "preparing" | "ready" | "uploading" | "saving" | "saved" | "failed";
type ImportJob = {
  id: string;
  originalName: string;
  preview: File;
  width: number;
  height: number;
  attachmentId?: string;
  status: ImportStatus;
  error?: string;
};
type WorkerResult = { blob?: Blob; width?: number; height?: number; error?: string };
type PendingImport = { id: string; file: File };

function randomId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

function readableBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return bytes < 1_000 ? `${bytes} B` : `${(bytes / 1_000).toFixed(bytes < 10_000 ? 1 : 0)} kB`;
}

function displayName(fileName: string): string {
  return fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim() || "Wedding memory";
}

function workerPreview(file: File, targetBytes: number): Promise<{ preview: File; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/photoWallPreviewWorker.ts", import.meta.url), { type: "module" });
    const id = randomId("preview");
    const timeout = globalThis.setTimeout(() => {
      finish();
      reject(new Error("Photo preparation took too long. Export a smaller image and try again."));
    }, 30_000);
    const finish = () => {
      globalThis.clearTimeout(timeout);
      worker.terminate();
    };
    worker.onerror = () => {
      finish();
      reject(new Error("Photo preparation could not start in this browser."));
    };
    worker.onmessage = (event: MessageEvent<WorkerResult & { id: string }>) => {
      if (event.data.id !== id) return;
      finish();
      if (event.data.error || !event.data.blob || !event.data.width || !event.data.height) {
        reject(new Error(event.data.error || "Photo preparation failed."));
        return;
      }
      const preview = new File([event.data.blob], `${displayName(file.name)}.webp`, {
        type: event.data.blob.type || "image/webp",
      });
      resolve({ preview, width: event.data.width, height: event.data.height });
    };
    worker.postMessage({ id, file, targetBytes: Math.max(1_500, targetBytes) });
  });
}

function workerZoom(file: File, targetBytes: number): Promise<{ zoom: File; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/photoWallZoomWorker.ts", import.meta.url), { type: "module" });
    const id = randomId("zoom");
    const timeout = globalThis.setTimeout(() => {
      finish();
      reject(new Error("Zoom preparation took too long. Export a smaller image and try again."));
    }, 30_000);
    const finish = () => {
      globalThis.clearTimeout(timeout);
      worker.terminate();
    };
    worker.onerror = () => {
      finish();
      reject(new Error("Zoom preparation could not start in this browser."));
    };
    worker.onmessage = (event: MessageEvent<WorkerResult & { id: string }>) => {
      if (event.data.id !== id) return;
      finish();
      if (event.data.error || !event.data.blob || !event.data.width || !event.data.height) {
        reject(new Error(event.data.error || "Zoom preparation failed."));
        return;
      }
      const zoom = new File([event.data.blob], `${displayName(file.name)}.webp`, {
        type: event.data.blob.type || "image/webp",
      });
      resolve({ zoom, width: event.data.width, height: event.data.height });
    };
    worker.postMessage({ id, file, targetBytes: Math.min(MAX_ZOOM_BYTES, Math.max(1, targetBytes)) });
  });
}

export function WeddingPhotoWall(props: { weddingPlanId: string; responseWorkspaceId: string }) {
  let input: HTMLInputElement | undefined;
  let replacementInput: HTMLInputElement | undefined;
  let zoomInput: HTMLInputElement | undefined;
  let importEpoch = 0;
  const [response, setResponseValue] = createSignal<PhotoWallResponse | null>(null);
  function setResponse(value: PhotoWallResponse | null | ((current: PhotoWallResponse | null) => PhotoWallResponse | null)) {
    return setResponseValue(current => {
      const next = typeof value === "function" ? value(current) : value;
      const receivedScope = next?.wall?.scope;
      if (receivedScope && (receivedScope.wedding_plan_id !== props.weddingPlanId || receivedScope.response_workspace_id !== props.responseWorkspaceId)) return current;
      return next;
    });
  }
  const [loading, setLoading] = createSignal(true);
  const [notice, setNotice] = createSignal<string | null>(null);
  const [preparing, setPreparing] = createSignal(false);
  const [jobs, setJobs] = createSignal<ImportJob[]>([]);
  const [pendingImports, setPendingImports] = createSignal<PendingImport[]>([]);
  const [selectedPendingImportIds, setSelectedPendingImportIds] = createSignal<Set<string>>(new Set());
  const [directImageLink, setDirectImageLink] = createSignal("");
  const [directLinkImporting, setDirectLinkImporting] = createSignal(false);
  const [accountRemainingBytes, setAccountRemainingBytes] = createSignal<number | null>(null);
  const [photoWallCheckoutAvailable, setPhotoWallCheckoutAvailable] = createSignal(false);
  const [photoWallCheckoutStarting, setPhotoWallCheckoutStarting] = createSignal(false);
  const [showSharing, setShowSharing] = createSignal(false);
  const [shareLink, setShareLink] = createSignal("");
  const [sharingBusy, setSharingBusy] = createSignal(false);
  async function changeSharing(enabled: boolean) {
    const operationScope = scope();
    setSharingBusy(true);
    try {
      const result = await apiFetch<{token?: string}>("/wedding/photo-wall/sharing", {method: "POST", bodyJson: {wedding_plan_id: operationScope.weddingPlanId, response_workspace_id: operationScope.responseWorkspaceId, enabled}});
      if (operationScope.weddingPlanId !== props.weddingPlanId || operationScope.responseWorkspaceId !== props.responseWorkspaceId) return;
      setResponse(current => current ? {...current, link_sharing_enabled: enabled} : current);
      setShareLink(result.token ? `${location.origin}${import.meta.env.BASE_URL}photo-wall-share.html#${result.token}` : "");
      setNotice(enabled ? "New private viewing link created. Older links no longer open the wall." : "Link sharing turned off. Previously downloaded copies cannot be recalled.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Sharing could not be updated."); }
    finally { setSharingBusy(false); }
  }
  const [paused, setPaused] = createSignal(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const [motionSpeed, setMotionSpeed] = createSignal(0.5);
  const [activePhotoId, setActivePhotoId] = createSignal<string | null>(null);
  const [selectedPhotoIds, setSelectedPhotoIds] = createSignal<string[]>([]);
  const [pendingRemovalIds, setPendingRemovalIds] = createSignal<string[]>([]);
  const [savingRemovals, setSavingRemovals] = createSignal(false);
  const visiblePhotos = () => (wall()?.photos ?? []).filter(photo => !pendingRemovalIds().includes(photo.photo_id));
  function stageRemoval(ids: string[]) {
    setPendingRemovalIds(current => [...new Set([...current, ...ids])]); setSelectedPhotoIds([]); setRemovalPhotoId(null);
    setNotice("Photos hidden from this edit. Undo restores them; Done permanently removes them from the wall.");
  }
  async function finishEditing() {
    const operationScope = scope();
    setSavingRemovals(true);
    try {
      for (const id of [...pendingRemovalIds()]) {
        if (operationScope.weddingPlanId !== props.weddingPlanId || operationScope.responseWorkspaceId !== props.responseWorkspaceId) return;
        const current = wall(); if (!current) break;
        setResponse(await appendPhotoWallEvent(scope(), { expectedRevision: current.revision, idempotencyKey: randomId("photo-remove"), kind: { kind: "photo_removed", photo_id: id } }));
        setPendingRemovalIds(ids => ids.filter(value => value !== id));
      }
      setEditing(false); setActivePhotoId(null); setSelectedPhotoIds([]);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Some photos could not be removed. Refresh and retry."); }
    finally { setSavingRemovals(false); }
  }
  const [editing, setEditing] = createSignal(false);
  const [newChapterTitle, setNewChapterTitle] = createSignal("");
  const [detailsPhotoId, setDetailsPhotoId] = createSignal<string | null>(null);
  const [removalPhotoId, setRemovalPhotoId] = createSignal<string | null>(null);
  const [replacementPhotoId, setReplacementPhotoId] = createSignal<string | null>(null);
  const [zoomPhotoId, setZoomPhotoId] = createSignal<string | null>(null);
  const [viewerPhotoId, setViewerPhotoId] = createSignal<string | null>(null);
  const [viewerScale, setViewerScale] = createSignal(1);
  const [viewerLoadedPhotoId, setViewerLoadedPhotoId] = createSignal<string | null>(null);
  const [draftCaption, setDraftCaption] = createSignal("");
  const [draftAltText, setDraftAltText] = createSignal("");
  const scope = () => ({ weddingPlanId: props.weddingPlanId, responseWorkspaceId: props.responseWorkspaceId });
  const wall = (): PhotoWallProjection | null => response()?.wall ?? null;
  const usedBytes = () => wall()?.photos.reduce((total, photo) => total + photo.active_variant.charged_bytes, 0) ?? 0;
  const wallAllowanceBytes = () => response()?.wall_allowance_bytes ?? PREVIEW_BYTES;
  const remainingBytes = () => Math.max(0, wallAllowanceBytes() - usedBytes());
  const remainingSlots = () => Math.max(0, MAX_PHOTOS - (wall()?.photos.length ?? 0));
  const hasPhotos = () => (wall()?.photos.length ?? 0) > 0;
  const zoomAvailable = () => response()?.zoom_available === true;
  const conversionAvailable = () => response()?.conversion_available === true;
  const linkImportAvailable = () => response()?.link_import_available === true;
  const sourceImageAccept = () => conversionAvailable() ? PHOTO_WALL_SOURCE_IMAGE_ACCEPT : PHOTO_WALL_DIRECT_IMAGE_ACCEPT;
  const wallOverAllowance = () => usedBytes() > wallAllowanceBytes();
  const hasDowngradedZoom = () => !zoomAvailable() && (wall()?.photos.some((photo) => photo.active_variant.quality === "zoom") ?? false);
  const admissiblePreviewCount = () => Math.max(0, Math.min(remainingSlots(), Math.floor(remainingBytes() / 1_500)));
  const zoomSlots = () => {
    if (!zoomAvailable() || accountRemainingBytes() === null) return null;
    return Math.max(0, Math.min(
      Math.floor(remainingBytes() / MAX_ZOOM_BYTES),
      Math.floor((accountRemainingBytes() ?? 0) / MAX_ZOOM_BYTES),
    ));
  };
  const conversionUnavailableError = (file: File): string | null => !conversionAvailable() && photoWallSourceCapability(file)?.admission === "worker_conversion"
    ? "Phone-photo and TIFF conversion is not enabled for this environment. Export a JPEG, PNG, WebP or AVIF image before adding it."
    : null;

  async function refresh() {
    const operationScope = scope();
    setLoading(true);
    try {
      const next = await getPhotoWall(operationScope);
      if (operationScope.weddingPlanId !== props.weddingPlanId || operationScope.responseWorkspaceId !== props.responseWorkspaceId) return;
      setResponse(next);
      void getBillingStatus().then((status) => {
        setAccountRemainingBytes(status.storage_remaining_bytes ?? null);
        setPhotoWallCheckoutAvailable(status.photo_wall_checkout_available === true);
      }).catch(() => {
        setAccountRemainingBytes(null);
        setPhotoWallCheckoutAvailable(false);
      });
      setNotice(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Photo Wall could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  createEffect(() => {
    const key = `${props.weddingPlanId}:${props.responseWorkspaceId}`;
    untrack(() => {
      importEpoch += 1; setResponseValue(null); setShareLink(""); setViewerPhotoId(null); setActivePhotoId(null);
      setPendingRemovalIds([]); setSelectedPhotoIds([]); setJobs([]); setPendingImports([]); setEditing(false); setNotice(null);
      void refresh();
    });
  });
  onMount(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !editing() && !jobs().some(job => ["preparing", "uploading", "saving"].includes(job.status))) {
        void getPhotoWall(scope()).then(setResponse).catch(() => {});
      }
    }, 15000);
    onCleanup(() => window.clearInterval(timer));
  });
  onCleanup(() => { importEpoch += 1; });

  createEffect(() => {
    const selectedPhotoId = viewerPhotoId();
    const photos = wall()?.photos ?? [];
    if (!selectedPhotoId || typeof Image === "undefined") return;
    const index = photos.findIndex((photo) => photo.photo_id === selectedPhotoId);
    if (index < 0) return;
    const prefetches = [photos[index - 1], photos[index + 1]]
      .filter((photo): photo is NonNullable<typeof photo> => !!photo)
      .map((photo) => response()?.media[photo.photo_id]?.url)
      .filter((url): url is string => !!url)
      .map((url) => {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
        return image;
      });
    onCleanup(() => prefetches.forEach((image) => { image.src = ""; }));
  });

  function openViewer(photoId: string) {
    setViewerPhotoId(photoId);
    setViewerLoadedPhotoId(null);
    setViewerScale(1);
  }

  function closeViewer() {
    setViewerPhotoId(null);
    setViewerLoadedPhotoId(null);
    setViewerScale(1);
  }

  async function ensureWall() {
    let current = wall();
    if (!current) {
      const wallId = randomId("wall");
      setResponse(await appendPhotoWallEvent(scope(), {
        expectedRevision: 0,
        idempotencyKey: `wall:${wallId}`,
        kind: { kind: "wall_created", wall_id: wallId, title: "Memories" },
      }));
      current = wall();
    }
    if (!current?.chapters.length) {
      const chapterId = randomId("chapter");
      setResponse(await appendPhotoWallEvent(scope(), {
        expectedRevision: current?.revision ?? 0,
        idempotencyKey: `chapter:${chapterId}`,
        kind: { kind: "chapter_created", chapter_id: chapterId, title: "All memories", position: 0 },
      }));
    }
  }

  async function prepareOne(file: File, targetBytes: number, epoch: number): Promise<ImportJob> {
    const prepared = await workerPreview(file, Math.min(PREVIEW_BYTES, targetBytes));
    if (epoch !== importEpoch) throw new Error("Import cancelled.");
    return {
      id: randomId("photo"), originalName: file.name, preview: prepared.preview,
      width: prepared.width, height: prepared.height, status: "ready",
    };
  }

  function updateJob(id: string, change: Partial<ImportJob>) {
    setJobs((current) => current.map((job) => job.id === id ? { ...job, ...change } : job));
  }

  async function commitJob(id: string) {
    const operationScope = scope();
    const job = jobs().find((entry) => entry.id === id);
    const currentWall = wall();
    if (!job || !currentWall) return;
    try {
      let attachmentId = job.attachmentId;
      if (!attachmentId) {
        updateJob(id, { status: "uploading", error: undefined });
        const uploaded = await uploadPhotoWallPreview(job.preview, operationScope);
        attachmentId = uploaded.attachmentId;
        setAccountRemainingBytes(uploaded.accountRemainingBytes);
        updateJob(id, { attachmentId, status: "saving" });
      } else {
        updateJob(id, { status: "saving", error: undefined });
      }
      const chapterId = wall()?.chapters[0]?.chapter_id;
      if (!chapterId) throw new Error("The Photo Wall needs a refresh before this preview can be saved.");
      const saved = await appendPhotoWallEvent(operationScope, {
        expectedRevision: wall()?.revision ?? currentWall.revision,
        idempotencyKey: `photo:${id}`,
        kind: {
          kind: "photo_committed",
          photo: {
            photo_id: id,
            chapter_id: chapterId,
            caption: "",
            alt_text: displayName(job.originalName),
            variant: {
              object_ref: attachmentId,
              charged_bytes: job.preview.size,
              width: job.width,
              height: job.height,
              format: job.preview.type || "image/webp",
              quality: "preview",
            },
          },
        },
      });
      setResponse(saved);
      updateJob(id, { status: "saved" });
    } catch (error) {
      updateJob(id, { status: "failed", error: error instanceof Error ? error.message : "Preview could not be saved." });
    }
  }

  async function saveArrangement(moves: Array<{ photo_id: string; chapter_id: string; position: number }>, coverPhotoId = wall()?.cover_photo_id ?? null) {
    const current = wall();
    if (!current) return;
    try {
      setResponse(await appendPhotoWallEvent(scope(), {
        expectedRevision: current.revision,
        idempotencyKey: randomId("arrangement"),
        kind: { kind: "arrangement_committed", moves, cover_photo_id: coverPhotoId },
      }));
      setNotice("Photo Wall arrangement saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Photo Wall arrangement could not be saved.");
    }
  }

  async function movePhoto(photoId: string, offset: -1 | 1) {
    const current = wall();
    const photo = current?.photos.find((item) => item.photo_id === photoId);
    if (!current || !photo) return;
    const inChapter = current.photos.filter((item) => item.chapter_id === photo.chapter_id).sort((a, b) => a.position - b.position);
    const index = inChapter.findIndex((item) => item.photo_id === photoId);
    const target = index + offset;
    if (target < 0 || target >= inChapter.length) return;
    [inChapter[index], inChapter[target]] = [inChapter[target], inChapter[index]];
    await saveArrangement(inChapter.map((item, position) => ({ photo_id: item.photo_id, chapter_id: item.chapter_id, position })));
  }

  async function moveToChapter(photoId: string, chapterId: string) {
    const current = wall();
    if (!current || current.photos.find((item) => item.photo_id === photoId)?.chapter_id === chapterId) return;
    await saveArrangement([{ photo_id: photoId, chapter_id: chapterId, position: current.photos.filter((item) => item.chapter_id === chapterId).length }]);
  }

  async function addChapter() {
    const current = wall();
    const title = newChapterTitle().trim();
    if (!current || !title) return;
    try {
      setResponse(await appendPhotoWallEvent(scope(), {
        expectedRevision: current.revision,
        idempotencyKey: randomId("chapter"),
        kind: { kind: "chapter_created", chapter_id: randomId("chapter"), title, position: current.chapters.length },
      }));
      setNewChapterTitle("");
      setNotice("Chapter added.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Chapter could not be added.");
    }
  }

  async function saveDetails(photoId: string) {
    const current = wall();
    if (!current) return;
    try {
      setResponse(await appendPhotoWallEvent(scope(), {
        expectedRevision: current.revision,
        idempotencyKey: randomId("photo-text"),
        kind: { kind: "photo_text_updated", photo_id: photoId, caption: draftCaption(), alt_text: draftAltText() },
      }));
      setDetailsPhotoId(null);
      setNotice("Photo details saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Photo details could not be saved.");
    }
  }

  async function replacePreview(file: File) {
    const operationScope = scope();
    const photoId = replacementPhotoId();
    const current = wall();
    const photo = current?.photos.find((item) => item.photo_id === photoId);
    if (!photoId || !current || !photo) return;
    const sourceError = conversionUnavailableError(file) || await photoWallSourcePreflightError(file);
    if (sourceError) {
      setNotice(`${file.name}: ${sourceError}`);
      return;
    }
    const epoch = ++importEpoch;
    try {
      const prepared = await workerPreview(file, Math.min(PREVIEW_BYTES, remainingBytes() + photo.active_variant.charged_bytes));
      if (epoch !== importEpoch) return;
      const uploaded = await uploadPhotoWallPreview(prepared.preview, operationScope);
      if (epoch !== importEpoch) return;
      setAccountRemainingBytes(uploaded.accountRemainingBytes);
      setResponse(await appendPhotoWallEvent(operationScope, {
        expectedRevision: wall()?.revision ?? current.revision,
        idempotencyKey: randomId("photo-replace"),
        kind: {
          kind: "photo_replaced",
          photo_id: photoId,
          variant: {
            object_ref: uploaded.attachmentId,
            charged_bytes: prepared.preview.size,
            width: prepared.width,
            height: prepared.height,
            format: prepared.preview.type || "image/webp",
            quality: "preview",
          },
        },
      }));
      setReplacementPhotoId(null);
      setNotice("Preview replaced. The earlier soft preview was retired from private storage.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Replacement preview could not be saved. Please retry.");
    }
  }

  async function addZoomQuality(file: File) {
    const operationScope = scope();
    const photoId = zoomPhotoId();
    const current = wall();
    const photo = current?.photos.find((item) => item.photo_id === photoId);
    if (!photoId || !current || !photo) return;
    if (!zoomAvailable()) {
      setNotice("Zoom quality is available after the Photo Wall upgrade is active. Your previews stay private and unchanged.");
      return;
    }
    const sourceError = conversionUnavailableError(file) || await photoWallSourcePreflightError(file);
    if (sourceError) {
      setNotice(`${file.name}: ${sourceError}`);
      return;
    }
    const targetBytes = Math.min(
      MAX_ZOOM_BYTES,
      remainingBytes() + photo.active_variant.charged_bytes,
      accountRemainingBytes() ?? MAX_ZOOM_BYTES,
    );
    if (targetBytes < 1_500) {
      setNotice("There is not enough available Photo Wall and account storage to prepare zoom quality.");
      return;
    }
    const epoch = ++importEpoch;
    try {
      const prepared = await workerZoom(file, targetBytes);
      if (epoch !== importEpoch) return;
      const uploaded = await uploadPhotoWallRendition(prepared.zoom, "zoom", operationScope);
      if (epoch !== importEpoch) return;
      setAccountRemainingBytes(uploaded.accountRemainingBytes);
      setResponse(await appendPhotoWallEvent(operationScope, {
        expectedRevision: wall()?.revision ?? current.revision,
        idempotencyKey: randomId("photo-zoom"),
        kind: {
          kind: "photo_replaced",
          photo_id: photoId,
          variant: {
            object_ref: uploaded.attachmentId,
            charged_bytes: prepared.zoom.size,
            width: prepared.width,
            height: prepared.height,
            format: prepared.zoom.type || "image/webp",
            quality: "zoom",
          },
        },
      }));
      setZoomPhotoId(null);
      setNotice("Zoom quality saved. The previous rendition was retired from private storage.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Zoom quality could not be saved. Your current rendition is unchanged.");
    }
  }

  async function importFiles(fileList: FileList | File[]) {
    if (wallOverAllowance()) {
      setNotice("This Photo Wall is over its current allowance. Existing renditions remain private and downloadable; remove media or restore the upgrade before importing.");
      return;
    }
    const epoch = ++importEpoch;
    const incoming = Array.from(fileList).map(file => !file.type && photoWallSourceCapability(file)?.mimeTypes[0] ? new File([file], file.name, {type: photoWallSourceCapability(file)!.mimeTypes[0], lastModified: file.lastModified}) : file);
    const inspected = await Promise.all(incoming.map(async (file) => ({ file, error: conversionUnavailableError(file) || await photoWallSourcePreflightError(file) })));
    if (epoch !== importEpoch) return;
    const unsupported = inspected.filter((entry) => entry.error !== null);
    const accepted = inspected.filter((entry) => entry.error === null).map((entry) => entry.file);
    const unsupportedNotice = unsupported.slice(0, 3).map((entry) => `${entry.file.name}: ${entry.error}`).join(" ");
    if (!accepted.length) {
      setNotice(unsupportedNotice || "Choose JPEG, PNG, WebP or AVIF photos. Each unsupported file was left untouched.");
      return;
    }
    const admissibleCount = admissiblePreviewCount();
    if (accepted.length > admissibleCount) {
      const pending = accepted.map((file, index) => ({ id: randomId(`import-${index}`), file }));
      setPendingImports(pending);
      setSelectedPendingImportIds(new Set(pending.slice(0, admissibleCount).map((entry) => entry.id)));
      setNotice(`This selection has ${accepted.length} supported photos but only ${admissibleCount} can be prepared with current slots and private storage. Choose the previews to continue; final admission uses their actual encoded bytes.`);
      return;
    }
    setPreparing(true);
    setNotice("Preparing photos privately on your device…");
    try {
      await ensureWall();
      const targetBytes = Math.floor(remainingBytes() / accepted.length);
      const prepared: ImportJob[] = [];
      for (let index = 0; index < accepted.length; index += 2) {
        const pair = accepted.slice(index, index + 2);
        const results = await Promise.all(pair.map((file) => prepareOne(file, targetBytes, epoch)));
        prepared.push(...results);
      }
      if (epoch !== importEpoch) return;
      setJobs((current) => [...current, ...prepared]);
      for (const job of prepared) {
        if (epoch !== importEpoch) return;
        await commitJob(job.id);
      }
      setNotice(`${prepared.length} preview${prepared.length === 1 ? "" : "s"} prepared. ${unsupported.length ? `${unsupported.length} unsupported file${unsupported.length === 1 ? " was" : "s were"} skipped. ${unsupportedNotice}` : ""}`);
    } catch (error) {
      if (epoch === importEpoch) setNotice(error instanceof Error ? error.message : "Photo import could not start.");
    } finally { setPreparing(false); }
  }

  function togglePendingImport(id: string) {
    setSelectedPendingImportIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < admissiblePreviewCount()) next.add(id);
      return next;
    });
  }

  function beginSelectedImports() {
    const selected = pendingImports().filter((entry) => selectedPendingImportIds().has(entry.id)).map((entry) => entry.file);
    if (!selected.length) {
      setNotice("Choose at least one preview to prepare.");
      return;
    }
    setPendingImports([]);
    setSelectedPendingImportIds(new Set<string>());
    void importFiles(selected);
  }

  async function importDirectImageLink() {
    if (directLinkImporting()) return;
    if (remainingSlots() === 0) {
      setNotice("This wall already has 100 photos. Open Edit wall and replace or remove a saved photo before importing another.");
      return;
    }
    if (remainingBytes() < 1_500) {
      setNotice("There is not enough private Photo Wall storage for another preview. Replace or remove a saved photo before importing another.");
      return;
    }
    setDirectLinkImporting(true);
    try {
      const downloaded = await downloadPhotoWallDirectLink(directImageLink());
      const file = new File([downloaded.blob], downloaded.fileName, { type: downloaded.mediaType });
      setDirectImageLink("");
      await importFiles([file]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The direct image link could not be imported. Download the image and choose it from your device instead.");
    } finally {
      setDirectLinkImporting(false);
    }
  }

  async function startPhotoWallCheckout() {
    if (!photoWallCheckoutAvailable()) {
      setNotice("Photo Wall checkout is not configured for this workspace. Existing media remains private and downloadable.");
      return;
    }
    setPhotoWallCheckoutStarting(true);
    try {
      const checkout = await createBillingCheckoutSession("wedding_photo_wall", props.weddingPlanId);
      window.location.assign(checkout.url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "We could not start secure Photo Wall checkout. Please try again.");
      setPhotoWallCheckoutStarting(false);
    }
  }

  return (
    <section onClick={(event) => { if (!(event.target as Element).closest("[data-wall-photo]")) { setActivePhotoId(null); setDetailsPhotoId(null); setRemovalPhotoId(null); } }} class="rounded-[24px] border border-rose-100 bg-rose-50/60 p-4 shadow-card phone:rounded-none phone:border-x-0 phone:bg-transparent phone:px-0 phone:shadow-none" aria-labelledby="photo-wall-title">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.12em] text-rose-900/65">Memories</p>
          <h3 id="photo-wall-title" class="mt-1 text-lg font-semibold text-rose-950">Photo Wall</h3>
          <p class="mt-1 max-w-2xl text-sm leading-6 text-rose-950/70">Keep up to 100 private memories. A preview is a small copy for browsing. Your original stays on your phone or computer unchanged. With the Photo Wall upgrade, choose that original again to add a sharper copy for zooming. Keep your originals backed up; this wall does not store the original files.</p><p class="mt-1 max-w-2xl text-xs leading-5 text-rose-950/65">{PHOTO_WALL_SOURCE_SUPPORT_TEXT}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="min-h-11 rounded-xl bg-rose-700 px-3 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50" disabled={loading() || preparing() || remainingSlots() === 0 || remainingBytes() < 1_500} onClick={() => input?.click()}>Add photos</button>
          <button type="button" class="min-h-11 rounded-xl border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-950 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50" disabled={!hasPhotos() || savingRemovals()} title={hasPhotos() ? "Rearrange and edit saved memories" : "Add a photo before editing the wall"} onClick={() => { if (editing()) void finishEditing(); else setEditing(true); }}>{editing() ? "Done" : "Edit wall"}</button>
          <button type="button" class="min-h-11 rounded-xl border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-950 disabled:cursor-not-allowed disabled:opacity-50" onClick={() => setShowSharing(value => !value)} aria-describedby="photo-wall-sharing-status">Share Photo Wall</button>
          <Show when={preparing()}><button type="button" class="min-h-11 rounded-xl border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-950 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400" onClick={() => { importEpoch += 1; setNotice("Current preparation cancelled. Saved previews remain on the wall."); }}>Cancel</button></Show>
        </div>
      </div>
      <Show when={showSharing()}><section class="mt-3 rounded-xl border bg-white p-4 text-sm" aria-label="Photo Wall link sharing"><span class="float-right rounded bg-amber-100 px-2 py-1 text-xs font-semibold">Experimental</span><p class="font-semibold">Link sharing: {response()?.link_sharing_enabled ? "on" : "off"}</p><p>Link sharing is off by default. Anyone you give the link to can view and copy all photos and captions for 30 days. Forwarded links also work; share only with people you trust. This does not grant editing or access to your wedding plan. Turning it off prevents new wall access; already loaded photos and downloaded copies cannot be recalled.</p><div class="mt-2 flex flex-wrap gap-2"><button type="button" disabled={sharingBusy() || !response()?.link_sharing_available} class="min-h-11 rounded border px-3 disabled:opacity-50" onClick={() => void changeSharing(true)}>Create or replace viewing link</button><button type="button" disabled={sharingBusy()} class="min-h-11 rounded border px-3" onClick={() => void changeSharing(false)}>Turn link sharing off</button></div><Show when={shareLink()}><label class="mt-2 block">Private viewing link<input class="mt-1 min-h-11 w-full rounded border px-2" readonly value={shareLink()} onFocus={event => event.currentTarget.select()} /></label></Show></section></Show>
      <input ref={input} class="sr-only" type="file" aria-label="Choose photo previews" accept={sourceImageAccept()} multiple onChange={(event) => { if (event.currentTarget.files) void importFiles(event.currentTarget.files); event.currentTarget.value = ""; }} />
      <input ref={replacementInput} class="sr-only" type="file" aria-label="Choose replacement preview" accept={sourceImageAccept()} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void replacePreview(file); event.currentTarget.value = ""; }} />
      <input ref={zoomInput} class="sr-only" type="file" aria-label="Choose zoom-quality source" accept={sourceImageAccept()} onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void addZoomQuality(file); event.currentTarget.value = ""; }} />
      <div class="mt-3 grid gap-2 sm:grid-cols-3" aria-label="Photo Wall storage">
        <p class="rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm text-rose-950"><span class="font-semibold">{readableBytes(usedBytes())}</span> of {zoomAvailable() ? "1 GB Photo Wall" : "1 MB previews"}</p>
        <p class="rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm text-rose-950"><span class="font-semibold">{wall()?.photos.length ?? 0} / {MAX_PHOTOS}</span> photos used</p>
        <p class="rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm text-rose-950">{zoomAvailable() ? (zoomSlots() === null ? "Refresh account storage to calculate zoom capacity" : `${zoomSlots()} max-size zoom copies fit in storage`) : "Photo Wall upgrade required for zoom quality"} · {accountRemainingBytes() === null ? "Private storage" : `${readableBytes(accountRemainingBytes() ?? 0)} account storage remains`} · Link sharing {response()?.link_sharing_enabled ? "on" : "off"}</p>
      </div>
      <aside id="photo-wall-sharing-status" class="mt-3 rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm leading-6 text-rose-950" role="status" aria-label="Photo Wall sharing status">
        <p class="font-semibold">Private to you and your accepted wedding partner.</p>
        <p>Your accepted partner can view and curate this wall in the same wedding workspace. Changes refresh while viewing. Use Share Photo Wall to create or turn off a private family-and-friends viewing link.</p>
      </aside>
      <Show when={linkImportAvailable()}><details class="mt-3"><summary class="min-h-11 cursor-pointer text-sm font-semibold">More import options</summary><form class="mt-3 flex flex-wrap gap-2 rounded-xl border border-rose-100 bg-white/80 p-3" onSubmit={(event) => { event.preventDefault(); void importDirectImageLink(); }}>
        <div class="min-w-0 flex-1"><label class="block text-xs font-semibold text-rose-950" for="photo-wall-direct-image-link">Add from a direct HTTPS image link</label><p class="mt-1 text-xs leading-5 text-rose-950/70">{PHOTO_WALL_SOURCE_SUPPORT_TEXT} Maximum source size: 50 MB. Public Dropbox individual-image links are converted to Dropbox&apos;s raw-image address first. The browser downloads only CORS-authorised images directly; album, folder, sign-in and redirect links stay local and are not sent to OmnyID.</p><input id="photo-wall-direct-image-link" class="mt-2 min-h-11 w-full rounded-xl border border-rose-200 bg-white px-3 text-sm" type="url" inputMode="url" autocomplete="url" placeholder="https://images.example/photo.jpg" value={directImageLink()} onInput={(event) => setDirectImageLink(event.currentTarget.value)} /></div>
        <button type="submit" class={`min-h-11 self-end rounded-xl border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-950 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 ${directLinkImporting() ? "cursor-wait" : ""}`} disabled={loading() || directLinkImporting() || remainingSlots() === 0 || remainingBytes() < 1_500} title={directLinkImporting() ? "Downloading image…" : remainingSlots() === 0 ? "This wall already has 100 photos. Replace or remove one before importing another." : remainingBytes() < 1_500 ? "There is not enough private Photo Wall storage for another preview." : "Download this direct image in your browser and import it privately."}>{directLinkImporting() ? "Downloading image…" : "Import link"}</button>
        <Show when={remainingSlots() === 0}><p class="w-full text-xs leading-5 text-rose-950/70" role="status">This wall already has 100 photos. Open <span class="font-semibold">Edit wall</span> to replace or remove a saved photo before importing another.</p></Show>
      </form></details></Show>
      <Show when={hasDowngradedZoom()}><aside class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-950" role="status" aria-label="Photo Wall recovery">
        <p class="font-semibold">Photo Wall upgrade inactive — recovery mode</p>
        <p>Your existing zoom renditions stay private, viewable and downloadable. Nothing will be deleted or recompressed automatically. Imports and zoom changes stay blocked until you restore the upgrade or remove enough media.</p>
        <Show when={photoWallCheckoutAvailable()}><button type="button" class="mt-2 min-h-10 rounded-lg bg-rose-700 px-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60" disabled={photoWallCheckoutStarting()} onClick={() => void startPhotoWallCheckout()}>{photoWallCheckoutStarting() ? "Opening secure checkout…" : "Restore Photo Wall upgrade"}</button></Show>
      </aside></Show>
      <Show when={!zoomAvailable() && !hasDowngradedZoom() && photoWallCheckoutAvailable()}><button type="button" class="mt-3 min-h-10 rounded-lg bg-rose-700 px-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60" disabled={photoWallCheckoutStarting()} onClick={() => void startPhotoWallCheckout()}>{photoWallCheckoutStarting() ? "Opening secure checkout…" : "Unlock zoom quality"}</button></Show>
      <Show when={pendingImports().length}><fieldset class="mt-3 rounded-xl border border-rose-200 bg-white/80 p-3" aria-label="Choose previews to import">
        <legend class="px-1 text-sm font-semibold text-rose-950">Choose up to {admissiblePreviewCount()} previews to prepare</legend>
        <p class="mt-1 text-xs leading-5 text-rose-950/70">No file has been uploaded yet. Final storage admission uses each encoded preview’s actual bytes.</p>
        <ul class="mt-2 max-h-48 space-y-1 overflow-auto" aria-label="Import candidates"><For each={pendingImports()}>{(entry) => <li><label class="flex min-h-9 items-center gap-2 text-sm text-rose-950"><input type="checkbox" checked={selectedPendingImportIds().has(entry.id)} disabled={!selectedPendingImportIds().has(entry.id) && selectedPendingImportIds().size >= admissiblePreviewCount()} onChange={() => togglePendingImport(entry.id)} /> <span class="truncate">{entry.file.name}</span></label></li>}</For></ul>
        <div class="mt-3 flex flex-wrap gap-2"><button type="button" class="min-h-10 rounded-lg bg-rose-700 px-3 text-sm font-semibold text-white" onClick={beginSelectedImports}>Prepare selected ({selectedPendingImportIds().size})</button><button type="button" class="min-h-10 rounded-lg border border-rose-200 px-3 text-sm font-semibold" onClick={() => { setPendingImports([]); setSelectedPendingImportIds(new Set<string>()); setNotice("Import selection dismissed. No file was uploaded."); }}>Dismiss</button></div>
      </fieldset></Show>
      <Show when={notice()}>{(message) => <p class="mt-3 rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm leading-6 text-rose-950" role="status">{message()}</p>}</Show>
      <Show when={loading()}><p class="mt-4 text-sm text-rose-950/70" role="status">Loading private Photo Wall…</p></Show>
      <Show when={editing() && wall()}><form class="mt-4 flex flex-wrap gap-2 rounded-2xl border border-rose-100 bg-white/80 p-3" onSubmit={(event) => { event.preventDefault(); void addChapter(); }}>
        <label class="sr-only" for="photo-wall-chapter-title">New chapter title</label>
        <input id="photo-wall-chapter-title" class="min-h-11 min-w-0 flex-1 rounded-xl border border-rose-200 bg-white px-3 text-sm" value={newChapterTitle()} onInput={(event) => setNewChapterTitle(event.currentTarget.value)} placeholder="New chapter name" />
        <button type="submit" class="min-h-11 rounded-xl border border-rose-200 px-3 text-sm font-semibold hover:bg-rose-50">Add chapter</button>
      </form></Show>
      <Show when={!loading() && !hasPhotos()}><div class="mt-4 rounded-2xl border border-dashed border-rose-200 bg-white/70 p-5 text-sm leading-6 text-rose-950/75">Your Photo Wall is private and empty. Add a few favourite moments before editing; the edit controls will become available once a memory is saved.</div></Show>
      <Show when={hasPhotos() && !editing()}><div class="mt-3 flex flex-wrap items-center gap-3"><button type="button" class="min-h-11 rounded-xl border bg-white px-4 text-sm font-semibold" aria-pressed={paused()} onClick={() => setPaused(value => !value)}>{paused() ? "Play" : "Pause"}</button><label class="text-sm">Motion speed<select class="ml-2 min-h-11 rounded border bg-white px-2" value={motionSpeed()} onChange={event => setMotionSpeed(Number(event.currentTarget.value))}><option value="0.25">Gentle</option><option value="0.5">Slow</option><option value="1">Standard</option></select></label></div><PhotoWallRiverCanvas paused={paused()} speed={motionSpeed()} photos={(wall()?.photos ?? []).flatMap((photo) => {
        const media = response()?.media[photo.photo_id];
        return media?.url ? [{ id: photo.photo_id, url: media.url, alt: photo.alt_text || "Wedding memory preview" }] : [];
      })} /></Show>
      <Show when={editing()}><div class="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3"><button type="button" class="min-h-11 rounded border px-3 text-sm" onClick={() => setSelectedPhotoIds(visiblePhotos().map(photo => photo.photo_id))}>Select all</button><button type="button" disabled={!selectedPhotoIds().length || savingRemovals()} class="min-h-11 rounded border px-3 text-sm disabled:opacity-50" onClick={() => stageRemoval(selectedPhotoIds())}>Remove selected ({selectedPhotoIds().length})</button><Show when={pendingRemovalIds().length}><button type="button" disabled={savingRemovals()} class="min-h-11 rounded border px-3 text-sm" onClick={() => setPendingRemovalIds([])}>Undo removal ({pendingRemovalIds().length})</button><p class="text-xs">Done permanently removes these photos. Undo is available until then.</p></Show><button type="button" disabled={savingRemovals()} class="min-h-11 rounded border px-3 text-sm" onClick={() => { setPendingRemovalIds([]); setSelectedPhotoIds([]); setEditing(false); }}>Cancel removals</button></div></Show>
      <Show when={hasPhotos() && editing()}><div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="list" aria-label="Photo Wall previews">
        <For each={visiblePhotos()}>{(photo) => <figure data-wall-photo onClick={() => setActivePhotoId(photo.photo_id)} class="min-w-0 overflow-hidden rounded-2xl border border-rose-100 bg-white" role="listitem">
          <Show when={response()?.media[photo.photo_id]?.url} fallback={<div class="aspect-square bg-rose-100 p-3 text-xs text-rose-950/70">Preview is still syncing. Refresh before trying again.</div>}>
            <button type="button" class="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500" aria-label={`Open ${photo.alt_text || "Wedding memory"}`} onClick={() => { if (activePhotoId() === photo.photo_id) openViewer(photo.photo_id); else setActivePhotoId(photo.photo_id); }}><img class="aspect-square w-full object-cover" src={response()?.media[photo.photo_id]?.url} alt={photo.alt_text || "Wedding memory preview"} loading="lazy" decoding="async" /></button>
          </Show>
          <label class="flex min-h-11 items-center gap-2 px-2 text-xs"><input type="checkbox" aria-label={`Select ${photo.caption || photo.alt_text || "photo"}`} checked={selectedPhotoIds().includes(photo.photo_id)} onChange={event => setSelectedPhotoIds(ids => event.currentTarget.checked ? [...ids, photo.photo_id] : ids.filter(id => id !== photo.photo_id))} />Select photo</label><figcaption class="px-2 py-1.5 text-xs font-medium text-rose-950">{photo.active_variant.quality === "zoom" ? "Zoom quality" : "Preview quality"}{wall()?.cover_photo_id === photo.photo_id ? " · Cover" : ""}</figcaption>
          <Show when={editing() && activePhotoId() === photo.photo_id}><div class="flex flex-wrap gap-1 border-t border-rose-100 p-2">
            <button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" aria-label={`Move ${photo.alt_text || photo.photo_id} earlier`} onClick={() => void movePhoto(photo.photo_id, -1)}>Earlier</button>
            <button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" aria-label={`Move ${photo.alt_text || photo.photo_id} later`} onClick={() => void movePhoto(photo.photo_id, 1)}>Later</button>
            <button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" onClick={() => void saveArrangement([], photo.photo_id)}>Set cover</button>
            <button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" onClick={() => { setDetailsPhotoId(photo.photo_id); setDraftCaption(photo.caption); setDraftAltText(photo.alt_text); }}>Details</button>
            <Show when={photo.active_variant.quality === "preview"}><button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" onClick={() => { setReplacementPhotoId(photo.photo_id); replacementInput?.click(); }}>Replace preview</button></Show>
            <Show when={photo.active_variant.quality === "preview"}><button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50" disabled={!zoomAvailable()} title={zoomAvailable() ? "Prepare a private zoom rendition from a re-selected source" : "The Photo Wall upgrade is required for zoom quality"} onClick={() => { setZoomPhotoId(photo.photo_id); zoomInput?.click(); }}>Add zoom quality</button></Show>
            <button type="button" class="min-h-9 rounded-lg border border-rose-300 px-2 text-xs font-semibold text-rose-900" onClick={() => setRemovalPhotoId(photo.photo_id)}>Remove</button>
            <Show when={(wall()?.chapters.length ?? 0) > 1}><label class="sr-only" for={`photo-wall-chapter-${photo.photo_id}`}>Move {photo.alt_text || photo.photo_id} to chapter</label><select id={`photo-wall-chapter-${photo.photo_id}`} class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs" value={photo.chapter_id} onChange={(event) => void moveToChapter(photo.photo_id, event.currentTarget.value)}><For each={wall()?.chapters}>{(chapter) => <option value={chapter.chapter_id}>{chapter.title}</option>}</For></select></Show>
          </div></Show>
          <Show when={removalPhotoId() === photo.photo_id}><div class="space-y-2 border-t border-rose-100 p-2 text-xs text-rose-950"><p>Remove this {photo.active_variant.quality === "zoom" ? "zoom rendition" : "preview"} from your private Photo Wall? You can undo this until you choose Done.</p><div class="flex gap-2"><button type="button" class="min-h-9 rounded-lg bg-rose-800 px-2 text-xs font-semibold text-white" onClick={() => stageRemoval([photo.photo_id])}>Remove photo</button><button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" onClick={() => setRemovalPhotoId(null)}>Cancel</button></div></div></Show>
          <Show when={detailsPhotoId() === photo.photo_id}><form class="space-y-2 border-t border-rose-100 p-2" onSubmit={(event) => { event.preventDefault(); void saveDetails(photo.photo_id); }}>
            <label class="block text-xs font-semibold" for={`photo-wall-caption-${photo.photo_id}`}>Caption, date or short note</label><input id={`photo-wall-caption-${photo.photo_id}`} placeholder="First dance · 1 May 2027" class="min-h-9 w-full rounded-lg border border-rose-200 px-2 text-xs" value={draftCaption()} onInput={(event) => setDraftCaption(event.currentTarget.value)} />
            <label class="block text-xs font-semibold" for={`photo-wall-alt-${photo.photo_id}`}>Alt text</label><input id={`photo-wall-alt-${photo.photo_id}`} class="min-h-9 w-full rounded-lg border border-rose-200 px-2 text-xs" value={draftAltText()} onInput={(event) => setDraftAltText(event.currentTarget.value)} />
            <div class="flex gap-2"><button type="submit" class="min-h-9 rounded-lg bg-rose-700 px-2 text-xs font-semibold text-white">Save details</button><button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold" onClick={() => setDetailsPhotoId(null)}>Cancel</button></div>
          </form></Show>
        </figure>}</For>
      </div></Show>
      <Show when={viewerPhotoId()}>{(selectedPhotoId) => {
        const photo = () => wall()?.photos.find((item) => item.photo_id === selectedPhotoId());
        const mediaUrl = () => response()?.media[selectedPhotoId()]?.url;
        return <div class="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/70 p-3 phone:p-0" role="dialog" aria-modal="true" aria-label="Photo Wall viewer" onClick={(event) => { if (event.target === event.currentTarget) closeViewer(); }}>
          <section class="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl phone:rounded-none">
            <header class="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 px-3 py-2">
              <div><p class="text-sm font-semibold text-rose-950">{photo()?.alt_text || "Wedding memory"}</p><p class="text-xs text-rose-950/70">{photo()?.active_variant.quality === "zoom" ? "Zoom quality" : "Preview quality"} · private storage</p></div>
              <div class="flex flex-wrap gap-1"><Show when={mediaUrl()}>{(url) => <a class="flex min-h-10 items-center rounded-lg border border-rose-200 px-3 text-sm font-semibold" href={url()} download="">Download rendition</a>}</Show><button type="button" class="min-h-10 rounded-lg border border-rose-200 px-3 text-sm font-semibold" disabled={viewerScale() <= 1} onClick={() => setViewerScale((value) => Math.max(1, value - 0.5))}>Zoom out</button><button type="button" class="min-h-10 rounded-lg border border-rose-200 px-3 text-sm font-semibold" disabled={viewerScale() === 1} onClick={() => setViewerScale(1)}>Reset view</button><button type="button" class="min-h-10 rounded-lg border border-rose-200 px-3 text-sm font-semibold" disabled={viewerScale() >= 3} onClick={() => setViewerScale((value) => Math.min(3, value + 0.5))}>Zoom in</button><button type="button" class="min-h-10 rounded-lg bg-rose-700 px-3 text-sm font-semibold text-white" onClick={closeViewer}>Close viewer</button></div>
            </header>
            <p class="px-3 py-2 text-xs text-rose-950/75">{viewerScale() >= 3 ? "Maximum magnification: 3×. " : "Zoom up to 3×. "}A preview is a small browsing copy. For sharper detail, add zoom quality from your original photo; your original stays unchanged on your device.</p>
            <div class="min-h-0 flex-1 overflow-auto bg-rose-950/5 p-3" aria-label="Zoomable photo; pan with touch or scroll when enlarged">
              <Show when={mediaUrl()} fallback={<p class="p-6 text-sm text-rose-950/70">This rendition is still syncing. Close the viewer and refresh before trying again.</p>}>
                <img class="mx-auto h-auto max-w-none object-contain" style={{ width: `${viewerScale() * 100}%` }} src={mediaUrl()} alt={photo()?.alt_text || "Wedding memory"} loading="eager" decoding="async" onLoad={() => setViewerLoadedPhotoId(selectedPhotoId())} />
              </Show>
              <Show when={viewerLoadedPhotoId() !== selectedPhotoId()}><p class="mt-2 text-center text-xs text-rose-950/70" role="status">Loading private {photo()?.active_variant.quality === "zoom" ? "zoom" : "preview"} rendition…</p></Show>
            </div>
          </section>
        </div>;
      }}</Show>
      <Show when={jobs().some((job) => job.status !== "saved")}><ul class="mt-4 space-y-2" aria-label="Photo import progress">
        <For each={jobs().filter((job) => job.status !== "saved")}>{(job) => <li class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-100 bg-white/80 px-3 py-2 text-sm text-rose-950">
          <span class="min-w-0 truncate">{job.originalName} · {job.status}</span>
          <Show when={job.status === "failed"}><button type="button" class="min-h-9 rounded-lg border border-rose-200 px-2 text-xs font-semibold hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400" onClick={() => void commitJob(job.id)}>Retry</button></Show>
          <Show when={job.error}><span class="w-full text-xs text-rose-800/80">{job.error}</span></Show>
        </li>}</For>
      </ul></Show>
    </section>
  );
}
