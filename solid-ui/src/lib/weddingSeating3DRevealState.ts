import type { WeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";

export type WeddingSeating3DRevealState = {
  roomReady: boolean;
  tableCount: number;
  seatedGuestCount: number;
  unseatedGuestCount: number;
  areaCount: number;
  summary: string;
  launchHint: string;
};

function plural(count: number, singular: string, pluralLabel = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

/**
 * Presentation-only copy for the private 3D entry point. Its input is the
 * narrow 2D-to-3D projection, so this cannot accidentally become a second
 * guest store or an alternate optimisation result.
 */
export function buildWeddingSeating3DRevealState(
  projection: WeddingSeating3DProjection,
): WeddingSeating3DRevealState {
  const tableCount = projection.tables.length;
  const seatedGuestCount = projection.placedGuestCount;
  const unseatedGuestCount = Math.max(0, projection.knownGuestCount - seatedGuestCount);
  const areaCount = projection.danceFloors.length;
  const roomReady = tableCount > 0;
  return {
    roomReady,
    tableCount,
    seatedGuestCount,
    unseatedGuestCount,
    areaCount,
    summary: [
      plural(tableCount, "table"),
      plural(seatedGuestCount, "seated guest"),
      plural(unseatedGuestCount, "unseated guest"),
      plural(areaCount, "planned area"),
    ].join(" · "),
    launchHint: roomReady
      ? "Opens a private, read-only miniature of this current room."
      : "Add a table to the room before revealing it in 3D.",
  };
}
