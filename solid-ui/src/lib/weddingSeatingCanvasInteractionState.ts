import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type { WeddingSeatingFloorFeature, WeddingSeatingOptimizationAssignment, WeddingSeatingTableLayout, WeddingSeatingVenueContext, WeddingSeatingVenuePlan } from "@/lib/weddingSeatingOptimizationState";

export type SeatingCanvasSnapshot = { tables: WeddingSeatingCanvasTable[]; floorFeatures: WeddingSeatingFloorFeature[]; assignments: WeddingSeatingOptimizationAssignment[]; venuePlan: WeddingSeatingVenuePlan | null; venueContext: WeddingSeatingVenueContext | null };
export type DraftFlightChip = { personId: string; label: string; from: { x: number; y: number }; to: { x: number; y: number }; delayMs: number };

export function draggedWeddingSeatingGuestIds(event: DragEvent, activeIds: readonly string[], dragType: string): string[] {
  if (activeIds.length > 0) return [...activeIds];
  const encoded = event.dataTransfer?.getData(dragType);
  if (encoded) try {
    const parsed = JSON.parse(encoded);
    if (Array.isArray(parsed)) return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
  } catch { /* use interoperable text payload */ }
  return (event.dataTransfer?.getData("text/plain") ?? "").split(",").filter(Boolean);
}

export function weddingSeatingTableBodyClass(shape: WeddingSeatingTableLayout["shape"]): string {
  if (shape === "oval") return "h-28 w-52 rounded-full";
  if (shape === "ceremony_row") return "h-8 w-72 rounded border-dashed";
  if (shape === "head") return "h-20 w-72 rounded-xl";
  if (shape === "rectangle") return "h-28 w-52 rounded-2xl";
  if (shape === "sweetheart") return "h-16 w-40 rounded-xl";
  if (shape === "square") return "h-40 w-40 rounded-2xl";
  return "h-40 w-40 rounded-full";
}
