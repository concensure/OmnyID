import { photoWallSourceCapability } from "../lib/photoWallFormatCapabilities";
import { decodePhotoWallTiff } from "../lib/photoWallTiffDecoder";

export async function decodePhotoWallWorkerSource(file: File): Promise<ImageBitmap> {
  if (photoWallSourceCapability(file)?.admission !== "worker_conversion") {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  const decoded = decodePhotoWallTiff(await file.arrayBuffer());
  const pixels = new Uint8ClampedArray(decoded.rgba.buffer, decoded.rgba.byteOffset, decoded.rgba.byteLength);
  return createImageBitmap(new ImageData(pixels, decoded.width, decoded.height));
}
