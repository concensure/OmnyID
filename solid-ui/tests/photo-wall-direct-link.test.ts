import assert from "node:assert/strict";
import test from "node:test";
import { downloadPhotoWallDirectLink, PhotoWallDirectLinkError } from "../src/lib/photoWallDirectLink.ts";

test("Photo Wall direct links use a credential-free, redirect-blocking browser download", async () => {
  let requested: RequestInit | undefined;
  const download = await downloadPhotoWallDirectLink("https://images.example.test/memory", async (_url, init) => {
    requested = init;
    return new Response(new Blob([[0xff, 0xd8, 0xff]]), { status: 200, headers: { "content-type": "image/jpeg", "content-length": "3" } });
  });
  assert.equal(download.fileName, "photo-wall-link.jpg");
  assert.equal(download.mediaType, "image/jpeg");
  assert.equal(requested?.credentials, "omit");
  assert.equal(requested?.redirect, "manual");
  assert.equal(requested?.referrerPolicy, "no-referrer");
  assert.equal(requested?.mode, "cors");
});

test("Photo Wall direct links fail closed for private, redirecting, page and inaccessible sources", async () => {
  await assert.rejects(() => downloadPhotoWallDirectLink("https://127.0.0.1/photo.jpg"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://2130706433/photo.jpg"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://[::1]/photo.jpg"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://[fe80::1]/photo.jpg"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://169.254.169.254/latest/meta-data"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("http://images.example.test/photo.jpg"), PhotoWallDirectLinkError);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://images.example.test/redirect", async () => new Response(null, { status: 302, headers: { location: "https://elsewhere.example.test/photo.jpg" } })), /redirects/);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://images.example.test/album", async () => new Response("<html />", { headers: { "content-type": "text/html" } })), /page or album/);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://images.example.test/private", async () => new Response(null, { status: 403 })), /requires permission/);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://images.example.test/missing", async () => new Response(null, { status: 404 })), /expired/);
  await assert.rejects(() => downloadPhotoWallDirectLink("https://images.example.test/cors", async () => { throw new TypeError("CORS"); }), /blocks cross-origin access/);
});
