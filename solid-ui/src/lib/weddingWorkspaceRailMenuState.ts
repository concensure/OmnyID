import type { IconId } from "@/components/RailIcons";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";
import { WEDDING_WORKSPACE_PRIMARY_MENU_ITEMS } from "@/lib/weddingWorkspaceDesktopMenuState";

export type WeddingWorkspaceRailMenuItem = {
  menu: WeddingWorkspaceMenuId;
  label: string;
  icon: IconId;
};

// Keep the vertical rail and horizontal planner tabs in lockstep. In
// particular, Memories must remain a primary private-Wedding destination for
// couples and operators alike.
export const WEDDING_WORKSPACE_RAIL_MENU_ITEMS: readonly WeddingWorkspaceRailMenuItem[] =
  WEDDING_WORKSPACE_PRIMARY_MENU_ITEMS.map(({ id, label, icon }) => ({ menu: id, label, icon }));
