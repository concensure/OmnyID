import { createResource, For, Show } from "solid-js";
import { render } from "solid-js/web";
import { API_BASE } from "./lib/api";
import "./index.css";
const token = location.hash.slice(1);
history.replaceState(null, "", location.pathname);
function SharedMemories() {
  const [wall] = createResource(async () => {
    try {
    const response = await fetch(`${API_BASE}/wedding/photo-wall/shared`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({token}), cache:"no-store", credentials:"omit", referrerPolicy:"no-referrer" });
    if (!response.ok) return {photos: [], unavailable: true};
    return {...await response.json() as {photos: {url:string;caption:string;alt:string}[]}, unavailable: false};
    } catch { return {photos: [], unavailable: true}; }
  });
  return <main class="mx-auto max-w-5xl p-4"><h1 class="text-2xl font-semibold">Shared memories</h1><p class="my-3 text-sm">A private collection shared with you. Please ask the couple before forwarding or reposting.</p><Show when={wall.loading}><p role="status">Opening memoriesâ€¦</p></Show><Show when={wall()?.unavailable}><p role="alert">This link is unavailable. Ask the couple for a new one.</p></Show><div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"><For each={wall()?.photos}>{photo => <figure class="overflow-hidden rounded-xl border"><img src={photo.url} alt={photo.alt || "Shared wedding memory"} loading="lazy" referrerPolicy="no-referrer" class="w-full object-contain" /><figcaption class="p-3 text-sm">{photo.caption}</figcaption></figure>}</For></div></main>;
}
render(() => <SharedMemories />, document.getElementById("root")!);
