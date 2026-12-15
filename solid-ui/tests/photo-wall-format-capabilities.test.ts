import assert from "node:assert/strict";
import test from "node:test";
import { PHOTO_WALL_DIRECT_IMAGE_ACCEPT, PHOTO_WALL_FORMAT_CAPABILITY_VERSION, PHOTO_WALL_SOURCE_IMAGE_ACCEPT, PHOTO_WALL_SOURCE_SUPPORT_TEXT, photoWallSourceAccepted, photoWallSourceCapability, photoWallSourceFallback } from "../src/lib/photoWallFormatCapabilities.ts";

test("Photo Wall format contract admits only current browser-direct sources", () => {
  assert.equal(PHOTO_WALL_FORMAT_CAPABILITY_VERSION, 1);
  assert.equal(PHOTO_WALL_DIRECT_IMAGE_ACCEPT, "image/jpeg,image/png,image/webp,image/avif");
  assert.equal(PHOTO_WALL_SOURCE_IMAGE_ACCEPT, "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,image/tiff");
  assert.match(PHOTO_WALL_SOURCE_SUPPORT_TEXT, /Add JPEG, PNG, WebP, AVIF, HEIC\/HEIF or TIFF/);
  assert.equal(photoWallSourceAccepted({ name: "memory.jpg", type: "image/jpeg" }), true);
  assert.equal(photoWallSourceAccepted({ name: "renamed.jpg", type: "application/pdf" }), false);
  assert.equal(photoWallSourceAccepted({ name: "renamed.jpg", type: "image/tiff" }), false);
  assert.equal(photoWallSourceAccepted({ name: "renamed.tiff", type: "image/jpeg" }), false);
  assert.equal(photoWallSourceAccepted({ name: "unknown.jpg", type: "" }), false);
  assert.equal(photoWallSourceAccepted({ name: "memory.heic", type: "image/heic" }), true);
  assert.equal(photoWallSourceAccepted({ name: "scan.tiff", type: "image/tiff" }), true);
  assert.equal(photoWallSourceAccepted({ name: "camera.dng", type: "image/tiff" }), false);
  assert.equal(photoWallSourceAccepted({ name: "camera.CR3", type: "" }), false);
  assert.equal(photoWallSourceAccepted({ name: "moment.gif", type: "image/gif" }), false);
});

test("Photo Wall format contract gives spoofed sources a useful recovery path", () => {
  assert.match(photoWallSourceFallback({ name: "renamed.jpg", type: "application/pdf" }), /Export a still JPEG/);
  assert.match(photoWallSourceFallback({ name: "unknown.jpg", type: "" }), /Choose a JPEG, PNG, WebP, AVIF, HEIC\/HEIF or TIFF/);
});

test("Photo Wall format contract gives a camera RAW export fallback", () => {
  assert.match(photoWallSourceCapability({ name: "camera.CR3", type: "" })?.fallback ?? "", /Export this file to JPEG or TIFF/);
  assert.match(photoWallSourceFallback({ name: "camera.CR3", type: "" }), /Export this file to JPEG or TIFF/);
});

test("Photo Wall format contract never silently flattens an animated source", () => {
  assert.match(photoWallSourceFallback({ name: "moment.gif", type: "image/gif" }), /does not discard animation automatically/);
  assert.match(photoWallSourceFallback({ name: "moment.apng", type: "image/apng" }), /Export the still frame you want/);
});
