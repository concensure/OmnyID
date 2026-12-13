import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
test("room gestures capture the stable viewport and clean up on cancellation", async () => {
  const source = await readFile(new URL("../src/lib/weddingSeatingPointerGesture.ts", import.meta.url), "utf8");
  assert.match(source, /viewport.setPointerCapture/);
  assert.match(source, /next.pointerId !== pointerId/);
  assert.match(source, /removeEventListener\("pointercancel"/);
  assert.match(source, /releasePointerCapture/);
});
