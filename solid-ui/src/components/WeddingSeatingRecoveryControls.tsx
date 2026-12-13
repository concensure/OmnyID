import { weddingSeatingVenuePlanFromValue } from "@/lib/weddingSeatingVenuePlanState";
import { createEffect, createSignal, onCleanup, onMount, Show } from "solid-js";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";
import type { SeatingCanvasSnapshot } from "@/lib/weddingSeatingCanvasInteractionState";

type Backup = { version: 1; workspaceId: string; baseRevision: string; savedAt: string; snapshot: SeatingCanvasSnapshot };
function parseBackup(text: string, workspaceId: string): Backup {
  if (text.length > 2_000_000) throw new Error("This backup is too large.");
  const value = JSON.parse(text) as Backup;
  if (value.version !== 1 || value.workspaceId !== workspaceId || !value.snapshot || !Array.isArray(value.snapshot.tables) || value.snapshot.tables.length > 80 || !Array.isArray(value.snapshot.assignments) || value.snapshot.assignments.length > 1000 || !Array.isArray(value.snapshot.floorFeatures) || value.snapshot.floorFeatures.length > 8) throw new Error("Choose a seating backup from this wedding workspace.");
  if (value.snapshot.tables.some(t => !t || typeof t.id !== "string") || value.snapshot.assignments.some(a => !a || typeof a.personId !== "string") || value.snapshot.floorFeatures.some(f => !f || typeof f.id !== "string")) throw new Error("This backup contains invalid objects.");
  // Object URLs belong to the creating browser session, never a durable backup.
  if (value.snapshot.venuePlan) { const plan = weddingSeatingVenuePlanFromValue(value.snapshot.venuePlan); if (!plan) throw new Error("This backup has an invalid venue calibration."); value.snapshot.venuePlan = { ...plan, previewUrl: "" }; }
  return value;
}
export function WeddingSeatingRecoveryControls(props: { workspaceId: string; baseRevision: string; dirty: boolean; snapshot: () => SeatingCanvasSnapshot; onRestore: (snapshot: SeatingCanvasSnapshot) => void }) {
  const key = () => weddingAccountScopedStorageKey(`omnyid.wedding.seating.draft.${props.workspaceId}`);
  const [recovery, setRecovery] = createSignal<Backup | null>(null);
  const [notice, setNotice] = createSignal("");
  let wasDirty = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const backup = (): Backup => ({ version: 1, workspaceId: props.workspaceId, baseRevision: props.baseRevision, savedAt: new Date().toISOString(), snapshot: props.snapshot() });
  onMount(() => {
    try { const saved = localStorage.getItem(key()); if (saved) setRecovery(parseBackup(saved, props.workspaceId)); } catch { setNotice("The saved browser draft could not be read. Your saved seating revision is unchanged."); }
  });
  createEffect(() => {
    const dirty = props.dirty, serialized = JSON.stringify(backup());
    clearTimeout(timer);
    if (!dirty && wasDirty && !recovery()) { try { localStorage.removeItem(key()); } catch {} setNotice("Shared revision saved; browser draft cleared."); }
    wasDirty = dirty;
    if (!dirty || recovery()) return;
    timer = setTimeout(() => {
      try { localStorage.setItem(key(), serialized); setNotice("Draft autosaved on this browser. Save seating to share a new revision."); }
      catch { setNotice("Browser storage is unavailable. Download a backup or save your seating revision."); }
    }, 600);
  });
  onCleanup(() => clearTimeout(timer));
  const restore = (value: Backup) => { props.onRestore(value.snapshot); setRecovery(null); setNotice("Draft restored for review. Save seating when ready."); };
  const download = () => {
    const value = backup(); if (value.snapshot.venuePlan) value.snapshot.venuePlan.previewUrl = "";
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `seating-backup-${value.savedAt.slice(0, 10)}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <details class="my-2 rounded-lg border border-wedding-border bg-white p-3 text-xs" open={Boolean(recovery())}>
    <summary class="min-h-11 cursor-pointer font-semibold">Draft recovery and backup</summary>
    <Show when={recovery()}>{saved => <div class="mb-2 rounded border border-amber-300 bg-amber-50 p-2">
      <p>Browser draft from {new Date(saved().savedAt).toLocaleString()}. {saved().baseRevision !== props.baseRevision ? "The shared revision has changed; restoring this draft will replace the current canvas for review." : "Restore your unsaved changes or keep the current revision."}</p>
      <button class="min-h-11 rounded border px-3" onClick={() => restore(saved())}>Restore browser draft</button>
      <button class="ml-2 min-h-11 rounded border px-3" onClick={() => { try { localStorage.removeItem(key()); } catch {} setRecovery(null); }}>Discard browser draft</button>
    </div>}</Show>
    <div class="flex flex-wrap gap-2"><button class="min-h-11 rounded border px-3" onClick={download}>Download private backup</button><label class="flex min-h-11 cursor-pointer items-center rounded border px-3">Restore backup<input type="file" accept="application/json,.json" class="ml-2 max-w-44 text-xs" onChange={async e => {
      const file = e.currentTarget.files?.[0]; if (!file) return;
      try { if (file.size > 2_000_000) throw new Error("Choose a backup smaller than 2 MB."); setRecovery(parseBackup(await file.text(), props.workspaceId)); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not read this backup."); }
    }} /></label></div>
    <p class="mt-2" role="status">{notice()}</p>
  </details>;
}
