import UTIF from "utif";

export const MAX_PHOTO_WALL_TIFF_PIXELS = 24_000_000;
export const MAX_PHOTO_WALL_TIFF_SOURCE_BYTES = 50_000_000;
const TIFF_DNG_VERSION_TAG = 50706;

type TiffPage = Record<string, number | number[] | Uint8Array | undefined>;

function tagNumber(page: TiffPage, tag: string): number | null {
  const value = page[tag];
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "number" && Number.isSafeInteger(candidate) && candidate > 0 ? candidate : null;
}

function validateSingleClassicTiff(buffer: ArrayBuffer): void {
  if (buffer.byteLength > MAX_PHOTO_WALL_TIFF_SOURCE_BYTES) throw new Error("This TIFF is larger than 50 MB. Export a smaller image and try again.");
  if (buffer.byteLength < 8) throw new Error("This TIFF has an incomplete header.");

  const view = new DataView(buffer);
  const byteOrder = String.fromCharCode(view.getUint8(0), view.getUint8(1));
  if (byteOrder !== "II" && byteOrder !== "MM") throw new Error("This TIFF has an unsupported byte order.");
  const littleEndian = byteOrder === "II";
  if (view.getUint16(2, littleEndian) !== 42) throw new Error("This TIFF must use the conventional TIFF container.");

  const firstIfdOffset = view.getUint32(4, littleEndian);
  if (firstIfdOffset < 8 || firstIfdOffset > buffer.byteLength - 2) throw new Error("This TIFF has an invalid image directory.");
  const entryCount = view.getUint16(firstIfdOffset, littleEndian);
  const entriesEnd = firstIfdOffset + 2 + entryCount * 12;
  if (entriesEnd > buffer.byteLength - 4) throw new Error("This TIFF has a truncated image directory.");

  for (let entryOffset = firstIfdOffset + 2; entryOffset < entriesEnd; entryOffset += 12) {
    const tag = view.getUint16(entryOffset, littleEndian);
    if (tag === TIFF_DNG_VERSION_TAG) throw new Error("This TIFF declares DNG camera raw data. Export a JPEG or TIFF still image and try again.");
    if (tag === 330) throw new Error("This TIFF has subimages. Export one still image and try again.");
  }
  if (view.getUint32(entriesEnd, littleEndian) !== 0) throw new Error("This TIFF has multiple pages. Export one still image and try again.");
}

/** Decode a single conventional TIFF page in the worker, before any canvas work. */
export function decodePhotoWallTiff(buffer: ArrayBuffer): { width: number; height: number; rgba: Uint8Array } {
  validateSingleClassicTiff(buffer);
  const pages = UTIF.decode(buffer) as unknown as TiffPage[];
  if (pages.length !== 1) throw new Error("This TIFF has multiple pages. Export one still image and try again.");
  const page = pages[0];
  const width = tagNumber(page, "t256");
  const height = tagNumber(page, "t257");
  if (!width || !height) throw new Error("This TIFF does not declare safe image dimensions.");
  if (width * height > MAX_PHOTO_WALL_TIFF_PIXELS) throw new Error("This TIFF exceeds the 24 MP conversion limit. Export a smaller image and try again.");
  UTIF.decodeImage(buffer, page as never);
  const rgba = UTIF.toRGBA8(page as never);
  if (rgba.byteLength !== width * height * 4) throw new Error("This TIFF could not be decoded as one RGBA still image.");
  return { width, height, rgba };
}
