import { apiFetch } from "@/lib/api";
import { createSignal, For, Show } from "solid-js";
import { GUEST_IMPORT_FIELDS, parseGuestImport, reviewGuestImport, suggestGuestImportMapping, type GuestImportMapping, type GuestImportRow } from "@/lib/weddingGuestImportReviewState";
export type WeddingImportedGuestDraft = { personId?: string; invitationId?: string; ageBand?: GuestImportRow["ageBand"]; displayName: string; householdLabel: string; rsvpStatus: string; plusOneAllowed: boolean; plusOneMode: "none" | "named"; plusOneName: string; childrenInvited: boolean; contactLabel: string; mealPreference: string; dietaryNote: string; accessibilityNote: string };

export function WeddingGuestImportReview(props: { weddingPlanId?: string; workspaceId?: string; existingNames: string[]; onSave: (input: WeddingImportedGuestDraft) => Promise<string> }) {
  const [text, setText] = createSignal("");
  const [raw, setRaw] = createSignal<string[][]>([]);
  const [hasHeaders, setHasHeaders] = createSignal(true);
  const [mapping, setMapping] = createSignal<GuestImportMapping>(suggestGuestImportMapping([]));
  const [review, setReview] = createSignal<GuestImportRow[]>([]);
  const [notice, setNotice] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  let reviewBatch = crypto.randomUUID();
  const [bulkHousehold, setBulkHousehold] = createSignal("");
  const update = (id: number, patch: Partial<GuestImportRow>) => setReview(rows => rows.map(row => row.id === id ? { ...row, ...patch } : row));
  const analyse = () => {
    try { const rows = parseGuestImport(text()); setRaw(rows); const detected = suggestGuestImportMapping(rows[0] ?? []); const headers = Object.values(detected).some(i => i >= 0); setHasHeaders(headers); setMapping(headers ? detected : { ...detected, name: 0 }); setReview([]); setNotice("Check the column mapping, then review guests. Household groups are taken only from a column you select."); } catch (error) { setNotice(String(error)); }
  };
  const save = async () => {
    setBusy(true); let count = 0;
    try {
      for (const row of review().filter(r => r.selected && r.displayName.trim())) {
        await props.onSave({ ...row, personId: `wedding_guest:import:${reviewBatch}:${row.id}`, invitationId: `wedding_invitation:import:${reviewBatch}:${row.id}`, plusOneAllowed: Boolean(row.plusOneName), plusOneMode: row.plusOneName ? "named" : "none", childrenInvited: false, contactLabel: "" });
        update(row.id, { selected: false, warning: "Saved" }); count++;
      }
      setNotice(`${count} guests saved. No invitations were sent.`);
    } catch (error) { setNotice(`${count} guests saved before an error. Unsaved rows remain selected. ${error instanceof Error ? error.message : "Try again."}`); }
    finally { setBusy(false); }
  };
  return <details class="my-3 rounded-xl border border-wedding-border bg-white p-3 text-sm">
    <summary class="min-h-11 cursor-pointer font-semibold">Import or paste guests</summary>
    <p class="my-2 text-xs">Upload a Joy, Zola or other CSV export, Excel (.xlsx), Word (.docx), or a PDF with selectable text. Review names, households and plus-ones before saving.</p>
    <input aria-label="Guest list file" type="file" accept=".csv,.tsv,.txt,.xlsx,.docx,.pdf" disabled={busy()} class="min-h-11 max-w-full" onChange={async e => {
      const file = e.currentTarget.files?.[0]; if (!file) return; setBusy(true);
      try { if (file.size > 2_000_000) throw new Error("Choose a file under 2 MB."); const { weddingImportFileInputsFromBrowserFile } = await import("@/lib/weddingXlsxImportParserState"); const parsed = await weddingImportFileInputsFromBrowserFile(file, null, "guest_list"); setText(parsed.map(sheet => sheet.text ?? "").join("\n")); setRaw([]); setReview([]); setNotice(parsed.flatMap(sheet => sheet.parserWarningLabels ?? []).join(" ") || "Text extracted. Check rows and select Match columns."); } catch (error) { setNotice(String(error)); } finally { setBusy(false); }
    }} />
    <label class="block text-xs">Guest rows<textarea class="mt-1 min-h-28 w-full rounded border p-2" value={text()} onInput={e => { setText(e.currentTarget.value); setRaw([]); setReview([]); }} placeholder="Name,Household,RSVP,Meal,Plus one" /></label>
    <button class="my-2 min-h-11 rounded border px-3" disabled={busy() || !text().trim()} onClick={analyse}>Match columns</button>
    <Show when={props.weddingPlanId && props.workspaceId}><p class="text-xs">For an unstructured list, AI can prepare rows for your review. This sends the text above to the wedding AI service; it does not save guests.</p><button class="my-2 min-h-11 rounded border px-3" disabled={busy() || !text().trim() || text().length > 12000} onClick={async () => {
      setBusy(true); try {
        const result = await apiFetch<{ rows: Record<string, string>[]; warnings: string[] }>("/wedding/seating/import-review", { method: "POST", bodyJson: { wedding_plan_id: props.weddingPlanId, response_workspace_id: props.workspaceId, text: text() } });
        const fields = ["name", "household", "rsvp", "meal", "dietary", "accessibility", "plusOne"];
        const cells = [["Name", "Household", "RSVP", "Meal", "Dietary", "Accessibility", "Plus one"], ...result.rows.map(row => fields.map(field => row[field] ?? ""))];
        setText(cells.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n")); analyse();
        setNotice(["AI prepared suggested rows. Check every name, household and plus-one against the original before saving.", ...result.warnings].join(" "));
      } catch (error) { setNotice(error instanceof Error ? error.message : "AI extraction failed. Match columns or edit the source text."); } finally { setBusy(false); }
    }}>Extract guest rows with AI</button><Show when={text().length > 12000}><p class="text-xs">Split the text into sections under 12,000 characters for AI extraction.</p></Show></Show>
    <Show when={raw().length}>
      <label class="flex min-h-11 items-center gap-2"><input type="checkbox" checked={hasHeaders()} onChange={e => setHasHeaders(e.currentTarget.checked)} />First row contains column names</label>
      <div class="grid gap-2 sm:grid-cols-3"><For each={GUEST_IMPORT_FIELDS}>{field => <label class="text-xs">{field.replace(/([A-Z])/g, " $1")}<select class="block min-h-11 w-full rounded border p-2" value={mapping()[field]} onChange={e => setMapping(value => ({ ...value, [field]: Number(e.currentTarget.value) }))}><option value={-1}>Not supplied</option><For each={raw()[0]}>{(label, i) => <option value={i()}>{hasHeaders() ? label : `Column ${i() + 1}: ${label}`}</option>}</For></select></label>}</For></div>
      <button class="my-2 min-h-11 rounded border px-3" onClick={() => { reviewBatch = crypto.randomUUID(); setReview(reviewGuestImport(raw().slice(hasHeaders() ? 1 : 0), mapping(), props.existingNames)); }}>Review guests</button>
    </Show>
    <Show when={review().length}>
      <p class="text-xs">Existing or repeated names start unselected. Check distinct people and document extraction carefully. Edit uncertain rows; no household is inferred from a surname.</p>
      <div class="my-2 flex flex-wrap gap-2"><label>Household for selected rows<input class="ml-2 min-h-11 w-36 rounded border p-2" value={bulkHousehold()} onInput={e => setBulkHousehold(e.currentTarget.value)} /></label><button class="min-h-11 rounded border px-3" onClick={() => setReview(rows => rows.map(row => row.selected ? { ...row, householdLabel: bulkHousehold() } : row))}>Set household</button></div>
      <div class="max-h-96 space-y-2 overflow-auto"><For each={review()}>{row => <fieldset class="rounded border p-2"><legend class="text-xs">Row {row.id + 1}</legend>
        <label class="flex min-h-11 items-center gap-2"><input type="checkbox" checked={row.selected} disabled={busy() || row.warning === "Saved"} onChange={e => update(row.id, { selected: e.currentTarget.checked })} />Include this guest</label>
        <div class="grid gap-2 sm:grid-cols-3"><For each={["displayName", "householdLabel", "plusOneName", "mealPreference", "dietaryNote", "accessibilityNote"] as const}>{field => <label class="text-xs">{field.replace(/([A-Z])/g, " $1")}<input class="block min-h-11 w-full rounded border p-2" value={row[field]} maxLength={250} disabled={busy() || row.warning === "Saved"} onChange={e => update(row.id, { [field]: e.currentTarget.value })} /></label>}</For><label class="text-xs">RSVP<select class="block min-h-11 w-full rounded border p-2" value={row.rsvpStatus} onChange={e => update(row.id, { rsvpStatus: e.currentTarget.value })}><option>Pending</option><option>Maybe</option><option>Attending</option><option>Not attending</option></select></label><label class="text-xs">Age tier<select aria-label={`Age tier row ${row.id + 1}`} class="block min-h-11 w-full rounded border p-2" value={row.ageBand} onChange={e => update(row.id, { ageBand: e.currentTarget.value as GuestImportRow["ageBand"] })}><option value="unknown">Not recorded</option><option value="adult">Adult</option><option value="child_under_12">Child</option><option value="teen">Teen</option><option value="infant">Infant</option></select></label></div>
        <Show when={row.warning}><p class="mt-1 text-xs text-amber-900">{row.warning}</p></Show>
      </fieldset>}</For></div>
      <button class="mt-3 min-h-11 rounded bg-wedding-primary px-3 font-semibold text-white disabled:opacity-40" disabled={busy() || !review().some(row => row.selected && row.displayName.trim())} onClick={() => void save()}>{busy() ? "Saving…" : `Save ${review().filter(row => row.selected && row.displayName.trim()).length} reviewed guests`}</button>
    </Show>
    <p role="status" class="mt-2 text-xs">{notice()}</p>
  </details>;
}
