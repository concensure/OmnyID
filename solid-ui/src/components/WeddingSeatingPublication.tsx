import { createSignal, Show } from "solid-js";
import QRCode from "qrcode";
import { apiFetch } from "@/lib/api";
type Publication = { revision: number; enabled: boolean; public_id?: string; expires_at?: string; settings?: { title: string; event_information: string; show_chair: boolean; show_tablemates: boolean } };
export function WeddingSeatingPublication(props: { weddingPlanId: string; workspaceId: string; ready: boolean }) {
  const [saved, setSaved] = createSignal<Publication>({ revision: 0, enabled: false });
  const [loaded, setLoaded] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [title, setTitle] = createSignal("Find your seat");
  const [date, setDate] = createSignal("");
  const [information, setInformation] = createSignal("");
  const [chairs, setChairs] = createSignal(false);
  const [tablemates, setTablemates] = createSignal(false);
  const [notice, setNotice] = createSignal("");
  const [qr, setQr] = createSignal("");
  const link = () => saved().public_id ? `${location.origin}${import.meta.env.BASE_URL}seating-lookup.html#${saved().public_id}` : "";
  const refresh = async () => {
    setBusy(true);
    try { const result = await apiFetch<Publication>(`/wedding/seating/publication?${new URLSearchParams({ wedding_plan_id: props.weddingPlanId, response_workspace_id: props.workspaceId })}`); setSaved(result); setLoaded(true); if (result.settings) { setTitle(result.settings.title); setInformation(result.settings.event_information); setChairs(result.settings.show_chair); setTablemates(result.settings.show_tablemates); } if (result.expires_at) setDate(result.expires_at.slice(0, 10)); if (link()) setQr(await QRCode.toDataURL(link(), { width: 512, margin: 2 })); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Could not load publication settings."); }
    finally { setBusy(false); }
  };
  const publish = async (enabled: boolean) => {
    setBusy(true);
    try {
      const expires = new Date(`${date()}T23:59:59.000Z`); if (!Number.isFinite(expires.getTime())) throw new Error("Choose the date when guest lookup should close.");
      const result = await apiFetch<Publication>("/wedding/seating/publication", { method: "POST", body: JSON.stringify({ wedding_plan_id: props.weddingPlanId, response_workspace_id: props.workspaceId, expected_revision: saved().revision, enabled, expires_at: expires.toISOString(), title: title(), event_information: information(), show_chair: chairs(), show_tablemates: tablemates() }) });
      setSaved(result); setQr(enabled ? await QRCode.toDataURL(link(), { width: 512, margin: 2 }) : ""); setNotice(enabled ? "Guest lookup published. It follows saved seating revisions until expiry or revocation." : "Guest lookup revoked. Existing links no longer return seating results.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Publication failed."); }
    finally { setBusy(false); }
  };
  return <details class="mt-3 rounded-xl border border-wedding-border bg-white p-3 text-sm" onToggle={e => { if (e.currentTarget.open && !loaded() && !busy()) void refresh(); }}>
    <summary class="min-h-11 cursor-pointer font-semibold">Guest QR — Find your seat</summary>
    <p class="my-2 text-xs">Publishing lets anyone with this link search full guest names and see matching table assignments. Private relationship rules, dietary and accessibility notes stay private. Saved seating changes update the results.</p>
    <div class="grid gap-2 sm:grid-cols-2"><label>Page title<input class="block min-h-11 w-full rounded border p-2" value={title()} maxLength={160} onInput={e => setTitle(e.currentTarget.value)} /></label><label>Close after this date (UTC)<input type="date" class="block min-h-11 w-full rounded border p-2" value={date()} onInput={e => setDate(e.currentTarget.value)} /></label></div>
    <label class="mt-2 block">Event information or menu<textarea class="block min-h-24 w-full rounded border p-2" maxLength={2000} value={information()} onInput={e => setInformation(e.currentTarget.value)} /></label>
    <label class="flex min-h-11 items-center gap-2"><input type="checkbox" checked={chairs()} onChange={e => setChairs(e.currentTarget.checked)} />Show assigned chair number</label>
    <label class="flex min-h-11 items-center gap-2"><input type="checkbox" checked={tablemates()} onChange={e => setTablemates(e.currentTarget.checked)} />Show tablemates’ first names</label>
    <div class="flex flex-wrap gap-2"><button class="min-h-11 rounded bg-wedding-primary px-3 font-semibold text-white disabled:opacity-40" disabled={!loaded() || busy() || !props.ready || !date()} onClick={() => void publish(true)}>{saved().enabled ? "Update guest publication" : "Publish guest lookup"}</button><Show when={saved().enabled}><button class="min-h-11 rounded border px-3" disabled={busy()} onClick={() => void publish(false)}>Revoke guest lookup</button></Show><button class="min-h-11 rounded border px-3" disabled={busy()} onClick={() => void refresh()}>Reload settings</button></div>
    <Show when={saved().enabled && link()}><div class="mt-3 flex flex-wrap items-center gap-3"><a href={link()} target="_blank" rel="noreferrer" class="break-all underline">Open guest page</a><button class="min-h-11 rounded border px-3" onClick={() => void navigator.clipboard.writeText(link()).then(() => setNotice("Guest link copied."), () => setNotice(link()))}>Copy link</button><Show when={qr()}><a href={qr()} download="find-your-seat-qr.png" class="text-center text-xs"><img src={qr()} alt="Find your seat QR" width="144" height="144" />Download QR for venue signage</a></Show></div></Show>
    <p role="status" class="mt-2 text-xs">{notice()}</p>
  </details>;
}
