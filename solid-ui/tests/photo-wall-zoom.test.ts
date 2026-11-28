import assert from "node:assert/strict";
import test from "node:test";

import { boundedPhotoWallZoomDimensions, boundedPhotoWallZoomTargetBytes, MAX_PHOTO_WALL_ZOOM_BYTES, MAX_PHOTO_WALL_ZOOM_PIXELS } from "../src/lib/photoWallZoom.ts";

test("Photo Wall zoom target never exceeds the 10 MB server ceiling", () => {
  assert.equal(boundedPhotoWallZoomTargetBytes(20_000_000), MAX_PHOTO_WALL_ZOOM_BYTES);
  assert.equal(boundedPhotoWallZoomTargetBytes(10_000_000.9), MAX_PHOTO_WALL_ZOOM_BYTES);
  assert.equal(boundedPhotoWallZoomTargetBytes(0), 1);
});

test("Photo Wall zoom dimensions preserve 12 MP sources without upscaling", () => {
  assert.deepEqual(boundedPhotoWallZoomDimensions(4000, 3000), { width: 4000, height: 3000 });
});

for (const [label, width, height] of [["30 MP", 6000, 5000], ["60 MP", 10000, 6000]] as const) {
  test(`Photo Wall zoom dimensions cap ${label} sources at 24 MP`, () => {
    const result = boundedPhotoWallZoomDimensions(width, height);
    assert.ok(result.width * result.height <= MAX_PHOTO_WALL_ZOOM_PIXELS);
    assert.ok(result.width <= width && result.height <= height);
  });
}
