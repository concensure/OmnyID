export const MAX_PHOTO_WALL_ZOOM_BYTES = 10_000_000;
export const MAX_PHOTO_WALL_ZOOM_PIXELS = 24_000_000;

/** Bounds a caller's requested encoder budget to the server-enforced ceiling. */
export function boundedPhotoWallZoomTargetBytes(requestedBytes: number): number {
  return Math.min(MAX_PHOTO_WALL_ZOOM_BYTES, Math.max(1, Math.floor(requestedBytes)));
}

/** Never upscales; scales a decoded source to the active Photo Wall pixel cap. */
export function boundedPhotoWallZoomDimensions(width: number, height: number, additionalScale = 1) {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const pixels = safeWidth * safeHeight;
  const scale = Math.min(1, additionalScale, Math.sqrt(MAX_PHOTO_WALL_ZOOM_PIXELS / pixels));
  return {
    // Floor instead of round so a 24 MP boundary never escapes the cap by a
    // few pixels before the server independently verifies decoded dimensions.
    width: Math.max(1, Math.floor(safeWidth * scale)),
    height: Math.max(1, Math.floor(safeHeight * scale)),
  };
}
