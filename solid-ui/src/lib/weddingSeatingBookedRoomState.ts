import type { WeddingArtifactInput } from "./weddingArtifactState";
import type { WeddingSeatingVenueContext } from "./weddingSeatingOptimizationState";

/** Only an explicitly booked, labelled room can become the default. Quotes alone are not bookings. */
export function weddingSeatingBookedRoom(artifacts: readonly WeddingArtifactInput[]): WeddingSeatingVenueContext | null {
  const candidates = artifacts.slice().sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  for (const artifact of candidates) {
    const text = artifact.bodyText ?? "";
    const field = (labels: string) => text.match(new RegExp(`^\\s*(?:[-*]\\s*)?(?:\\*\\*)?(?:${labels})(?:\\*\\*)?\\s*:\\s*(.+)$`, "im"))?.[1]?.replace(/\*\*/g, "").trim();
    if (!/^(booked|booking confirmed|confirmed)$/i.test(field("Booking status|Venue status") ?? "")) continue;
    const venueName = field("Venue|Venue name|Vendor");
    const roomName = field("Room|Room name|Booked room|Function room");
    if (!venueName || !roomName) continue;
    const rawDimensions = field("Room dimensions|Dimensions") ?? "";
    const dimensions = rawDimensions.match(/^(\d+(?:\.\d+)?)\s*(?:m|metres|meters|ft|feet)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(m|metres|meters|ft|feet)\b/i);
    const multiplier = dimensions && /ft|feet/i.test(dimensions[3]!) ? 0.3048 : 1;
    const width = dimensions ? Number(dimensions[1]) * multiplier : 0;
    const length = dimensions ? Number(dimensions[2]) * multiplier : 0;
    const capacity = Number(field("Room capacity|Seated capacity"));
    return { eventName: field("Event") || "Reception", locationName: `${venueName} — ${roomName}`,
      venueName, roomName, vendorId: null, arrangementName: field("Arrangement|Layout") || null,
      arrangementCapacity: capacity > 0 && capacity <= 100000 ? capacity : null,
      roomDimensionsMeters: width >= 0.5 && width <= 500 && length >= 0.5 && length <= 500 ? { width, length } : null,
    };
  }
  return null;
}
