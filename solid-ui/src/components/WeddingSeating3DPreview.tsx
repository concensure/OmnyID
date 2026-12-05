import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";

import {
  weddingSeating3DEffectAvailable,
  type WeddingSeating3DEffect,
} from "@/lib/weddingSeating3DEffectState";
import type { WeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";
import { buildWeddingSeating3DRevealState } from "@/lib/weddingSeating3DRevealState";
import {
  weddingSeating3DConstellationsEnabled,
  weddingSeating3DRippleEnabled,
} from "@/lib/weddingSeating3DPreviewFlagState";
import {
  createWeddingSeating3DRenderer,
  type WeddingSeating3DRenderer,
} from "@/lib/weddingSeating3DRenderer";

type Selection = { kind: "guest" | "table" | "dance_floor"; id: string; label: string };
type PreviewStatus = "loading" | "ready" | "playing" | "stopped" | "complete" | "context_lost" | "unavailable";

export default function WeddingSeating3DPreview(props: {
  projection: WeddingSeating3DProjection;
  onBack: () => void;
}) {
  const prefersReducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  const [status, setStatus] = createSignal<PreviewStatus>("loading");
  const [effect, setEffect] = createSignal<WeddingSeating3DEffect>("miniature_reveal");
  const [namesVisible, setNamesVisible] = createSignal(true);
  const [motionEnabled, setMotionEnabled] = createSignal(!prefersReducedMotion);
  const [loopEnabled, setLoopEnabled] = createSignal(false);
  const [selected, setSelected] = createSignal<Selection | null>(null);
  const [notice, setNotice] = createSignal("Loading the private 3D preview.");
  const constellationsEnabled = weddingSeating3DConstellationsEnabled(import.meta.env);
  const rippleEnabled = weddingSeating3DRippleEnabled(import.meta.env);
  let host: HTMLDivElement | undefined;
  let backButton: HTMLButtonElement | undefined;
  let renderer: WeddingSeating3DRenderer | null = null;
  let disposed = false;
  let lastFingerprint = "";

  const activeEffectAvailable = createMemo(() => weddingSeating3DEffectAvailable(props.projection, effect()));
  const revealState = createMemo(() => buildWeddingSeating3DRevealState(props.projection));
  const selectedGuestHasConnections = createMemo(() => {
    const selection = selected();
    if (selection?.kind !== "guest") return true;
    return props.projection.constellationEdges.some((edge) => edge.fromGuestId === selection.id || edge.toGuestId === selection.id);
  });
  const effectLabel = (value: WeddingSeating3DEffect) => value === "miniature_reveal"
    ? "Miniature Reveal"
    : value === "guest_constellations"
      ? "Guest Constellations"
      : "Dance Floor Ripple";

  function handleRendererStatus(next: Exclude<PreviewStatus, "loading" | "unavailable">): void {
    setStatus(next);
    if (next === "context_lost") setNotice("The 3D view stopped because the graphics context was lost. Your 2D seating plan is unchanged.");
    else if (next === "playing") setNotice(`${effectLabel(effect())} is playing.`);
    else if (next === "complete") setNotice(`${effectLabel(effect())} is complete.`);
    else if (next === "stopped") setNotice("The effect stopped. The seating plan remains available.");
    else setNotice("Private 3D seating preview ready. Nothing is sent or saved from this view.");
  }

  function play(): void {
    if (!renderer || !activeEffectAvailable()) return;
    renderer.play(effect(), { reducedMotion: !motionEnabled() || prefersReducedMotion, loop: loopEnabled() });
  }

  function stop(): void {
    renderer?.stop();
  }

  function resetCamera(mode: "overhead" | "diorama" = "diorama"): void {
    renderer?.resetCamera(mode);
    setNotice(mode === "overhead" ? "Fixed overhead camera selected." : "Fixed diorama camera selected.");
  }

  function selectValue(selection: Selection | null): void {
    setSelected(selection);
    renderer?.selectGuest(selection?.kind === "guest" ? selection.id : null);
  }

  onMount(() => {
    backButton?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      renderer?.stop();
      props.onBack();
    };
    globalThis.addEventListener("keydown", escape);
    onCleanup(() => globalThis.removeEventListener("keydown", escape));
    void (async () => {
      if (!host) return;
      try {
        const THREE = await import("three");
        if (disposed || !host) return;
        renderer = createWeddingSeating3DRenderer({
          THREE,
          host,
          projection: props.projection,
          onSelect: selectValue,
          onStatus: handleRendererStatus,
        });
        lastFingerprint = props.projection.fingerprint;
      } catch {
        if (disposed) return;
        setStatus("unavailable");
        setNotice("This device could not open the 3D view. Your 2D seating plan is still available and unchanged.");
      }
    })();
  });

  createEffect(() => {
    const fingerprint = props.projection.fingerprint;
    if (!renderer || !lastFingerprint || lastFingerprint === fingerprint) return;
    renderer.stop();
    renderer.rebuild(props.projection);
    lastFingerprint = fingerprint;
    setNotice("A newer seating revision arrived. The effect stopped and the private preview was rebuilt.");
  });

  onCleanup(() => {
    disposed = true;
    renderer?.dispose();
    renderer = null;
  });

  return <section class="rounded-xl border border-wedding-border bg-wedding-card p-3" aria-labelledby="wedding-3d-preview-title">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-wedding-primary">Private · read only</p>
        <h3 id="wedding-3d-preview-title" class="mt-1 text-base font-bold text-wedding-ink">Your room, revealed in 3D</h3>
        <p class="mt-1 text-xs leading-5 text-wedding-ink">{revealState().summary}</p>
        <p class="mt-1 text-xs leading-5 text-wedding-ink/65">This view uses the current local room. It cannot move guests, save changes or contact anyone.</p>
      </div>
      <button ref={backButton} type="button" class="min-h-11 rounded-lg border border-wedding-border bg-white px-4 text-sm font-semibold" onClick={props.onBack}>Back to seating plan</button>
    </div>

    <p class="mt-2 rounded-lg bg-wedding-page px-3 py-2 text-xs text-wedding-ink/75" role="status" aria-live="polite">{notice()}</p>
    <Show when={status() !== "unavailable"} fallback={<div class="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p class="font-semibold">3D preview unavailable</p>
      <p class="mt-1">Use Back to seating plan to continue editing in 2D. No seating data was changed.</p>
    </div>}>
      <div class="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <div ref={host} class="h-[24rem] min-h-72 overflow-hidden rounded-xl border border-wedding-border bg-[#f7f3ea] sm:h-[34rem]" />
          <div class="mt-2 flex flex-wrap gap-2" aria-label="Fixed camera controls">
            <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={() => resetCamera("overhead")}>Fixed overhead</button>
            <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={() => resetCamera("diorama")}>Fixed diorama</button>
            <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={() => resetCamera()}>Reset camera</button>
          </div>
        </div>

        <aside class="min-w-0">
          <details class="rounded-xl border border-wedding-border bg-wedding-page p-3" open>
            <summary class="cursor-pointer text-sm font-semibold text-wedding-ink">Effects and display</summary>
            <div class="mt-3 grid gap-2">
              <label class="text-xs font-semibold text-wedding-ink" for="wedding-3d-effect">Effect</label>
              <select id="wedding-3d-effect" value={effect()} onChange={(event) => { stop(); setEffect(event.currentTarget.value as WeddingSeating3DEffect); }} class="min-h-11 rounded-lg border border-wedding-border bg-white px-3 text-sm">
                <option value="miniature_reveal">Miniature Reveal</option>
                <Show when={constellationsEnabled}><option value="guest_constellations">Guest Constellations</option></Show>
                <Show when={rippleEnabled}><option value="dance_floor_ripple">Dance Floor Ripple</option></Show>
              </select>
              <Show when={!activeEffectAvailable()}><p class="rounded-lg bg-amber-50 p-2 text-xs text-amber-950">{effect() === "guest_constellations" ? "No shared saved guest groups are available for this plan." : effect() === "dance_floor_ripple" ? "Add a dance floor in the 2D plan before using this effect." : "Assign at least one guest to a chair first."}</p></Show>
              <Show when={effect() === "guest_constellations" && selected()?.kind === "guest" && !selectedGuestHasConnections()}><p class="rounded-lg bg-wedding-page p-2 text-xs">This guest has no shared saved group in the current seating plan.</p></Show>
              <div class="flex flex-wrap gap-2">
                <button type="button" disabled={!activeEffectAvailable() || status() === "loading"} class="min-h-10 rounded-lg bg-wedding-primary px-3 text-xs font-semibold text-white disabled:opacity-45" onClick={play}>{status() === "complete" || status() === "stopped" ? "Reveal room again" : "Reveal room"}</button>
                <button type="button" disabled={status() !== "playing"} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold disabled:opacity-45" onClick={stop}>Stop</button>
              </div>
              <label class="flex min-h-10 items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={namesVisible()} onChange={(event) => setNamesVisible(event.currentTarget.checked)} /> Show names</label>
              <label class="flex min-h-10 items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={motionEnabled()} disabled={prefersReducedMotion} onChange={(event) => setMotionEnabled(event.currentTarget.checked)} /> Motion {prefersReducedMotion ? "off by device preference" : "enabled"}</label>
              <label class="flex min-h-10 items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={loopEnabled()} onChange={(event) => setLoopEnabled(event.currentTarget.checked)} /> Loop after I press Play</label>
            </div>
          </details>

          <Show when={selected()}>{(selection) => <div class="mt-3 rounded-xl border border-wedding-border bg-white p-3" aria-live="polite">
            <p class="text-[11px] font-bold uppercase tracking-wide text-wedding-ink">Selected {selection().kind.replace("_", " ")}</p>
            <p class="mt-1 text-sm font-semibold">{selection().label}</p>
          </div>}</Show>

          <details class="mt-3 rounded-xl border border-wedding-border bg-white p-3">
            <summary class="cursor-pointer text-sm font-semibold">Accessible seating list</summary>
            <div class="mt-2 max-h-72 overflow-auto">
              <For each={props.projection.tables}>{(table) => <section class="border-t border-wedding-border/60 py-2 first:border-0">
                <button type="button" class="min-h-10 w-full text-left text-xs font-bold" onClick={() => selectValue({ kind: "table", id: table.id, label: table.label })}>{table.label}</button>
                <ul class="grid gap-1">
                  <For each={table.seats.filter((seat) => seat.guest)}>{(seat) => <li>
                    <button type="button" class="min-h-9 w-full rounded-lg bg-wedding-page px-2 text-left text-xs" onClick={() => selectValue({ kind: "guest", id: seat.guest!.id, label: seat.guest!.label })}>
                      Chair {seat.ordinal}<Show when={namesVisible()}> · {seat.guest!.label}</Show>
                    </button>
                  </li>}</For>
                </ul>
              </section>}</For>
              <For each={props.projection.danceFloors}>{(floor) => <button type="button" class="mt-2 min-h-10 w-full rounded-lg bg-wedding-page px-2 text-left text-xs font-semibold" onClick={() => selectValue({ kind: "dance_floor", id: floor.id, label: floor.label })}>{floor.label}</button>}</For>
            </div>
          </details>
          <Show when={props.projection.unresolved.length > 0}><p class="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-950">{props.projection.unresolved.length} guest placement{props.projection.unresolved.length === 1 ? " is" : "s are"} omitted because a confirmed unique chair is missing.</p></Show>
        </aside>
      </div>
    </Show>
  </section>;
}
