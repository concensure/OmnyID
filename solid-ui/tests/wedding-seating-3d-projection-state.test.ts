import assert from "node:assert/strict";
import test from "node:test";

import { buildWeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";
import { weddingSeating3DConstellationsEnabled, weddingSeating3DPreviewEnabled, weddingSeating3DRippleEnabled } from "@/lib/weddingSeating3DPreviewFlagState";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type { WeddingSeatingOptimizationAssignment } from "@/lib/weddingSeatingOptimizationState";

const tables: WeddingSeatingCanvasTable[] = [
  { id: "family", tableId: "family", label: "Family", shape: "rectangle", capacity: 3, x: 12, y: 23, rotation: 45 },
];
const assignment = (personId: string, seatId: string | null): WeddingSeatingOptimizationAssignment => ({
  personId,
  personLabel: personId,
  tableId: "family",
  tableLabel: "Family",
  seatId,
  score: 0,
  reasonLabels: [],
});

test("3D projection contains only allowed identity fields and preserves exact transforms", () => {
  const projection = buildWeddingSeating3DProjection({
    assignments: [assignment("alex", "family:seat:2")],
    people: [{ id: "alex", label: "Alex", dietaryRequirements: ["private value"], accessibilityNeeds: ["mobility"], socialGroups: ["private group label"] }],
    tables,
    floorFeatures: [{ id: "floor", label: "Dance floor", kind: "dance_floor", x: 30, y: 40, width: 20, height: 18, rotation: 45 }],
    fingerprint: "revision:7",
  });
  assert.equal(projection.fingerprint, "revision:7");
  assert.equal(projection.knownGuestCount, 1);
  assert.equal(projection.placedGuestCount, 1);
  assert.deepEqual(projection.tables[0] && {
    x: projection.tables[0].x,
    y: projection.tables[0].y,
    rotation: projection.tables[0].rotation,
    guest: projection.tables[0].seats[1]?.guest,
  }, { x: 12, y: 23, rotation: 45, guest: { id: "alex", label: "Alex" } });
  assert.equal(JSON.stringify(projection).includes("private value"), false);
  assert.equal(JSON.stringify(projection).includes("mobility"), false);
  assert.equal(JSON.stringify(projection).includes("private group label"), false);
  assert.equal(projection.danceFloors[0]?.rotation, 45);
});

test("constellation edges disclose only opaque guest links derived from explicit shared groups", () => {
  const projection = buildWeddingSeating3DProjection({
    assignments: [assignment("alex", "family:seat:1"), assignment("billie", "family:seat:2")],
    people: [
      { id: "alex", label: "Alex", socialGroups: ["University friends"] },
      { id: "billie", label: "Billie", socialGroups: ["University friends"] },
    ],
    tables,
    fingerprint: "revision:groups",
  });
  assert.deepEqual(projection.constellationEdges, [{ id: "alex:billie", fromGuestId: "alex", toGuestId: "billie" }]);
  assert.equal(JSON.stringify(projection).includes("University friends"), false);
});

test("legacy, out-of-range and duplicate-chair records remain unresolved instead of being invented", () => {
  const projection = buildWeddingSeating3DProjection({
    assignments: [
      assignment("alex", null),
      assignment("billie", "family:seat:2"),
      assignment("casey", "family:seat:2"),
      assignment("devon", "family:seat:8"),
    ],
    people: ["alex", "billie", "casey", "devon"].map((id) => ({ id, label: id })),
    tables,
    fingerprint: "revision:8",
  });
  assert.equal(projection.placedGuestCount, 0);
  assert.deepEqual(projection.unresolved.map((item) => item.reason).sort(), [
    "seat_duplicated",
    "seat_duplicated",
    "seat_missing",
    "seat_out_of_range",
  ]);
});

test("private core 3D reveal is available by default and retains an explicit kill switch", () => {
  assert.equal(weddingSeating3DPreviewEnabled(), true);
  assert.equal(weddingSeating3DPreviewEnabled({ VITE_WEDDING_3D_PREVIEW_ENABLED: "true" }), true);
  assert.equal(weddingSeating3DPreviewEnabled({ VITE_WEDDING_3D_PREVIEW_ENABLED: "false" }), false);
  assert.equal(weddingSeating3DPreviewEnabled({ WEDDING_3D_PREVIEW_ENABLED: "false" }), true);
  assert.equal(weddingSeating3DConstellationsEnabled(), false);
  assert.equal(weddingSeating3DRippleEnabled(), false);
  assert.equal(weddingSeating3DConstellationsEnabled({ VITE_WEDDING_3D_CONSTELLATIONS_ENABLED: "yes" }), true);
  assert.equal(weddingSeating3DRippleEnabled({ VITE_WEDDING_3D_RIPPLE_ENABLED: "1" }), true);
});
