export const PHOTO_WALL_FORMAT_CAPABILITY_VERSION = 1;

export type PhotoWallFormatCapability = {
  label: string;
  extensions: readonly string[];
  mimeTypes: readonly string[];
  admission: "browser_direct" | "worker_conversion" | "export_required";
  fallback: string;
};

export const PHOTO_WALL_FORMAT_CAPABILITIES: readonly PhotoWallFormatCapability[] = [
  { label: "JPEG", extensions: ["jpg", "jpeg"], mimeTypes: ["image/jpeg"], admission: "browser_direct", fallback: "" },
  { label: "PNG", extensions: ["png"], mimeTypes: ["image/png"], admission: "browser_direct", fallback: "" },
  { label: "WebP", extensions: ["webp"], mimeTypes: ["image/webp"], admission: "browser_direct", fallback: "" },
  { label: "AVIF", extensions: ["avif"], mimeTypes: ["image/avif"], admission: "browser_direct", fallback: "" },
  { label: "HEIC/HEIF", extensions: ["heic", "heif"], mimeTypes: ["image/heic", "image/heif"], admission: "worker_conversion", fallback: "" },
  { label: "TIFF", extensions: ["tif", "tiff"], mimeTypes: ["image/tiff"], admission: "worker_conversion", fallback: "" },
  { label: "DNG and camera RAW", extensions: ["dng", "cr2", "cr3", "nef", "nrw", "arw", "raf", "orf", "rw2", "pef"], mimeTypes: [], admission: "export_required", fallback: "Export this file to JPEG or TIFF in your photo editor, then choose the exported image." },
  { label: "GIF/APNG and BMP", extensions: ["gif", "apng", "bmp"], mimeTypes: ["image/gif", "image/apng", "image/bmp", "image/x-ms-bmp"], admission: "export_required", fallback: "Photo Wall does not discard animation automatically. Export the still frame you want as JPEG, PNG, WebP, AVIF or TIFF before adding it." },
  { label: "SVG, PSD/PSB, AI/EPS, PDF and video", extensions: ["svg", "psd", "psb", "ai", "eps", "pdf", "mp4", "mov"], mimeTypes: ["image/svg+xml", "application/pdf", "video/mp4", "video/quicktime"], admission: "export_required", fallback: "Export a still JPEG, PNG, WebP or AVIF before adding it to the Photo Wall." },
];

const directCapabilities = PHOTO_WALL_FORMAT_CAPABILITIES.filter((capability) => capability.admission === "browser_direct");
const workerConversionCapabilities = PHOTO_WALL_FORMAT_CAPABILITIES.filter((capability) => capability.admission === "worker_conversion");
const pickerCapabilities = [...directCapabilities, ...workerConversionCapabilities];

export const PHOTO_WALL_DIRECT_IMAGE_TYPES = new Set(directCapabilities.flatMap((capability) => capability.mimeTypes));
export const PHOTO_WALL_DIRECT_IMAGE_ACCEPT = [...PHOTO_WALL_DIRECT_IMAGE_TYPES].join(",");
export const PHOTO_WALL_SOURCE_IMAGE_ACCEPT = pickerCapabilities.flatMap((capability) => capability.mimeTypes).join(",");

function humanList(values: readonly string[]): string {
  if (values.length < 2) return values[0] ?? "";
  if (values.length === 2) return `${values[0]} or ${values[1]}`;
  return `${values.slice(0, -1).join(", ")} or ${values.at(-1)}`;
}

export function photoWallSourceCapability(file: Pick<File, "name" | "type">): PhotoWallFormatCapability | undefined {
  const type = file.type.toLowerCase();
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const extensionCapability = PHOTO_WALL_FORMAT_CAPABILITIES.find((capability) => capability.extensions.includes(extension));
  if (extensionCapability?.admission === "export_required") return extensionCapability;
  return PHOTO_WALL_FORMAT_CAPABILITIES.find((capability) => capability.mimeTypes.includes(type)) ?? extensionCapability;
}

export function photoWallSourceAccepted(file: Pick<File, "name" | "type">): boolean {
  const capability = photoWallSourceCapability(file);
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return (capability?.admission === "browser_direct" || capability?.admission === "worker_conversion")
    && capability.mimeTypes.includes(file.type.toLowerCase())
    && capability.extensions.includes(extension);
}

export function photoWallSourceFallback(file: Pick<File, "name" | "type">): string {
  const capability = photoWallSourceCapability(file);
  return capability?.admission === "export_required"
    ? capability.fallback
    : `Choose a ${humanList(pickerCapabilities.map((entry) => entry.label))} source for the Photo Wall.`;
}

const exportRequiredPhotoCapabilities = PHOTO_WALL_FORMAT_CAPABILITIES.filter((capability) => capability.admission === "export_required");
const cameraExportCapability = exportRequiredPhotoCapabilities.find((capability) => capability.extensions.includes("dng"));

export const PHOTO_WALL_SOURCE_SUPPORT_TEXT = `Add ${humanList(pickerCapabilities.map((capability) => capability.label))}. HEIC/HEIF phone photos and TIFF convert on your device in a bounded private worker. ${cameraExportCapability?.label ?? "Professional camera formats"} need a JPEG or TIFF export in this release.`;
