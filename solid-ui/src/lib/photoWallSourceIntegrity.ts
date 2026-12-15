import { photoWallSourceAccepted, photoWallSourceCapability, photoWallSourceFallback } from "./photoWallFormatCapabilities";

export const MAX_PHOTO_WALL_SOURCE_BYTES = 50_000_000;
export const MAX_PHOTO_WALL_SOURCE_PIXELS = 64_000_000;

type PhotoWallSourceFile = Pick<File, "name" | "size" | "slice" | "type">;

function bytesMatch(bytes: Uint8Array, offset: number, expected: readonly number[]): boolean {
  return expected.every((value, index) => bytes[offset + index] === value);
}

function fourCc(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(...bytes.slice(offset, offset + 4));
}

function isAvif(bytes: Uint8Array): boolean {
  if (bytes.length < 16 || fourCc(bytes, 4) !== "ftyp") return false;
  const ftypSize = (bytes[0] << 24) + (bytes[1] << 16) + (bytes[2] << 8) + bytes[3];
  if (ftypSize < 16 || ftypSize > bytes.length) return false;
  for (let offset = 8; offset + 4 <= ftypSize; offset += 4) {
    const brand = fourCc(bytes, offset);
    if (brand === "avif" || brand === "avis") return true;
  }
  return false;
}

function signatureMatches(mimeType: string, bytes: Uint8Array): boolean {
  switch (mimeType) {
    case "image/jpeg":
      return bytesMatch(bytes, 0, [0xff, 0xd8, 0xff]);
    case "image/png":
      return bytesMatch(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/webp":
      return bytesMatch(bytes, 0, [0x52, 0x49, 0x46, 0x46]) && fourCc(bytes, 8) === "WEBP";
    case "image/avif":
      return isAvif(bytes);
    case "image/heic":
    case "image/heif":
      return bytes.length >= 16 && fourCc(bytes, 4) === "ftyp" && ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(fourCc(bytes, 8));
    case "image/tiff":
      return bytesMatch(bytes, 0, [0x49, 0x49, 0x2a, 0x00]) || bytesMatch(bytes, 0, [0x4d, 0x4d, 0x00, 0x2a]);
    default:
      return false;
  }
}

/**
 * Cheap local gate before a worker asks the browser to decode a source image.
 * Server validation of the prepared WebP remains authoritative.
 */
export async function photoWallSourcePreflightError(file: PhotoWallSourceFile): Promise<string | null> {
  if (!photoWallSourceAccepted(file)) {
    const capability = photoWallSourceCapability(file);
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if ((capability?.admission === "browser_direct" || capability?.admission === "worker_conversion")
      && capability.mimeTypes.includes(file.type.toLowerCase())
      && !capability.extensions.includes(extension)) {
      return `The .${extension || "(missing)"} filename extension does not match this ${capability.label} source. Rename it with a matching extension or export a new image before adding it.`;
    }
    return photoWallSourceFallback(file);
  }
  if (!Number.isFinite(file.size) || file.size <= 0) return "This image is empty. Choose a JPEG, PNG, WebP, AVIF or TIFF photo with image data.";
  if (file.size > MAX_PHOTO_WALL_SOURCE_BYTES) return "This source is larger than 50 MB. Export a smaller JPEG, PNG, WebP, AVIF or TIFF before adding it.";
  try {
    const header = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
    if (signatureMatches(file.type.toLowerCase(), header)) return null;
  } catch {
    // A failed local read must not continue into a browser decoder.
  }
  return "This file's contents do not match its declared image format. Export a new JPEG, PNG, WebP, AVIF or TIFF before adding it.";
}
