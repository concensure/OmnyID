import { For, createSignal, onCleanup, onMount } from "solid-js";
import { WeddingDashboardIcon } from "@/components/WeddingDashboardIcons";
import { WeddingMobileMoreSheet } from "@/components/WeddingMobileMoreSheet";
import { WEDDING_MOBILE_TABS, weddingMobileTabForMenu } from "@/lib/weddingMobileTabState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export function WeddingMobileTabBar(props: {
  activeMenu: WeddingWorkspaceMenuId;
  onSelectMenu: (menu: WeddingWorkspaceMenuId) => void;
  contentContainer?: () => HTMLElement | undefined;
}) {
  let navigation: HTMLElement | undefined;
  const [moreOpen, setMoreOpen] = createSignal(false);
  const [keyboardOpen, setKeyboardOpen] = createSignal(false);

  onMount(() => {
    const content = props.contentContainer?.() ?? document;
    const viewport = window.visualViewport;
    const initialHeight = viewport?.height ?? window.innerHeight;
    const isTextControl = (target: EventTarget | null) => target instanceof HTMLElement
      && Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
    const focusIn = (event: Event) => isTextControl(event.target) && setKeyboardOpen(true);
    const focusOut = () => queueMicrotask(() => setKeyboardOpen(isTextControl(document.activeElement)));
    const resize = () => setKeyboardOpen((viewport?.height ?? window.innerHeight) < initialHeight - 150);
    const publishNavigationHeight = () => {
      const height = navigation?.getBoundingClientRect().height;
      if (height) document.documentElement.style.setProperty("--wedding-mobile-tab-height", `${Math.ceil(height)}px`);
    };
    const navigationObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(publishNavigationHeight)
      : null;
    content.addEventListener("focusin", focusIn);
    content.addEventListener("focusout", focusOut);
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("resize", publishNavigationHeight);
    if (navigation) navigationObserver?.observe(navigation);
    requestAnimationFrame(publishNavigationHeight);
    onCleanup(() => {
      content.removeEventListener("focusin", focusIn);
      content.removeEventListener("focusout", focusOut);
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("resize", publishNavigationHeight);
      navigationObserver?.disconnect();
      document.documentElement.style.removeProperty("--wedding-mobile-tab-height");
    });
  });

  const select = (menu: WeddingWorkspaceMenuId | null) => {
    if (menu) props.onSelectMenu(menu);
    else setMoreOpen(true);
  };

  return (
    <>
      <nav
        ref={navigation}
        data-wedding-mobile-tab-bar
        aria-label="Wedding planner"
        class={`fixed inset-x-0 bottom-0 z-30 min-h-[calc(3rem+env(safe-area-inset-bottom))] border-t border-wedding-border bg-wedding-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl transition-transform sm:hidden ${keyboardOpen() ? "translate-y-full pointer-events-none" : "translate-y-0"}`}
      >
        <div class="grid h-full grid-cols-5" role="tablist" aria-label="Wedding planner sections">
          <For each={WEDDING_MOBILE_TABS}>{(tab) => {
            const active = () => weddingMobileTabForMenu(props.activeMenu) === tab.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active()}
                aria-current={active() ? "page" : undefined}
                class={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-0 text-[0.65rem] font-medium leading-tight active:bg-wedding-slate ${active() ? "text-wedding-primary" : "text-wedding-ink/65"}`}
                onClick={() => select(tab.menu)}
              >
                <WeddingDashboardIcon id={tab.icon} class="h-[1.2rem] w-[1.2rem]" />
                <span class="truncate">{tab.label}</span>
              </button>
            );
          }}</For>
        </div>
      </nav>
      <WeddingMobileMoreSheet
        open={moreOpen()}
        onClose={() => setMoreOpen(false)}
        onSelectMenu={props.onSelectMenu}
      />
    </>
  );
}
