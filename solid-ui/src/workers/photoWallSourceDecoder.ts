import { photoWallSourceCapability } from "../lib/photoWallFormatCapabilities";
import { decodePhotoWallTiff } from "../lib/photoWallTiffDecoder";

export async function decodePhotoWallWorkerSource(file: File): Promise<ImageBitmap> {
  if (photoWallSourceCapability(file)?.admission !== "worker_conversion") {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  const decoded = decodePhotoWallTiff(await file.arrayBuffer());
  // UTIF allocates this from the worker-owned ArrayBuffer read from File, never
  // from SharedArrayBuffer. Keeping the view avoids a second 24 MP pixel copy.
  const pixels = new Uint8ClampedArray(decoded.rgba.buffer as ArrayBuffer, decoded.rgba.byteOffset, decoded.rgba.byteLength);
  return createImageBitmap(new ImageData(pixels, decoded.width, decoded.height));
}
