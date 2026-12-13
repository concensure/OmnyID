import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";

const TITLE_BY_MENU: Record<WeddingWorkspaceMenuId, string> = {
  home: "Your wedding",
  response_queue: "Live vendor search",
  budget: "Budget",
  timeline: "Timeline",
  people: "Guests",
  plan: "Plan",
  tasks: "Tasks",
  vision: "Vision",
  documents: "Documents",
  guests: "Guests",
  inspiration: "Inspiration",
  rsvp: "RSVP",
  registry: "Gift registry",
  memories: "Memories",
  seating: "Seating",
  helpers: "Who is helping",
  advanced: "Setup checks",
};

export function weddingMobilePageTitle(menu: WeddingWorkspaceMenuId): string {
  return TITLE_BY_MENU[menu];
}
