import { photoWallSourceCapability } from "../lib/photoWallFormatCapabilities";
import { decodePhotoWallTiff } from "../lib/photoWallTiffDecoder";

export async function decodePhotoWallWorkerSource(file: File): Promise<ImageBitmap> {
  if (photoWallSourceCapability(file)?.admission !== "worker_conversion") {
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  if (["image/heic", "image/heif"].includes(file.type)) {
    const createModule = (await import("libheif-js/libheif-wasm/libheif-bundle.mjs")).default;
    const libheif = await createModule();
    const images = new libheif.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()));
    try {
      const image = images[0];
      if (!image) throw new Error("This phone photo could not be decoded.");
      const width = image.get_width(), height = image.get_height();
      if (width < 1 || height < 1 || width * height > 64_000_000) throw new Error("This phone photo exceeds the 64 MP limit.");
      const pixels = await new Promise<{data: Uint8ClampedArray; width: number; height: number}>((resolve, reject) => image.display({data: new Uint8ClampedArray(width * height * 4), width, height}, data => data ? resolve(data) : reject(new Error("Phone photo conversion failed."))));
      return createImageBitmap(new ImageData(new Uint8ClampedArray(pixels.data), width, height));
    } finally { for (const image of images) image.free(); }
  }
  const decoded = decodePhotoWallTiff(await file.arrayBuffer());
  // UTIF allocates this from the worker-owned ArrayBuffer read from File, never
  // from SharedArrayBuffer. Keeping the view avoids a second 24 MP pixel copy.
  const pixels = new Uint8ClampedArray(decoded.rgba.buffer as ArrayBuffer, decoded.rgba.byteOffset, decoded.rgba.byteLength);
  return createImageBitmap(new ImageData(pixels, decoded.width, decoded.height));
}
