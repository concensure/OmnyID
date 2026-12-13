import { createEffect, createSignal, onCleanup, onMount, Show } from "solid-js";
import { projectWeddingRsvpInvitationSite, type WeddingRsvpInvitationSiteState } from "@/lib/weddingRsvpInvitationSiteState";
import { renderInvitation } from "../../../wedding/assets/js/invitation-render-core.js";
import invitationCss from "../../../wedding/assets/css/invitation.css?raw";

// Shadow DOM isolates the existing public styles from the planner without an iframe
// or any change to production's frame/content security policy.
const previewCss = invitationCss
  .replace(/:root((?:\[.*?\])+)/g, ":host($1)")
  .replaceAll(":root", ":host")
  .replace(/\bhtml\b/g, ":host")
  .replace(/\bbody\s*\{/g, ".invitation-body {")
  .replace(/(\d+(?:\.\d+)?)vw\b/g, "$1cqw");

export function WeddingRsvpInvitationPreview(props: { site: WeddingRsvpInvitationSiteState; label?: string }) {
  const [width, setWidth] = createSignal<"phone" | "desktop">("phone");
  const [mounted, setMounted] = createSignal(false);
  let host!: HTMLDivElement;
  let body: HTMLElement;
  let dispose = () => {};
  const projection = () => projectWeddingRsvpInvitationSite(props.site, "preview");
  onMount(() => {
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = previewCss + "\n:host { display:block; container-type:inline-size; } .invitation-body { padding:1px 0; overflow-wrap:anywhere; } .button { margin-right:.4rem; }";
    body = document.createElement("div"); body.className = "invitation-body";
    shadow.append(style, body); setMounted(true);
  });
  createEffect(() => {
    if (!mounted()) return;
    const result = projection(); dispose();
    if (!result.projection) { body.replaceChildren(); return; }
    const content = document.createElement("main");
    const footer = document.createElement("footer"); footer.className = "omnyid-footer";
    const mark = document.createElement("img"); mark.src = "/wedding/assets/logo/omnyid-logo.png"; mark.alt = "OmnyID Wedding";
    const text = document.createElement("p"); text.textContent = "Made with OmnyID Weddings · Privacy";
    footer.append(mark, text); body.replaceChildren(content, footer);
    dispose = renderInvitation(content, result.projection, { preview: true, themeRoot: host });
  });
  onCleanup(() => dispose());
  return <section class="mt-3 min-w-0" aria-label={props.label ?? "Invitation design preview"}>
    <div class="mb-2 flex flex-wrap items-center gap-2"><span class="text-xs font-semibold">Preview size</span><button type="button" aria-pressed={width() === "phone"} class="min-h-11 rounded-lg border px-3 text-sm aria-pressed:bg-teal-100" onClick={() => setWidth("phone")}>Phone</button><button type="button" aria-pressed={width() === "desktop"} class="min-h-11 rounded-lg border px-3 text-sm aria-pressed:bg-teal-100" onClick={() => setWidth("desktop")}>Desktop</button></div>
    <p class="mb-2 text-xs text-slate-600">Read-only preview. Links and replies are inactive. {width() === "desktop" ? "Desktop layout fits the available space." : "Phone layout is up to 390 pixels wide."}</p>
    <Show when={projection().errors.length}><p role="status" class="my-2 text-sm text-rose-800">{projection().errors.join(" ")}</p></Show>
    <div class="max-h-[680px] overflow-auto rounded-xl border border-slate-300 bg-stone-100 p-1" tabindex="0" aria-label="Scrollable invitation preview">
      <div ref={host} data-testid="invitation-preview" class="mx-auto max-w-full" style={{ width: width() === "phone" ? "390px" : "100%" }} />
    </div>
  </section>;
}
