import { render } from "solid-js/web";
import UTIF from "utif";

import "../../src/index.css";
import { WeddingPhotoWall } from "../../src/components/WeddingPhotoWall";

const preview = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 2'%3E%3Crect width='2' height='2' fill='%23fda4af'/%3E%3C/svg%3E";
const conversionAvailable = new URLSearchParams(window.location.search).get("conversion") !== "0";
const linkImportAvailable = new URLSearchParams(window.location.search).get("link") !== "0";
const photos = Array.from({ length: 100 }, (_, index) => ({
  photo_id: `photo-${index + 1}`,
  chapter_id: "chapter-all",
  position: index,
  caption: "",
  alt_text: `Wedding memory ${index + 1}`,
  active_variant: {
    object_ref: `preview-${index + 1}`,
    charged_bytes: 10_000,
    width: 48,
    height: 48,
    format: "image/webp",
    quality: "preview" as const,
  },
}));

const photoWall = {
  wall: {
    wall_id: "fixture-wall",
    title: "Memories",
    revision: 102,
    cover_photo_id: "photo-1",
    chapters: [{ chapter_id: "chapter-all", title: "All memories", position: 0 }],
    photos,
  },
  media: Object.fromEntries(photos.map((photo) => [photo.photo_id, { url: preview, mime_type: "image/webp" }])),
  wall_allowance_bytes: 1_000_000,
  zoom_available: false,
  conversion_available: conversionAvailable,
  link_import_available: linkImportAvailable,
  sharing_available: false,
  storage_disclosure: "Private storage — encrypted sharing is not available yet.",
};

const recoveryPhotoWall = {
  ...photoWall,
  wall: {
    ...photoWall.wall,
    photos: photoWall.wall.photos.map((photo, index) => index === 0 ? {
      ...photo,
      active_variant: { ...photo.active_variant, object_ref: "zoom-1", charged_bytes: 10_000_000, quality: "zoom" as const },
    } : photo),
  },
};

const emptyPhotoWall = {
  ...photoWall,
  wall: { ...photoWall.wall, revision: 2, cover_photo_id: null, photos: [] },
  media: {},
};

let activePhotoWall = new URLSearchParams(window.location.search).get("empty") === "1" ? emptyPhotoWall : photoWall;
let uploadCount = 0;
const directImageTiff = UTIF.encodeImage(new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]), 2, 1);

window.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input.toString(), window.location.origin);
  const method = init?.method ?? "GET";
  if (url.href === "https://images.example.test/wedding-memory.tiff") return new Response(directImageTiff, { headers: { "content-type": "image/tiff", "content-length": String(directImageTiff.byteLength) } });
  if (url.hostname === "dl.dropboxusercontent.com" && url.searchParams.get("raw") === "1") return new Response(directImageTiff, { headers: { "content-type": "image/tiff", "content-length": String(directImageTiff.byteLength) } });
  if (url.pathname === "/wedding/photo-wall" && method === "POST") {
    const payload = typeof init?.body === "string" ? JSON.parse(init.body) as { kind?: { kind?: string; photo_id?: string; photo?: Omit<typeof photos[number], "active_variant" | "position"> & { variant: typeof photos[number]["active_variant"] } } } : {};
    if (payload.kind?.kind === "photo_committed" && payload.kind.photo && activePhotoWall.wall) {
      const photo = payload.kind.photo;
      activePhotoWall = {
        ...activePhotoWall,
        wall: {
          ...activePhotoWall.wall,
          revision: activePhotoWall.wall.revision + 1,
          photos: [...activePhotoWall.wall.photos, { ...photo, active_variant: photo.variant, position: activePhotoWall.wall.photos.length }],
        },
        media: { ...activePhotoWall.media, [photo.photo_id]: { url: preview, mime_type: "image/webp" } },
      };
    }
    if (payload.kind?.kind === "photo_removed") activePhotoWall = { ...activePhotoWall, wall: { ...activePhotoWall.wall, revision: activePhotoWall.wall.revision + 1, photos: activePhotoWall.wall.photos.filter(photo => photo.photo_id !== payload.kind?.photo_id) } };
    return Response.json(activePhotoWall);
  }
  if (url.pathname === "/wedding/photo-wall") return Response.json(new URLSearchParams(window.location.search).get("recovery") === "1" ? recoveryPhotoWall : activePhotoWall);
  if (url.pathname === "/api/files/upload" && method === "POST") {
    uploadCount += 1;
    return Response.json({ attachment_id: `prepared-preview-${uploadCount}`, size_bytes: 1_500, storage_quota_bytes: 50_000_000, storage_used_bytes: 1_500 });
  }
  if (url.pathname === "/billing/status") return Response.json({ storage_remaining_bytes: 48_000_000, photo_wall_checkout_available: false });
  return new Response("Not found", { status: 404 });
};

render(() => <div class="mx-auto max-w-6xl p-4 phone:p-0"><WeddingPhotoWall weddingPlanId="fixture-plan" responseWorkspaceId="fixture-workspace" /></div>, document.getElementById("root")!);
