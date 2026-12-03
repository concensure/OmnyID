import { MAX_PHOTO_WALL_SOURCE_BYTES } from "./photoWallSourceIntegrity";

const extensionByImageType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/tiff": "tiff",
};

export class PhotoWallDirectLinkError extends Error {}

export type DownloadedPhotoWallSource = { blob: Blob; fileName: string; mediaType: string };
type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function responseImageType(response: Response): string {
  return response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ?? "";
}

function isPrivateLiteralHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "::" || host === "::1" || /^(?:fc|fd|fe[89ab])/.test(host)) return true;
  const ipv4 = host.split(".").map(Number);
  if (ipv4.length !== 4 || ipv4.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return ipv4[0] === 0 || ipv4[0] === 10 || ipv4[0] === 127 || (ipv4[0] === 169 && ipv4[1] === 254)
    || (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31) || (ipv4[0] === 192 && ipv4[1] === 168)
    || (ipv4[0] === 100 && ipv4[1] >= 64 && ipv4[1] <= 127);
}

function validatedDirectLink(value: string): URL {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new PhotoWallDirectLinkError("Paste a direct HTTPS image link, or download the image and choose it from your device.");
  }
  if (url.protocol !== "https:" || url.username || url.password || isPrivateLiteralHost(url.hostname)) {
    throw new PhotoWallDirectLinkError("Use a public direct HTTPS image link. Private, local and sign-in links cannot be imported.");
  }
  return url;
}

/**
 * Dropbox's normal share address is an HTML/redirecting presentation URL. Its
 * documented content host serves the same *public individual-file* share as a
 * direct response, which lets the existing browser-only safety boundary apply.
 * Folder, sign-in and permission links remain subject to the same fail-closed
 * CORS/HTTP checks below.
 */
export function normalisePhotoWallDirectImageLink(value: string): URL {
  const url = validatedDirectLink(value);
  const host = url.hostname.toLowerCase();
  if (host === "dropbox.com" || host === "www.dropbox.com") {
    url.hostname = "dl.dropboxusercontent.com";
    url.searchParams.delete("dl");
    url.searchParams.set("raw", "1");
  }
  return url;
}

/**
 * Downloads a CORS-authorised direct image in the browser only. It deliberately
 * does not relay through OmnyID, follow redirects, retain the source URL, or send
 * browser credentials. The resulting blob must still pass local source preflight.
 */
export async function downloadPhotoWallDirectLink(value: string, fetcher: FetchLike = fetch): Promise<DownloadedPhotoWallSource> {
  const url = normalisePhotoWallDirectImageLink(value);
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 15_000);
  let response: Response;
  try {
    response = await fetcher(url, { credentials: "omit", redirect: "manual", referrerPolicy: "no-referrer", cache: "no-store", mode: "cors", signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw new PhotoWallDirectLinkError("The direct image download timed out. Download the image and choose it from your device instead.");
    throw new PhotoWallDirectLinkError("The browser could not download this image because the host blocks cross-origin access. Download the image and choose it from your device instead.");
  } finally {
    globalThis.clearTimeout(timeout);
  }
  if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) throw new PhotoWallDirectLinkError("This image link redirects to another address. Download the image and choose it from your device instead.");
  if (response.status === 401 || response.status === 403) throw new PhotoWallDirectLinkError("This image link requires permission or sign-in. Download the image first, then choose it from your device.");
  if (response.status === 404 || response.status === 410) throw new PhotoWallDirectLinkError("This image link has expired or is no longer available. Download a current image and choose it from your device.");
  if (!response.ok) throw new PhotoWallDirectLinkError("This direct image link could not be opened. Download the image and choose it from your device instead.");
  const mediaType = responseImageType(response);
  if (mediaType === "text/html" || mediaType === "application/xhtml+xml") throw new PhotoWallDirectLinkError("This link opens a page or album, not an image file. Download the image and choose it from your device instead.");
  const extension = extensionByImageType[mediaType];
  if (!extension) throw new PhotoWallDirectLinkError("This link is not a supported JPEG, PNG, WebP, AVIF or TIFF image. Export or download a supported image first.");
  const declaredBytes = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredBytes) && declaredBytes > MAX_PHOTO_WALL_SOURCE_BYTES) throw new PhotoWallDirectLinkError("This image is larger than 50 MB. Download a smaller image and choose it from your device instead.");
  const blob = await response.blob();
  if (blob.size > MAX_PHOTO_WALL_SOURCE_BYTES) throw new PhotoWallDirectLinkError("This image is larger than 50 MB. Download a smaller image and choose it from your device instead.");
  return { blob, fileName: `photo-wall-link.${extension}`, mediaType };
}
