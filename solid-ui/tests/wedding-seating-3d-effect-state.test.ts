import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  advanceWeddingSeating3DEffect,
  startWeddingSeating3DEffect,
  stopWeddingSeating3DEffect,
  weddingSeating3DEffectAvailable,
} from "@/lib/weddingSeating3DEffectState";
import { buildWeddingSeating3DFixture } from "@/lib/weddingSeating3DFixtureState";
import { buildWeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";

test("effect lifecycle never autoplays and reduced motion resolves to the final static state", () => {
  const playing = startWeddingSeating3DEffect("miniature_reveal");
  assert.equal(playing.status, "playing");
  assert.equal(advanceWeddingSeating3DEffect(playing, 0.5).progress, 0.5);
  assert.equal(advanceWeddingSeating3DEffect(playing, 1).status, "complete");
  assert.equal(stopWeddingSeating3DEffect(playing).status, "stopped");
  assert.deepEqual(startWeddingSeating3DEffect("dance_floor_ripple", { reducedMotion: true }), {
    effect: "dance_floor_ripple", status: "complete", progress: 1, loop: false,
  });
});

test("40 and 120 guest fixtures are fictional, deterministic and projection-valid", () => {
  for (const count of [40, 120] as const) {
    const fixture = buildWeddingSeating3DFixture(count);
    const projection = buildWeddingSeating3DProjection({ ...fixture, fingerprint: `fixture:${count}` });
    assert.equal(projection.placedGuestCount, count);
    assert.equal(projection.unresolved.length, 0);
    assert.equal(projection.danceFloors.length, 1);
    assert.equal(weddingSeating3DEffectAvailable(projection, "miniature_reveal"), true);
    assert.equal(weddingSeating3DEffectAvailable(projection, "guest_constellations"), true);
    assert.equal(weddingSeating3DEffectAvailable(projection, "dance_floor_ripple"), true);
    assert.match(fixture.people[0]?.label ?? "", /^Guest 1$/);
  }
});

test("preview stays lazy, read-only and contains explicit cleanup and recovery paths", async () => {
  const component = await readFile(new URL("../src/components/WeddingSeating3DPreview.tsx", import.meta.url), "utf8");
  const canvas = await readFile(new URL("../src/components/SeatingCanvasWorkspace.tsx", import.meta.url), "utf8");
  const renderer = await readFile(new URL("../src/lib/weddingSeating3DRenderer.ts", import.meta.url), "utf8");
  const dockerfile = await readFile(new URL("../Dockerfile", import.meta.url), "utf8");
  const oracleProfile = await readFile(new URL("../../docker-compose.oracle.minimal.yml", import.meta.url), "utf8");
  assert.match(canvas, /lazy\(\(\) => import\("@\/components\/WeddingSeating3DPreview"\)\)/);
  assert.match(component, /await import\("three"\)/);
  assert.doesNotMatch(component, /saveProjection|onApply|fetch\(|sendAfp/);
  assert.match(component, /prefers-reduced-motion/);
  assert.match(component, /Back to seating plan/);
  assert.match(renderer, /webglcontextlost/);
  assert.match(renderer, /resizeObserver\.disconnect\(\)/);
  assert.match(renderer, /renderer\.dispose\(\)/);
  assert.match(dockerfile, /VITE_WEDDING_3D_PREVIEW_ENABLED="true"/);
  assert.match(oracleProfile, /VITE_WEDDING_3D_PREVIEW_ENABLED: \$\{VITE_WEDDING_3D_PREVIEW_ENABLED:-true\}/);
  assert.match(dockerfile, /VITE_WEDDING_LIVING_SEATING_ENABLED="true"/);
  assert.match(oracleProfile, /VITE_WEDDING_LIVING_SEATING_ENABLED: \$\{VITE_WEDDING_LIVING_SEATING_ENABLED:-true\}/);
  for (const flag of ["VITE_WEDDING_3D_CONSTELLATIONS_ENABLED", "VITE_WEDDING_3D_RIPPLE_ENABLED"]) {
    assert.match(dockerfile, new RegExp(`${flag}=\\"true\\"`));
    assert.match(oracleProfile, new RegExp(`${flag}: \\x24\\{${flag}:-true\\}`));
  }
});
