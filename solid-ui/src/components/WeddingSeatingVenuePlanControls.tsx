// @locs-version: 1.0
import { createEffect, createSignal, onCleanup, onMount, Show } from "solid-js";
import { apiUrlForPath, fetchFileLibrary, uploadFilePayload } from "@/lib/api";
import type { WeddingSeatingVenuePlan } from "@/lib/weddingSeatingOptimizationState";
import { validWeddingSeatingVenuePlan, weddingSeatingPlanningDisclaimer } from "@/lib/weddingSeatingVenuePlanState";

type Point = { x: number; y: number };

function storedDownloadUrl(plan: WeddingSeatingVenuePlan | null): string {
  return plan?.previewUrl ? apiUrlForPath(plan.previewUrl) : "";
}

async function pdfPreview(url: string): Promise<string> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) throw new Error("The saved PDF preview needs to be refreshed.");
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: await response.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 1.4 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The PDF preview could not be drawn.");
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PDF preview unavailable")), "image/png"));
  return URL.createObjectURL(blob);
}

export function WeddingSeatingVenuePlanControls(props: {
  value: WeddingSeatingVenuePlan | null;
  onPreview?: (url: string) => void;
  onChange: (value: WeddingSeatingVenuePlan | null) => void;
}) {
  const [busy, setBusy] = createSignal(false);
  const [notice, setNotice] = createSignal("");
  const [imageAspectRatio, setImageAspectRatio] = createSignal<number | undefined>(props.value?.imageAspectRatio);
  const [previewUrl, setPreviewUrl] = createSignal("");
  const [firstPoint, setFirstPoint] = createSignal<Point | null>(null);
  const [secondPoint, setSecondPoint] = createSignal<Point | null>(null);
  const [knownDistance, setKnownDistance] = createSignal(props.value?.calibration.knownDistanceMeters.toString() ?? "");
  const [roomWidth, setRoomWidth] = createSignal(props.value?.roomDimensionsMeters?.width.toString() ?? "");
  const [roomLength, setRoomLength] = createSignal(props.value?.roomDimensionsMeters?.length.toString() ?? "");
  let ownedPreviewUrl = "";

  function replacePreview(url: string, owned = false) {
    if (ownedPreviewUrl) URL.revokeObjectURL(ownedPreviewUrl);
    ownedPreviewUrl = owned ? url : "";
    setPreviewUrl(url);
    props.onPreview?.(url);
  }

  async function showSource(url: string, mimeType: string) {
    if (!url) return;
    if (mimeType === "application/pdf") replacePreview(await pdfPreview(url), true);
    else replacePreview(url);
  }

  onMount(async () => {
    const plan = props.value;
    if (!plan) return;
    setFirstPoint({ x: plan.calibration.startX, y: plan.calibration.startY });
    setSecondPoint({ x: plan.calibration.endX, y: plan.calibration.endY });
    try {
      const library = await fetchFileLibrary({ query: plan.fileName, limit: 100 });
      const item = library.items.find((candidate) => candidate.id === plan.attachmentId);
      const refreshed = item?.download_url ? apiUrlForPath(item.download_url) : storedDownloadUrl(plan);
      if (item?.download_url && item.download_url !== plan.previewUrl) props.onChange({ ...plan, previewUrl: item.download_url });
      await showSource(refreshed, plan.mimeType);
    } catch {
      setNotice("The calibrated measurements remain saved, but the private source preview needs to be reopened from Files.");
    }
  });
  onCleanup(() => { if (ownedPreviewUrl) URL.revokeObjectURL(ownedPreviewUrl); });
  createEffect(() => {
    const plan = props.value;
    if (!plan || previewUrl()) return;
    void showSource(storedDownloadUrl(plan), plan.mimeType).catch(() => undefined);
  });

  async function upload(file: File | null) {
    if (!file || busy()) return;
    if (!/^(image\/(?:png|jpeg|webp)|application\/pdf)$/i.test(file.type) || file.size > 10_000_000) {
      setNotice("Use one PNG, JPEG, WebP or PDF venue plan up to 10 MB.");
      return;
    }
    setBusy(true);
    setNotice("Saving the private source file…");
    try {
      const uploaded = await uploadFilePayload(file, { filename: file.name, purpose: "wedding_seating_venue_plan" });
      const attachment = uploaded.attachment;
      const downloadUrl = typeof attachment?.storage?.download_url === "string" ? attachment.storage.download_url : "";
      if (!uploaded.message_id || !attachment?.id || !attachment.sha256 || !downloadUrl) throw new Error("The upload receipt was incomplete.");
      const localUrl = URL.createObjectURL(file);
      if (file.type === "application/pdf") {
        replacePreview(await pdfPreview(localUrl), true);
        URL.revokeObjectURL(localUrl);
      } else replacePreview(localUrl, true);
      setFirstPoint(null);
      setSecondPoint(null);
      setKnownDistance("");
      props.onChange({
        attachmentId: attachment.id,
        uploadMessageId: uploaded.message_id,
        fileName: attachment.name,
        mimeType: attachment.mime_type,
        sha256: attachment.sha256,
        previewUrl: downloadUrl,
        calibration: { startX: 10, startY: 10, endX: 30, endY: 10, knownDistanceMeters: 0.1, recordedAt: new Date().toISOString(), confirmed: false },
        planningThresholdMeters: 1.2,
        venueConfirmedAt: null,
        retentionLabel: "account_file_until_deleted",
      });
      setNotice("Source saved privately. Click two points whose real distance you know, then record that distance.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The venue plan could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function selectPoint(event: MouseEvent) {
    if (!props.value || !previewUrl()) return;
    const bounds = event.currentTarget instanceof HTMLElement ? event.currentTarget.getBoundingClientRect() : null;
    if (!bounds) return;
    const point = {
      x: Math.max(0, Math.min(100, (event.clientX - bounds.left) * 100 / bounds.width)),
      y: Math.max(0, Math.min(100, (event.clientY - bounds.top) * 100 / bounds.height)),
    };
    if (!firstPoint() || secondPoint()) {
      setFirstPoint(point);
      setSecondPoint(null);
      setNotice("First calibration point set. Click the other end of the known distance.");
    } else {
      setSecondPoint(point);
      setNotice("Second point set. Enter the real distance and record the scale.");
    }
  }

  function recordScale() {
    const plan = props.value;
    const start = firstPoint();
    const end = secondPoint();
    const meters = Number(knownDistance());
    if (!plan || !start || !end || !Number.isFinite(meters) || meters < 0.1 || meters > 500 || Math.hypot(end.x - start.x, end.y - start.y) < 1) {
      setNotice("Choose two distinct points and enter a known distance between 0.1 and 500 metres.");
      return;
    }
    const next = { ...plan, imageAspectRatio: imageAspectRatio(), calibration: { startX: start.x, startY: start.y, endX: end.x, endY: end.y, knownDistanceMeters: meters, recordedAt: new Date().toISOString(), confirmed: true }, venueConfirmedAt: null };
    props.onChange(next);
    setNotice("Scale recorded for planning estimates. Save the visual seating plan to create the next canonical revision.");
  }

  function drawBookedRoom() {
    const plan = props.value;
    const width = Number(roomWidth());
    const length = Number(roomLength());
    if (!plan || !validWeddingSeatingVenuePlan(plan) || !Number.isFinite(width) || !Number.isFinite(length) || width < 0.5 || length < 0.5 || width > 500 || length > 500) {
      setNotice("Record the plan scale first, then enter the booked room width and length between 0.5 and 500 metres.");
      return;
    }
    props.onChange({ ...plan, roomDimensionsMeters: { width, length, recordedAt: new Date().toISOString() }, venueConfirmedAt: null });
    setNotice("Booked room boundary added to the canvas at the recorded proportions. Check the plan with the venue before relying on clearances.");
  }

  return <section class="mb-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3" aria-label="Calibrated venue plan">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div><p class="text-sm font-semibold text-sky-950">Calibrated venue plan</p><p class="mt-1 text-xs leading-5 text-sky-950/75">A private source image plus one known distance can turn spacing into an auditable estimate.</p></div>
      <label class="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-sky-300 bg-white px-3 text-xs font-semibold text-sky-950">{busy() ? "Uploading…" : props.value ? "Replace plan" : "Upload plan"}<input class="sr-only" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" disabled={busy()} onChange={(event) => { void upload(event.currentTarget.files?.[0] ?? null); event.currentTarget.value = ""; }} /></label>
    </div>
    <Show when={props.value && previewUrl() ? props.value : null}>{(plan) => <>
      <button type="button" class="relative mt-3 block max-h-80 max-w-full overflow-hidden rounded-lg border border-sky-200 bg-white" onClick={selectPoint} aria-label="Choose two calibration points on the venue plan">
        <img src={previewUrl()} alt={`Private venue plan ${plan().fileName}`} class="max-h-80 max-w-full object-contain" onLoad={e => setImageAspectRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />
        <Show when={firstPoint()}>{(point) => <span aria-hidden="true" class="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-600 shadow" style={{ left: `${point().x}%`, top: `${point().y}%` }} />}</Show>
        <Show when={secondPoint()}>{(point) => <span aria-hidden="true" class="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-600 shadow" style={{ left: `${point().x}%`, top: `${point().y}%` }} />}</Show>
      </button>
      <div class="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label class="text-xs font-semibold text-sky-950">Known distance (metres)<input type="number" min="0.1" max="500" step="0.1" value={knownDistance()} onInput={(event) => setKnownDistance(event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-sky-200 bg-white px-3" /></label>
        <label class="text-xs font-semibold text-sky-950">Planning threshold (metres)<input type="number" min="0.2" max="10" step="0.1" value={plan().planningThresholdMeters} onChange={(event) => props.onChange({ ...plan(), planningThresholdMeters: Math.max(0.2, Math.min(10, Number(event.currentTarget.value) || 1.2)), venueConfirmedAt: null })} class="mt-1 min-h-10 w-full rounded-lg border border-sky-200 bg-white px-3" /></label>
        <button type="button" class="min-h-10 rounded-lg bg-sky-900 px-3 text-xs font-semibold text-white" onClick={recordScale}>Record scale</button>
      </div>
      <div class="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label class="text-xs font-semibold text-sky-950">Booked room width (metres)<input type="number" min="0.5" max="500" step="0.1" value={roomWidth()} onInput={(event) => setRoomWidth(event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-sky-200 bg-white px-3" /></label>
        <label class="text-xs font-semibold text-sky-950">Booked room length (metres)<input type="number" min="0.5" max="500" step="0.1" value={roomLength()} onInput={(event) => setRoomLength(event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-sky-200 bg-white px-3" /></label>
        <button type="button" class="min-h-10 rounded-lg border border-sky-300 bg-white px-3 text-xs font-semibold text-sky-950 disabled:opacity-50" disabled={!validWeddingSeatingVenuePlan(plan())} onClick={drawBookedRoom}>Draw booked room</button>
      </div>
      <label class="mt-3 flex items-start gap-2 text-xs leading-5 text-sky-950"><input type="checkbox" class="mt-1" checked={Boolean(plan().venueConfirmedAt)} disabled={!validWeddingSeatingVenuePlan(plan())} onChange={(event) => props.onChange({ ...plan(), venueConfirmedAt: event.currentTarget.checked ? new Date().toISOString() : null })} /><span><strong>Venue measurement checked.</strong> This records that the couple checked the source measurement with the venue; it is not a compliance certificate.</span></label>
      <button type="button" class="mt-2 text-xs font-semibold text-rose-800 underline" onClick={() => { props.onChange(null); replacePreview(""); setNotice("Venue plan removed from the seating revision. The original file remains in Files until you delete it there."); }}>Remove from seating plan</button>
    </>}</Show>
    <p class="mt-2 text-xs leading-5 text-sky-950/75">{weddingSeatingPlanningDisclaimer(props.value)}</p>
    <Show when={notice()}><p class="mt-2 text-xs font-semibold text-sky-950" role="status">{notice()}</p></Show>
  </section>;
}
