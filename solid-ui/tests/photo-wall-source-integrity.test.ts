import assert from "node:assert/strict";
import test from "node:test";
import { MAX_PHOTO_WALL_SOURCE_BYTES, photoWallSourcePreflightError } from "../src/lib/photoWallSourceIntegrity.ts";

function source(name: string, type: string, bytes: number[], size = bytes.length) {
  const payload = new Uint8Array(bytes);
  return {
    name,
    type,
    size,
    slice(start?: number, end?: number) {
      return new Blob([payload.slice(start, end)]);
    },
  };
}

test("Photo Wall source preflight accepts matching direct image signatures", async () => {
  assert.equal(await photoWallSourcePreflightError(source("memory.jpg", "image/jpeg", [0xff, 0xd8, 0xff, 0xe0])), null);
  assert.equal(await photoWallSourcePreflightError(source("memory.png", "image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), null);
  assert.equal(await photoWallSourcePreflightError(source("memory.webp", "image/webp", [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), null);
  assert.equal(await photoWallSourcePreflightError(source("memory.avif", "image/avif", [0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0, 0, 0, 0, 0x61, 0x76, 0x69, 0x66])), null);
  assert.equal(await photoWallSourcePreflightError(source("scan.tiff", "image/tiff", [0x49, 0x49, 0x2a, 0x00])), null);
});

test("Photo Wall source preflight fails closed for spoofed, empty and oversized sources", async () => {
  assert.match(await photoWallSourcePreflightError(source("spoofed.jpg", "image/jpeg", [0x25, 0x50, 0x44, 0x46])), /contents do not match/);
  assert.match(await photoWallSourcePreflightError(source("spoofed.avif", "image/avif", [0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0, 0, 0, 0, 0x61, 0x76, 0x69, 0x66])), /contents do not match/);
  assert.match(await photoWallSourcePreflightError(source("truncated.avif", "image/avif", [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31, 0, 0, 0, 0, 0x61, 0x76, 0x69, 0x66])), /contents do not match/);
  assert.match(await photoWallSourcePreflightError(source("renamed.jpg", "image/tiff", [0x49, 0x49, 0x2a, 0x00])), /filename extension does not match this TIFF source/);
  assert.match(await photoWallSourcePreflightError(source("camera.dng", "image/tiff", [0x49, 0x49, 0x2a, 0x00])), /Export this file to JPEG or TIFF/);
  assert.match(await photoWallSourcePreflightError(source("empty.png", "image/png", [])), /empty/);
  assert.match(await photoWallSourcePreflightError(source("large.png", "image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], MAX_PHOTO_WALL_SOURCE_BYTES + 1)), /larger than 50 MB/);
});
