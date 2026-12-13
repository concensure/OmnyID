import { createSignal, For, onMount, Show } from "solid-js";
import { render } from "solid-js/web";
import { API_BASE } from "@/lib/api";
import "./index.css";
type Match = { meal?: string | null; name: string; table: string; chair: string | null; tablemates: string[]; position: { x: number; y: number } | null };
function GuestSeatingLookup() {
  const [map, setMap] = createSignal<{ label: string; x: number; y: number }[]>([]);
  const [name, setName] = createSignal(""); const [title, setTitle] = createSignal("Find your seat"); const [information, setInformation] = createSignal("");
  const [matches, setMatches] = createSignal<Match[]>([]); const [notice, setNotice] = createSignal(""); const [busy, setBusy] = createSignal(false);
  const id = location.hash.slice(1);
  const search = async (initial = false) => {
    setBusy(true); setMatches([]);
    try {
      if (!/^[a-z0-9-]{26,67}$/i.test(id)) throw new Error("This guest seating link is incomplete.");
      const response = await fetch(`${API_BASE}/wedding/seating/lookup/${encodeURIComponent(id)}`, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: initial ? "" : name().trim() }) });
      if (!response.ok) throw new Error(response.status === 429 ? "Too many searches. Please ask your coordinator for help." : response.status === 404 ? "This seating page is unavailable or has expired." : "Seat lookup is unavailable. Please ask your coordinator.");
      const data = await response.json(); setTitle(data.title); setInformation(data.event_information); setMatches(data.matches); setMap(data.map ?? []);
      setNotice(initial ? "Enter your full name as it appears on your invitation." : data.matches.length ? "Choose your name below. If names repeat, check with your coordinator." : "No matching seat found. Check your full name or ask your coordinator.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not look up your seat."); } finally { setBusy(false); }
  };
  onMount(() => void search(true));
  return <main class="mx-auto min-h-screen max-w-xl bg-stone-50 p-5 text-slate-900"><p class="text-xs font-semibold tracking-widest text-teal-800">OMNYID WEDDING</p><h1 class="my-5 text-3xl font-semibold">{title()}</h1>
    <form onSubmit={e => { e.preventDefault(); void search(); }}><label for="guest-name" class="block font-medium">Your full name</label><input id="guest-name" type="search" autocomplete="name" maxLength={160} value={name()} onInput={e => setName(e.currentTarget.value)} class="my-2 min-h-12 w-full rounded-lg border border-slate-400 bg-white p-3" /><button disabled={busy() || name().trim().length < 3} class="min-h-12 w-full rounded-lg bg-teal-800 p-3 font-semibold text-white disabled:opacity-50">{busy() ? "Finding your seat…" : "Find my seat"}</button></form>
    <p role="status" class="my-4 text-sm">{notice()}</p><For each={matches()}>{guest => <article class="my-3 rounded-xl border border-teal-300 bg-white p-4"><h2 class="text-xl font-semibold">{guest.name}</h2><p class="my-2 text-lg">{guest.table}<Show when={guest.chair}> · Chair {guest.chair}</Show></p><Show when={guest.position}>{position => <svg viewBox="0 0 960 620" role="img" aria-label={`Approximate location of ${guest.table} in the room`} class="w-full rounded border bg-stone-50"><rect x="1" y="1" width="958" height="618" fill="none" stroke="#64748b" stroke-width="4" /><For each={map()}>{table => <g><circle cx={table.x * 9.6 + 160} cy={table.y * 6.2 + 112} r="18" fill="#cbd5e1" /><text x={table.x * 9.6 + 160} y={table.y * 6.2 + 150} text-anchor="middle" font-size="16">{table.label}</text></g>}</For><circle cx={position().x * 9.6 + 160} cy={position().y * 6.2 + 112} r="25" fill="#0f766e" /><text x="480" y="590" text-anchor="middle" font-size="25">Table position · check venue signage for orientation</text></svg>}</Show><Show when={guest.meal}><p class="mt-2 text-sm">Meal: {guest.meal}</p></Show><Show when={guest.tablemates.length}><p class="mt-2 text-sm">At your table: {guest.tablemates.join(", ")}</p></Show></article>}</For>
    <Show when={information()}><section class="my-5 whitespace-pre-wrap rounded-xl bg-white p-4"><h2 class="mb-2 font-semibold">Event information</h2>{information()}</section></Show>
  </main>;
}
render(() => <GuestSeatingLookup />, document.getElementById("root")!);
