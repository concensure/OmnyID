import { createSignal, onCleanup, onMount, Show, type JSX } from "solid-js";
import { Portal } from "solid-js/web";
import WeddingMobileAppBar from "@/components/WeddingMobileAppBar";
import { WeddingMobileTabBar } from "@/components/WeddingMobileTabBar";
import { weddingMobilePageTitle } from "@/lib/weddingMobilePageState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export { weddingMobilePageTitle };

export function WeddingMobilePage(props: {
  title: string;
  subtitle?: string;
  appBarTrailing?: JSX.Element;
  back?: { label: string; onBack: () => void };
  activeMenu?: WeddingWorkspaceMenuId;
  onSelectMenu?: (menu: WeddingWorkspaceMenuId) => void;
  children: JSX.Element;
}) {
  let scrollRoot: HTMLDivElement | undefined;
  const [mobileViewport, setMobileViewport] = createSignal(
    typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches,
  );

  onMount(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setMobileViewport(query.matches);
    update();
    query.addEventListener("change", update);
    onCleanup(() => query.removeEventListener("change", update));
  });

  const page = () => (
    <div ref={scrollRoot} data-wedding-mobile-scroll-root class={`min-w-0 max-w-full bg-wedding-page ${mobileViewport() ? "fixed inset-0 z-20 h-[100dvh] w-full overflow-x-clip overflow-y-auto overscroll-x-none overscroll-y-contain" : "contents"}`}>
      <Show when={props.title || props.back || props.appBarTrailing}>
        <WeddingMobileAppBar
          title={props.title}
          back={props.back}
          trailing={props.appBarTrailing}
          scrollContainer={() => scrollRoot}
        />
      </Show>
      <Show when={props.activeMenu ?? props.title} keyed>{(_menu) => (
        <section class={`wedding-mobile-content wedding-mobile-tab-content min-w-0 max-w-full overflow-x-clip px-0 ${mobileViewport() && props.activeMenu === "home" && !props.title ? "h-full pb-0" : mobileViewport() ? "pb-[calc(var(--wedding-mobile-tab-height,calc(3rem+env(safe-area-inset-bottom)))+1rem)]" : "contents"}`}>
          <Show when={props.title || props.subtitle}>
            <div class="mb-4 mt-1 sm:hidden">
              <Show when={props.title}><h1 data-wedding-mobile-large-title class="break-words font-display text-wed-large font-semibold text-wedding-ink">{props.title}</h1></Show>
              <Show when={props.subtitle}>{(subtitle) => <p class="mt-1 text-wed-caption text-wedding-ink/70">{subtitle()}</p>}</Show>
            </div>
          </Show>
          {props.children}
        </section>
      )}</Show>
      <Show when={props.activeMenu && props.onSelectMenu}>
        <Portal><WeddingMobileTabBar
          activeMenu={props.activeMenu!}
          onSelectMenu={props.onSelectMenu!}
          contentContainer={() => scrollRoot}
        /></Portal>
      </Show>
    </div>
  );

  // The general workspace shell has its own desktop spacing and transformed
  // glass surfaces. On a phone those ancestors otherwise become the containing
  // block for a 100dvh wedding page, leaving an empty strip above it and
  // pushing its actions underneath the fixed wedding tab bar. Portalling the
  // mobile planner makes the viewport, rather than the desktop shell, its
  // sizing reference. Desktop keeps the existing in-flow layout.
  return (
    <Show when={mobileViewport()} fallback={page()}>
      <Portal>{page()}</Portal>
    </Show>
  );
}
