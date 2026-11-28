import assert from "node:assert/strict";
import test from "node:test";
import UTIF from "utif";
import { decodePhotoWallTiff } from "../src/lib/photoWallTiffDecoder.ts";

test("Photo Wall TIFF decoder produces one bounded RGBA still", () => {
  const fixture = UTIF.encodeImage(new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]), 2, 1);
  const decoded = decodePhotoWallTiff(fixture);
  assert.deepEqual({ width: decoded.width, height: decoded.height }, { width: 2, height: 1 });
  assert.deepEqual([...decoded.rgba], [255, 0, 0, 255, 0, 255, 0, 255]);
});
