import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("table and floor drags keep listening after reactive layout updates", async () => {
  const source = await readFile(new URL("../src/components/SeatingCanvasWorkspace.tsx", import.meta.url), "utf8");
  const tableDrag = source.slice(source.indexOf("function moveTable"), source.indexOf("function moveFloor"));
  const floorDrag = source.slice(source.indexOf("function moveFloor"), source.indexOf("function startGuestDrag"));

  for (const drag of [tableDrag, floorDrag]) {
    assert.match(drag, /window\.addEventListener\("pointermove", onMove\)/);
    assert.match(drag, /window\.addEventListener\("pointerup", onUp, \{ once: true \}\)/);
    assert.match(drag, /window\.removeEventListener\("pointermove", onMove\)/);
    assert.doesNotMatch(drag, /target\.setPointerCapture/);
  }
});
