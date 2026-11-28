export {};

import { MAX_PHOTO_WALL_SOURCE_PIXELS } from "../lib/photoWallSourceIntegrity";
import { decodePhotoWallWorkerSource } from "./photoWallSourceDecoder";

type PrepareRequest = { id: string; file: File; targetBytes: number };
type PrepareResult = { id: string; blob?: Blob; width?: number; height?: number; error?: string };
const report = (result: PrepareResult) => (self as unknown as { postMessage: (message: PrepareResult) => void }).postMessage(result);

async function encode(canvas: OffscreenCanvas, quality: number): Promise<Blob | null> {
  try { return await canvas.convertToBlob({ type: "image/webp", quality }); } catch { return null; }
}

self.onmessage = async (event: MessageEvent<PrepareRequest>) => {
  const { id, file, targetBytes } = event.data;
  let bitmap: ImageBitmap | undefined;
  try {
    bitmap = await decodePhotoWallWorkerSource(file);
    const source = bitmap;
    if (source.width * source.height > MAX_PHOTO_WALL_SOURCE_PIXELS) {
      throw new Error("This image exceeds the 64 MP source limit. Export a smaller image and try again.");
    }
    const longest = Math.max(source.width, source.height);
    const dimensions = [960, 720, 512, 384, 256, 128, 48].map((maximum) => {
      const scale = Math.min(1, maximum / longest);
      return { width: Math.max(1, Math.round(source.width * scale)), height: Math.max(1, Math.round(source.height * scale)) };
    });
    let fallback: { blob: Blob; width: number; height: number } | null = null;
    for (const size of dimensions) {
      const canvas = new OffscreenCanvas(size.width, size.height);
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Image processing is unavailable in this browser.");
      context.drawImage(source, 0, 0, size.width, size.height);
      for (const quality of [0.78, 0.62, 0.48, 0.36]) {
        const blob = await encode(canvas, quality);
        if (!blob) continue;
        fallback = { blob, ...size };
        if (blob.size <= targetBytes) {
          report({ id, blob, ...size } satisfies PrepareResult);
          return;
        }
      }
    }
    if (!fallback) throw new Error("This browser could not encode a private preview.");
    // A deliberately soft colour preview is preferable to silently exceeding the
    // wall allocation. Canvas encoding has already discarded source EXIF/GPS.
    const placeholder = new OffscreenCanvas(24, 24);
    const context = placeholder.getContext("2d", { alpha: false });
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.filter = "blur(4px)";
    context.drawImage(source, -8, -8, 40, 40);
    const blob = await encode(placeholder, 0.35) ?? fallback.blob;
    if (blob.size > targetBytes) throw new Error("This photo cannot fit in the remaining preview allowance.");
    report({ id, blob, width: 24, height: 24 } satisfies PrepareResult);
  } catch (error) {
    report({ id, error: error instanceof Error ? error.message : "Photo preparation failed." } satisfies PrepareResult);
  } finally {
    bitmap?.close();
  }
};
