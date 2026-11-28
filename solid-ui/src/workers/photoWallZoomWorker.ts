export {};

import { boundedPhotoWallZoomDimensions, boundedPhotoWallZoomTargetBytes } from "../lib/photoWallZoom";
import { MAX_PHOTO_WALL_SOURCE_PIXELS } from "../lib/photoWallSourceIntegrity";
import { decodePhotoWallWorkerSource } from "./photoWallSourceDecoder";

type PrepareRequest = { id: string; file: File; targetBytes: number };
type PrepareResult = { id: string; blob?: Blob; width?: number; height?: number; error?: string };

const report = (result: PrepareResult) => (self as unknown as {
  postMessage: (message: PrepareResult) => void;
}).postMessage(result);

async function encode(canvas: OffscreenCanvas, quality: number): Promise<Blob | null> {
  try {
    return await canvas.convertToBlob({ type: "image/webp", quality });
  } catch {
    return null;
  }
}

self.onmessage = async (event: MessageEvent<PrepareRequest>) => {
  const { id, file } = event.data;
  const targetBytes = boundedPhotoWallZoomTargetBytes(event.data.targetBytes);
  let bitmap: ImageBitmap | undefined;
  try {
    // `from-image` applies supported EXIF orientation. Drawing into the new
    // canvas removes EXIF/GPS. Browsers perform the available colour conversion
    // for the canvas output; unsupported profiles are not represented as a claim.
    bitmap = await decodePhotoWallWorkerSource(file);
    const source = bitmap;
    if (source.width * source.height > MAX_PHOTO_WALL_SOURCE_PIXELS) {
      throw new Error("This image exceeds the 64 MP source limit. Export a smaller image and try again.");
    }
    for (const additionalScale of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) {
      const size = boundedPhotoWallZoomDimensions(source.width, source.height, additionalScale);
      const canvas = new OffscreenCanvas(size.width, size.height);
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Image processing is unavailable in this browser.");
      context.drawImage(source, 0, 0, size.width, size.height);
      for (const quality of [0.92, 0.85, 0.76, 0.65, 0.55, 0.45]) {
        const blob = await encode(canvas, quality);
        if (blob && blob.size <= targetBytes) {
          report({ id, blob, ...size } satisfies PrepareResult);
          return;
        }
      }
    }
    throw new Error("This photo cannot fit in the current zoom-quality allowance.");
  } catch (error) {
    report({ id, error: error instanceof Error ? error.message : "Zoom preparation failed." } satisfies PrepareResult);
  } finally {
    bitmap?.close();
  }
};
