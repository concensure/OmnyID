import UTIF from "utif";

export const MAX_PHOTO_WALL_TIFF_PIXELS = 24_000_000;

type TiffPage = Record<string, number | number[] | Uint8Array | undefined>;

function tagNumber(page: TiffPage, tag: string): number | null {
  const value = page[tag];
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "number" && Number.isSafeInteger(candidate) && candidate > 0 ? candidate : null;
}

/** Decode a single conventional TIFF page in the worker, before any canvas work. */
export function decodePhotoWallTiff(buffer: ArrayBuffer): { width: number; height: number; rgba: Uint8Array } {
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
