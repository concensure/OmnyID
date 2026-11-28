export const PHOTO_WALL_FORMAT_CAPABILITY_VERSION = 1;

export type PhotoWallFormatCapability = {
  label: string;
  extensions: readonly string[];
  mimeTypes: readonly string[];
  admission: "browser_direct" | "export_required";
  fallback: string;
};

export const PHOTO_WALL_FORMAT_CAPABILITIES: readonly PhotoWallFormatCapability[] = [
  { label: "JPEG", extensions: ["jpg", "jpeg"], mimeTypes: ["image/jpeg"], admission: "browser_direct", fallback: "" },
  { label: "PNG", extensions: ["png"], mimeTypes: ["image/png"], admission: "browser_direct", fallback: "" },
  { label: "WebP", extensions: ["webp"], mimeTypes: ["image/webp"], admission: "browser_direct", fallback: "" },
  { label: "AVIF", extensions: ["avif"], mimeTypes: ["image/avif"], admission: "browser_direct", fallback: "" },
  { label: "HEIC/HEIF, TIFF/DNG and camera RAW", extensions: ["heic", "heif", "tif", "tiff", "dng", "cr2", "cr3", "nef", "nrw", "arw", "raf", "orf", "rw2", "pef"], mimeTypes: [], admission: "export_required", fallback: "Export this file to JPEG or TIFF in your photo editor, then choose the exported image." },
  { label: "SVG, PSD/PSB, AI/EPS, PDF and video", extensions: ["svg", "psd", "psb", "ai", "eps", "pdf", "mp4", "mov"], mimeTypes: ["image/svg+xml", "application/pdf", "video/mp4", "video/quicktime"], admission: "export_required", fallback: "Export a still JPEG, PNG, WebP or AVIF before adding it to the Photo Wall." },
];

const directCapabilities = PHOTO_WALL_FORMAT_CAPABILITIES.filter((capability) => capability.admission === "browser_direct");

export const PHOTO_WALL_DIRECT_IMAGE_TYPES = new Set(directCapabilities.flatMap((capability) => capability.mimeTypes));
export const PHOTO_WALL_DIRECT_IMAGE_ACCEPT = [...PHOTO_WALL_DIRECT_IMAGE_TYPES].join(",");

function humanList(values: readonly string[]): string {
  if (values.length < 2) return values[0] ?? "";
  if (values.length === 2) return `${values[0]} or ${values[1]}`;
  return `${values.slice(0, -1).join(", ")} or ${values.at(-1)}`;
}

export function photoWallSourceCapability(file: Pick<File, "name" | "type">): PhotoWallFormatCapability | undefined {
  const type = file.type.toLowerCase();
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return PHOTO_WALL_FORMAT_CAPABILITIES.find((capability) => capability.mimeTypes.includes(type))
    ?? PHOTO_WALL_FORMAT_CAPABILITIES.find((capability) => capability.extensions.includes(extension));
}

export function photoWallSourceAccepted(file: Pick<File, "name" | "type">): boolean {
  const capability = photoWallSourceCapability(file);
  return capability?.admission === "browser_direct" && capability.mimeTypes.includes(file.type.toLowerCase());
}

export function photoWallSourceFallback(file: Pick<File, "name" | "type">): string {
  const capability = photoWallSourceCapability(file);
  return capability?.admission === "export_required"
    ? capability.fallback
    : "Choose a JPEG, PNG, WebP or AVIF source for the Photo Wall.";
}

const exportRequiredPhotoCapabilities = PHOTO_WALL_FORMAT_CAPABILITIES.filter((capability) => capability.admission === "export_required");
const cameraExportCapability = exportRequiredPhotoCapabilities.find((capability) => capability.extensions.includes("heic"));

export const PHOTO_WALL_SOURCE_SUPPORT_TEXT = `Add ${humanList(directCapabilities.map((capability) => capability.label))}. ${cameraExportCapability?.label ?? "Professional camera formats"} need a JPEG or TIFF export in this release.`;
