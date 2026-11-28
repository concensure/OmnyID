export {};

type PrepareRequest = { id: string; file: File; targetBytes: number };
type PrepareResult = { id: string; blob?: Blob; width?: number; height?: number; error?: string };

const MAX_ZOOM_BYTES = 10_000_000;
const MAX_ZOOM_PIXELS = 24_000_000;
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

function boundedDimensions(width: number, height: number, additionalScale = 1) {
  const pixels = width * height;
  const scale = Math.min(1, additionalScale, Math.sqrt(MAX_ZOOM_PIXELS / pixels));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

self.onmessage = async (event: MessageEvent<PrepareRequest>) => {
  const { id, file } = event.data;
  const targetBytes = Math.min(MAX_ZOOM_BYTES, Math.max(1, event.data.targetBytes));
  let bitmap: ImageBitmap | undefined;
  try {
    // `from-image` applies supported EXIF orientation. Drawing into the new
    // canvas removes EXIF/GPS. Browsers perform the available colour conversion
    // for the canvas output; unsupported profiles are not represented as a claim.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const source = bitmap;
    for (const additionalScale of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) {
      const size = boundedDimensions(source.width, source.height, additionalScale);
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
