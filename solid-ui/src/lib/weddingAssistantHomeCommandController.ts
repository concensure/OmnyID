import {
  consumeWeddingAssistantWorkspaceCommand,
} from "@/lib/weddingAssistantWorkspaceCommandState";
import type { WeddingHomeSectionId } from "@/lib/weddingHomeSectionPolicyState";

export type WeddingAssistantHomeCommandControllerInput = {
  active: boolean;
  sectionIds: readonly WeddingHomeSectionId[];
  moveSection: (id: WeddingHomeSectionId, targetIndex: number) => void;
  showControls: (id: WeddingHomeSectionId) => void;
  setNotice: (notice: string) => void;
};

function focusSection(id: WeddingHomeSectionId, showControls: (id: WeddingHomeSectionId) => void, openPhotoPicker = false) {
  window.setTimeout(() => {
    const element = document.querySelector<HTMLElement>(`[data-wedding-home-section="${id}"]`);
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
    element?.focus({ preventScroll: true });
    showControls(id);
    if (openPhotoPicker) window.dispatchEvent(new CustomEvent("omnyid:wedding-add-photo"));
  }, 0);
}

export function applyStagedWeddingAssistantHomeCommand(input: WeddingAssistantHomeCommandControllerInput): boolean {
  if (!input.active) return false;
  const envelope = consumeWeddingAssistantWorkspaceCommand("home", ["focus_home_card", "reorder_home_card", "add_home_photo"]);
  if (!envelope) return false;
  const command = envelope.command;
  if (command.kind === "add_home_photo") {
    focusSection("photos", input.showControls, true);
    input.setNotice("Choose the photo to add to Today. Nothing was uploaded before you selected a file.");
    return true;
  }
  if (command.kind === "focus_home_card") {
    focusSection(command.sectionId, input.showControls);
    input.setNotice("Sprout opened the requested Today card.");
    return true;
  }
  if (command.kind !== "reorder_home_card") return false;
  const currentIndex = input.sectionIds.indexOf(command.sectionId);
  if (currentIndex < 0) {
    input.setNotice("That Today card is not available for this wedding yet.");
    return true;
  }
  let targetIndex = command.placement === "first" ? 0 : command.placement === "last" ? input.sectionIds.length - 1 : -1;
  if (command.relativeTo) {
    const relativeIndex = input.sectionIds.indexOf(command.relativeTo);
    if (relativeIndex >= 0) targetIndex = command.placement === "after" ? relativeIndex + 1 : relativeIndex;
  }
  targetIndex = Math.max(0, Math.min(input.sectionIds.length - 1, targetIndex));
  input.moveSection(command.sectionId, targetIndex);
  focusSection(command.sectionId, input.showControls);
  input.setNotice("Today card order updated for this signed-in account.");
  return true;
}
