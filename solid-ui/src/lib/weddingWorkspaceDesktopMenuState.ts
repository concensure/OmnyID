// @locs-version: 1.0
import type { IconId } from "@/components/RailIcons";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

export type WeddingWorkspaceDesktopMenuItem = {
  id: WeddingWorkspaceMenuId;
  icon: IconId;
  label: string;
  title: string;
  className: string;
  activeClassName: string;
};

export const WEDDING_WORKSPACE_PRIMARY_MENU_ITEMS: readonly WeddingWorkspaceDesktopMenuItem[] = [
  {
    id: "home", icon: "home", label: "Today",
    title: "Main decision queue, budget remaining, days left, and wedding documents.",
    className: "border-pink-100 bg-pink-50/80 text-pink-950 hover:border-pink-200",
    activeClassName: "border-pink-300 bg-pink-100 text-pink-950",
  },
  {
    id: "people", icon: "contacts", label: "Guests",
    title: "Guests, RSVPs, seating, and family decisions.",
    className: "border-amber-100 bg-amber-50/80 text-amber-950 hover:border-amber-200",
    activeClassName: "border-amber-300 bg-amber-100 text-amber-950",
  },
  {
    id: "rsvp", icon: "rsvp", label: "RSVP",
    title: "Set up, preview and edit the guest RSVP invitation website.",
    className: "border-teal-100 bg-teal-50/80 text-teal-950 hover:border-teal-200",
    activeClassName: "border-teal-300 bg-teal-100 text-teal-950",
  },
  {
    id: "plan", icon: "timeline", label: "Plan",
    title: "Follow-ups, timeline, sharing, and planning coordination.",
    className: "border-indigo-100 bg-indigo-50/80 text-indigo-950 hover:border-indigo-200",
    activeClassName: "border-indigo-300 bg-indigo-100 text-indigo-950",
  },
  {
    id: "budget", icon: "cost_dashboard", label: "Budget",
    title: "Track remaining budget, quotes, payments, and cost risks.",
    className: "border-emerald-100 bg-emerald-50/80 text-emerald-950 hover:border-emerald-200",
    activeClassName: "border-emerald-300 bg-emerald-100 text-emerald-950",
  },
  {
    id: "response_queue", icon: "response_queue", label: "Vendors",
    title: "Find, compare, contact, and review wedding vendors.",
    className: "border-cyan-100 bg-cyan-50/80 text-cyan-950 hover:border-cyan-200",
    activeClassName: "border-cyan-300 bg-cyan-100 text-cyan-950",
  },
  {
    id: "memories", icon: "photo", label: "Memories",
    title: "Keep a private, preview-quality Wedding Photo Wall.",
    className: "border-rose-200 bg-rose-50/80 text-rose-950 hover:border-rose-300",
    activeClassName: "border-rose-300 bg-rose-100 text-rose-950",
  },
];

export const WEDDING_WORKSPACE_MORE_MENU_ITEMS: readonly WeddingWorkspaceDesktopMenuItem[] = [
  {
    id: "registry", icon: "files", label: "Gift registry",
    title: "Gift wording and provider links on your invitation.",
    className: "border-rose-200 bg-rose-50 text-rose-950",
    activeClassName: "border-rose-300 bg-rose-100 text-rose-950",
  },
  {
    id: "documents", icon: "files", label: "Documents",
    title: "Open planning files, imports, exports, and wedding documents.",
    className: "border-slate-200 bg-slate-50/80 text-slate-800 hover:border-slate-300",
    activeClassName: "border-slate-400 bg-slate-100 text-slate-950",
  },
  {
    id: "advanced", icon: "tools", label: "Setup checks",
    title: "Connection and safety checks. Most couples can leave this closed.",
    className: "border-stone-200 bg-stone-50/80 text-stone-800 hover:border-stone-300",
    activeClassName: "border-stone-400 bg-stone-100 text-stone-950",
  },
];

export const WEDDING_WORKSPACE_MENU_ITEMS: readonly WeddingWorkspaceDesktopMenuItem[] = [
  ...WEDDING_WORKSPACE_PRIMARY_MENU_ITEMS,
  ...WEDDING_WORKSPACE_MORE_MENU_ITEMS,
];

const WEDDING_SETUP_CHECK_ADMIN_EMAILS = new Set(["concensure@gmail.com"]);

/** Setup diagnostics are an operator surface, not part of a couple's planner. */
export function weddingWorkspaceMenuItemsForEmail(email: string | null | undefined): readonly WeddingWorkspaceDesktopMenuItem[] {
  void email;
  return WEDDING_WORKSPACE_PRIMARY_MENU_ITEMS;
}

export function weddingWorkspaceMoreItemsForEmail(email: string | null | undefined): readonly WeddingWorkspaceDesktopMenuItem[] {
  const normalized = email?.trim().toLowerCase() ?? "";
  return WEDDING_SETUP_CHECK_ADMIN_EMAILS.has(normalized)
    ? WEDDING_WORKSPACE_MORE_MENU_ITEMS
    : WEDDING_WORKSPACE_MORE_MENU_ITEMS.filter((item) => item.id !== "advanced");
}

export function weddingMenuKeyDownStep(key: string, currentIndex: number, itemCount: number): number | null {
  if (key === "ArrowRight") return (currentIndex + 1) % itemCount;
  if (key === "ArrowLeft") return (currentIndex - 1 + itemCount) % itemCount;
  if (key === "Home") return 0;
  if (key === "End") return itemCount - 1;
  return null;
}
