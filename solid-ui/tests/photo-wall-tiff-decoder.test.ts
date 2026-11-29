import assert from "node:assert/strict";
import test from "node:test";
import UTIF from "utif";
import { decodePhotoWallTiff } from "../src/lib/photoWallTiffDecoder.ts";

function littleEndianTiffWithPages(pageCount: number): ArrayBuffer {
  const bytes = new Uint8Array(8 + pageCount * 6);
  bytes.set([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]);
  for (let index = 0; index < pageCount; index += 1) {
    const offset = 8 + index * 6;
    bytes[offset] = 0;
    bytes[offset + 1] = 0;
    const nextOffset = index === pageCount - 1 ? 0 : offset + 6;
    bytes.set([nextOffset & 0xff, (nextOffset >> 8) & 0xff, (nextOffset >> 16) & 0xff, (nextOffset >> 24) & 0xff], offset + 2);
  }
  return bytes.buffer;
}

function littleEndianTiffWithDimensions(width: number, height: number): ArrayBuffer {
  const bytes = new Uint8Array(38);
  bytes.set([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x02, 0x00]);
  bytes.set([0x00, 0x01, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, width & 0xff, (width >> 8) & 0xff, (width >> 16) & 0xff, (width >> 24) & 0xff], 10);
  bytes.set([0x01, 0x01, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, height & 0xff, (height >> 8) & 0xff, (height >> 16) & 0xff, (height >> 24) & 0xff], 22);
  return bytes.buffer;
}

test("Photo Wall TIFF decoder produces one bounded RGBA still", () => {
  const fixture = UTIF.encodeImage(new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]), 2, 1);
  const decoded = decodePhotoWallTiff(fixture);
  assert.deepEqual({ width: decoded.width, height: decoded.height }, { width: 2, height: 1 });
  assert.deepEqual([...decoded.rgba], [255, 0, 0, 255, 0, 255, 0, 255]);
});

test("Photo Wall TIFF decoder rejects multi-page and oversized declarations before pixel decode", () => {
  assert.throws(() => decodePhotoWallTiff(littleEndianTiffWithPages(2)), /multiple pages/);
  assert.throws(() => decodePhotoWallTiff(littleEndianTiffWithDimensions(6_000, 5_000)), /24 MP conversion limit/);
});

test("Photo Wall TIFF decoder rejects malformed container directories before UTIF runs", () => {
  const truncatedDirectory = new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0xff, 0xff]);
  const bigTiff = new Uint8Array([0x49, 0x49, 0x2b, 0x00, 0x08, 0x00, 0x00, 0x00]);
  const subimage = new Uint8Array(26);
  subimage.set([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00]);
  subimage.set([0x4a, 0x01, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00], 10);

  assert.throws(() => decodePhotoWallTiff(truncatedDirectory.buffer), /truncated image directory/);
  assert.throws(() => decodePhotoWallTiff(bigTiff.buffer), /conventional TIFF container/);
  assert.throws(() => decodePhotoWallTiff(subimage.buffer), /subimages/);

  const dng = new Uint8Array(26);
  dng.set([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00]);
  dng.set([0x12, 0xc6, 0x01, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x04, 0x00, 0x00], 10);
  assert.throws(() => decodePhotoWallTiff(dng.buffer), /DNG camera raw data/);
});

test("Photo Wall TIFF decoder fails closed for a malformed-header and dimension corpus", () => {
  const malformedHeaders = [
    new Uint8Array(),
    new Uint8Array([0x49, 0x49, 0x2a]),
    new Uint8Array([0x58, 0x58, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]),
    new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0x00, 0x00, 0x00, 0x00]),
    new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0xff, 0xff, 0xff, 0xff]),
  ];
  for (let length = 8; length <= 24; length += 1) {
    const truncated = new Uint8Array(length);
    truncated.set([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]);
    truncated[8] = 0xff;
    if (length > 9) truncated[9] = 0xff;
    malformedHeaders.push(truncated);
  }

  for (const header of malformedHeaders) {
    assert.throws(() => decodePhotoWallTiff(header.buffer));
  }
  for (const [width, height] of [[24_000_001, 1], [1, 24_000_001], [0xffff_ffff, 1], [6_001, 4_000]]) {
    assert.throws(() => decodePhotoWallTiff(littleEndianTiffWithDimensions(width, height)), /24 MP conversion limit/);
  }
});
