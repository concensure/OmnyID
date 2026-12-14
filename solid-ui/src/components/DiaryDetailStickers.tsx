import { For, Show } from "solid-js";
import { diaryDetails, type DiaryDetailKey } from "@/lib/diaryDetails";

export function DiarySticker(props: { name: DiaryDetailKey }) {
  const detail = () => diaryDetails.find(item => item.key === props.name)!;
  return <span class="inline-flex items-center gap-2 rounded-full border border-white/80 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm" style={{ "background-color": detail().color }}>
    <svg aria-hidden="true" viewBox="0 0 40 40" class="h-8 w-8 shrink-0"><circle cx="20" cy="20" r="18" fill="white" fill-opacity=".55" stroke="currentColor" stroke-width="1.2" /><Show when={detail().group === "Mood"} fallback={<text x="20" y="27" text-anchor="middle" font-size="23">{detail().icon}</text>}><circle cx="14" cy="16" r="1.8" fill="currentColor" /><circle cx="26" cy="16" r="1.8" fill="currentColor" /><Show when={props.name === "surprised"} fallback={<path d={props.name === "sad" ? "M13 28 Q20 19 27 28" : props.name === "overwhelmed" ? "M12 25 Q16 21 20 25 T28 25" : "M12 23 Q20 33 28 23"} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />}><ellipse cx="20" cy="26" rx="4" ry="5" fill="none" stroke="currentColor" stroke-width="2" /></Show><Show when={props.name === "ecstatic"}><path d="M5 6L7 2L9 6L13 8L9 10L7 14L5 10L1 8Z" fill="#b45309" /></Show></Show></svg>
    <span>{detail().label}</span>
  </span>;
}
export function DiaryDetailStickers(props: { selected: readonly DiaryDetailKey[]; onChange: (keys: DiaryDetailKey[]) => void }) {
  return <details class="mb-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-rose-50 via-white to-violet-50 p-3">
    <summary class="min-h-11 cursor-pointer py-3 text-sm font-semibold text-violet-950">✧ Make this moment yours <span class="ml-2 text-[10px] font-normal uppercase tracking-wider">Experimental</span></summary>
    <p class="mb-3 text-xs leading-5 text-slate-600">Add a feeling, energy level or an optional period note. Each sticker saves its words in your private diary. Pick again to remove.</p>
    <For each={["Mood", "Energy", "Period"]}>{group => <details class="mb-2 rounded-xl border border-white bg-white/70 p-2" open={group === "Mood"}>
      <summary class="min-h-11 cursor-pointer px-2 py-3 text-xs font-semibold text-slate-700">{group === "Period" ? "Period · optional personal notes" : group}</summary>
      <div class="flex flex-wrap gap-2 p-1"><For each={diaryDetails.filter(detail => detail.group === group)}>{detail => <button type="button" aria-pressed={props.selected.includes(detail.key)} class="min-h-11 rounded-full outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-800" style={{ "box-shadow": props.selected.includes(detail.key) ? "0 0 0 2px #6d28d9" : "none" }} onClick={() => props.onChange(props.selected.includes(detail.key) ? props.selected.filter(key => key !== detail.key) : [...props.selected, detail.key])}><DiarySticker name={detail.key} /></button>}</For></div>
    </details>}</For>
  </details>;
}
