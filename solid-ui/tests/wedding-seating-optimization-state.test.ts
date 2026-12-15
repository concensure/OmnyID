import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWeddingSeatingAlternativeResults,
  buildWeddingSeatingOptimizationResult,
  compactWeddingSeatingOptimizationResults,
  weddingSeatingOptimizationResultFromAfpMessage,
  weddingSeatingOptimizationResultToAfpMessage,
  type WeddingSeatingPersonNode,
  type WeddingSeatingTableNode,
} from "@/lib/weddingSeatingOptimizationState";

const tables: WeddingSeatingTableNode[] = [
  {
    id: "table-1",
    label: "Table 1",
    capacity: 10,
    accessible: false,
    distanceToExitMeters: 21,
    distanceToSpeakerMeters: 4,
  },
  {
    id: "table-3",
    label: "Table 3",
    capacity: 10,
    accessible: true,
    distanceToExitMeters: 8,
    distanceToSpeakerMeters: 19,
  },
];

test("buildWeddingSeatingOptimizationResult seats mobility and hearing needs at accessible quiet tables", () => {
  const people: WeddingSeatingPersonNode[] = [
    {
      id: "aunt-lin",
      label: "Aunt Lin",
      familyId: "chen-family",
      languages: ["Mandarin"],
    },
    {
      id: "grandma-chen",
      label: "Grandma Chen",
      familyId: "chen-family",
      relationshipLabel: "bride grandmother",
      languages: ["Mandarin"],
      accessibilityNeeds: ["mobility", "hearing"],
      preferences: ["quiet"],
    },
  ];

  const result = buildWeddingSeatingOptimizationResult({ people, tables });
  const grandma = result.assignments.find((assignment) => assignment.personId === "grandma-chen");

  assert.equal(grandma?.tableId, "table-3");
  assert.equal(result.hardViolations.length, 0);
  assert.ok(grandma?.reasonLabels.some((label) => /mobility/i.test(label)));
  assert.ok(result.softSignals.some((signal) => /shares a language/i.test(signal.reasonLabel)));
  assert.ok(result.explanationLabels.some((label) => /No hard seating rule/i.test(label)));
});

test("buildWeddingSeatingOptimizationResult keeps known conflicts at different tables", () => {
  const people: WeddingSeatingPersonNode[] = [
    {
      id: "mum",
      label: "Mum",
      familyId: "family-a",
    },
    {
      id: "uncle-david",
      label: "Uncle David",
      familyId: "family-a",
      conflictPersonIds: ["mum"],
      preferAwayFromIds: ["mum"],
    },
  ];

  const result = buildWeddingSeatingOptimizationResult({ people, tables });
  const mum = result.assignments.find((assignment) => assignment.personId === "mum");
  const david = result.assignments.find((assignment) => assignment.personId === "uncle-david");

  assert.notEqual(mum?.tableId, david?.tableId);
  assert.equal(result.hardViolations.length, 0);
});

test("buildWeddingSeatingOptimizationResult respects capacity before soft fit", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables: [{ id: "small", label: "Small table", capacity: 1 }],
    people: [
      { id: "alex", label: "Alex" },
      { id: "sam", label: "Sam" },
    ],
  });

  assert.equal(result.assignments.length, 1);
  assert.equal(result.hardViolations.some((violation) => violation.type === "table_capacity"), false);
  assert.ok(result.proactiveIssueLabels.some(label => label.includes("available capacity")));
});

test("buildWeddingSeatingOptimizationResult seats children with guardians when possible", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables,
    people: [
      { id: "parent", label: "Parent Lee", householdId: "lee" },
      {
        id: "child",
        label: "Child Lee",
        householdId: "lee",
        ageBand: "child",
        childGuardianIds: ["parent"],
      },
    ],
  });
  const parent = result.assignments.find((assignment) => assignment.personId === "parent");
  const child = result.assignments.find((assignment) => assignment.personId === "child");

  assert.equal(child?.tableId, parent?.tableId);
  assert.equal(result.hardViolations.length, 0);
  assert.ok(child?.reasonLabels.some((label) => /guardian/i.test(label)));
});

test("buildWeddingSeatingOptimizationResult flags socially isolated guests", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables: [{ id: "table-9", label: "Table 9", capacity: 10 }],
    people: [
      { id: "sophie", label: "Sophie", languages: ["English"], socialGroups: ["uni"] },
      { id: "jamie", label: "Jamie", languages: ["French"], socialGroups: ["work"] },
    ],
  });

  assert.ok(result.proactiveIssueLabels.some((label) => /Sophie.*no clear connection/i.test(label)));
});

test("preserved manual assignments stay fixed while remaining guests are optimised", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables,
    people: [
      { id: "alex", label: "Alex" },
      { id: "sam", label: "Sam" },
    ],
    preservedAssignments: [{
      personId: "alex",
      personLabel: "Alex",
      tableId: "table-3",
      tableLabel: "Table 3",
      seatId: "table-3:seat:4",
      placementIntent: "manual",
      preservePlacement: true,
      score: 0,
      reasonLabels: ["Placed by the couple."],
    }],
  });
  const alex = result.assignments.find((item) => item.personId === "alex");
  assert.equal(alex?.tableId, "table-3");
  assert.equal(alex?.seatId, "table-3:seat:4");
  assert.equal(alex?.preservePlacement, true);
  assert.match(alex?.reasonLabels[0] ?? "", /chosen by the couple/i);
});

test("a preserved assignment whose table disappeared is not silently moved", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables: [tables[0]!],
    people: [{ id: "alex", label: "Alex" }],
    preservedAssignments: [{
      personId: "alex", personLabel: "Alex", tableId: "removed", tableLabel: "Removed table",
      seatId: "removed:seat:1", score: 0, reasonLabels: [], preservePlacement: true,
    }],
  });
  assert.equal(result.assignments[0]?.tableId, "removed");
  assert.ok(result.hardViolations.some((item) => item.type === "manual_placement_unavailable"));
});

test("required together rules fail visibly when table capacity makes them impossible", () => {
  const result = buildWeddingSeatingOptimizationResult({
    people: [
      { id: "a", label: "Alex", requiredTogetherWithIds: ["b"] },
      { id: "b", label: "Billie", requiredTogetherWithIds: ["a"] },
    ],
    tables: [
      { id: "one", label: "Table 1", capacity: 1 },
      { id: "two", label: "Table 2", capacity: 1 },
    ],
  });

  assert.ok(result.hardViolations.some((violation) => violation.type === "required_together_separate"));
  assert.equal(result.applyLabel, "Review before applying");
});

test("required venue features need explicit geometry evidence", () => {
  const result = buildWeddingSeatingOptimizationResult({
    people: [{ id: "a", label: "Alex", requiredTableFeatures: ["accessible_route"] }],
    tables: [{ id: "one", label: "Table 1", capacity: 8, accessible: true }],
  });
  const confirmed = buildWeddingSeatingOptimizationResult({
    people: [{ id: "a", label: "Alex", requiredTableFeatures: ["accessible_route"] }],
    tables: [{ id: "one", label: "Table 1", capacity: 8, accessible: true, tags: ["accessible_route_confirmed"] }],
  });

  assert.ok(result.hardViolations.some((violation) => violation.type === "required_table_feature"));
  assert.equal(confirmed.hardViolations.length, 0);
});

test("deterministic seating properties hold across bounded plan shapes", () => {
  for (let tableCount = 1; tableCount <= 5; tableCount += 1) {
    for (let guestCount = 1; guestCount <= tableCount * 3; guestCount += 1) {
      const generatedTables: WeddingSeatingTableNode[] = Array.from({ length: tableCount }, (_, index) => ({
        id: `table-${index + 1}`,
        label: `Table ${index + 1}`,
        capacity: 3,
      }));
      const people: WeddingSeatingPersonNode[] = Array.from({ length: guestCount }, (_, index) => ({
        id: `guest-${index + 1}`,
        label: `Guest ${index + 1}`,
      }));
      const input = { tables: generatedTables, people };
      const first = buildWeddingSeatingOptimizationResult(input);
      const repeat = buildWeddingSeatingOptimizationResult(input);
      const assignedPeople = first.assignments.map(({ personId }) => personId);
      const tableLoads = first.assignments.reduce<Record<string, number>>((counts, assignment) => {
        counts[assignment.tableId] = (counts[assignment.tableId] ?? 0) + 1;
        return counts;
      }, {});

      assert.equal(new Set(assignedPeople).size, guestCount, `unique assignment at ${tableCount}/${guestCount}`);
      assert.equal(first.fingerprint, repeat.fingerprint, `repeat fingerprint at ${tableCount}/${guestCount}`);
      assert.deepEqual(first.assignments, repeat.assignments, `repeat assignments at ${tableCount}/${guestCount}`);
      for (const table of generatedTables) {
        assert.ok((tableLoads[table.id] ?? 0) <= table.capacity, `capacity at ${tableCount}/${guestCount}`);
      }
      assert.equal(first.hardViolations.length, 0, `no required violation at ${tableCount}/${guestCount}`);
    }
  }
});

test("bounded generated plans preserve manual placements and required-together groups", () => {
  for (let extraGuestCount = 0; extraGuestCount <= 8; extraGuestCount += 1) {
    const people: WeddingSeatingPersonNode[] = [
      { id: "manual", label: "Manual guest" },
      { id: "together-a", label: "Together A", requiredTogetherWithIds: ["together-b"] },
      { id: "together-b", label: "Together B", requiredTogetherWithIds: ["together-a"] },
      ...Array.from({ length: extraGuestCount }, (_, index) => ({
        id: `extra-${index + 1}`,
        label: `Extra ${index + 1}`,
      })),
    ];
    const result = buildWeddingSeatingOptimizationResult({
      tables: [
        { id: "manual-table", label: "Manual table", capacity: 6 },
        { id: "other-table", label: "Other table", capacity: 6 },
      ],
      people,
      preservedAssignments: [{
        personId: "manual",
        personLabel: "Manual guest",
        tableId: "manual-table",
        tableLabel: "Manual table",
        seatId: "manual-table:seat:3",
        placementIntent: "manual",
        preservePlacement: true,
        score: 0,
        reasonLabels: ["Placed by the couple."],
      }],
    });
    const manual = result.assignments.find(({ personId }) => personId === "manual");
    const togetherA = result.assignments.find(({ personId }) => personId === "together-a");
    const togetherB = result.assignments.find(({ personId }) => personId === "together-b");

    assert.equal(manual?.tableId, "manual-table");
    assert.equal(manual?.seatId, "manual-table:seat:3");
    assert.equal(togetherA?.tableId, togetherB?.tableId);
    assert.equal(result.hardViolations.length, 0);
  }
});

test("buildWeddingSeatingAlternativeResults returns distinct reviewable drafts", () => {
  const alternatives = buildWeddingSeatingAlternativeResults({
    tables: [
      { id: "table-1", label: "Table 1", capacity: 2 },
      { id: "table-2", label: "Table 2", capacity: 2 },
      { id: "table-3", label: "Table 3", capacity: 2 },
    ],
    people: [
      { id: "alex", label: "Alex" },
      { id: "sam", label: "Sam" },
      { id: "casey", label: "Casey" },
    ],
    count: 2,
  });
  const fingerprints = alternatives.map((result) => result.assignments.map((assignment) => `${assignment.personId}:${assignment.tableId}`).join("|"));

  assert.equal(alternatives.length, 2);
  assert.equal(new Set(fingerprints).size, 2);
  assert.match(alternatives[0]?.explanationLabels[0] ?? "", /Alternative 1/i);
});

test("compactWeddingSeatingOptimizationResults keeps the latest copy of each distinct draft", () => {
  const first = buildWeddingSeatingOptimizationResult({
    tables,
    people: [{ id: "alex", label: "Alex" }],
  });
  const duplicateLater = { ...first, savedAt: "2026-09-27T00:00:00.000Z" };
  const different = buildWeddingSeatingOptimizationResult({
    tables,
    tableOrderPreferenceIds: ["table-3", "table-1"],
    people: [{ id: "alex", label: "Alex" }],
  });
  const compacted = compactWeddingSeatingOptimizationResults([first, different, duplicateLater]);

  assert.equal(compacted.length, 2);
  assert.equal(compacted.at(-1)?.savedAt, "2026-09-27T00:00:00.000Z");
  assert.equal(compacted.at(-1)?.fingerprint, first.fingerprint);
});

test("weddingSeatingOptimizationResultToAfpMessage emits ledger, topology tags, and typed seating references", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables,
    people: [
      { id: "aunt-lin", label: "Aunt Lin", familyId: "chen-family", languages: ["Mandarin"] },
      {
        id: "grandma-chen",
        label: "Grandma Chen",
        familyId: "chen-family",
        languages: ["Mandarin"],
        accessibilityNeeds: ["mobility"],
      },
    ],
  });
  result.tableLayout = [{
    tableId: "table-3",
    label: "Family head table",
    shape: "head",
    capacity: 12,
    x: 24.5,
    y: 38.25,
    rotation: 90,
  }];
  result.floorFeatures = [{ id: "dance-floor", label: "Dance floor", kind: "dance_floor", x: 32, y: 44, width: 24, height: 18, rotation: 90 }];
  const grandmaAssignment = result.assignments.find((assignment) => assignment.personId === "grandma-chen");
  if (grandmaAssignment) grandmaAssignment.seatId = `${grandmaAssignment.tableId}:seat:2`;
  const message = weddingSeatingOptimizationResultToAfpMessage({
    result,
    metadata: {
      weddingPlanId: "plan-1",
      responseWorkspaceId: "workspace-1",
      supertags: ["custom:wedding"],
    },
    createdAt: "2026-09-26T00:00:00.000Z",
  });

  assert.equal(message.type, "ledger");
  assert.equal(message.kind, "wedding_seating_optimization");
  assert.ok(message.supertags?.includes("topology:wedding_guest_graph"));
  assert.ok(message.supertags?.includes("decisionos:wedding_seating"));
  assert.ok(message.references?.some((reference) => reference.type === "seats_person_at_table" && reference.target === "grandma-chen"));
  assert.ok(message.references?.some((reference) => reference.target === "grandma-chen" && reference.metadata?.seat_id === grandmaAssignment?.seatId));
  assert.equal(message.metadata?.e2ee_required, true);
  assert.equal(message.metadata?.semantic_kind, "wedding_comparison");
  assert.equal(message.content.semantic_object.kind, "wedding_comparison");
  assert.equal(message.content.semantic_object.comparison.title, "Seating draft");
  assert.ok(message.content.semantic_tags.includes("wedding_seating_optimization"));
  assert.equal(message.views[0]?.format, "a2ui");
  assert.equal(message.views[0]?.content.semantic_object.kind, "wedding_comparison");
  assert.equal(Array.isArray(message.content.assignments), true);
  assert.equal(message.content.table_layout[0].shape, "head");
  assert.equal(message.metadata?.table_layout_count, 1);
  assert.equal(message.metadata?.floor_feature_count, 1);
  const restored = weddingSeatingOptimizationResultFromAfpMessage(message);
  assert.equal(restored?.assignments.length, result.assignments.length);
  assert.equal(restored?.assignments.find((assignment) => assignment.personId === "grandma-chen")?.personLabel, "Grandma Chen");
  assert.equal(restored?.assignments.find((assignment) => assignment.personId === "grandma-chen")?.seatId, grandmaAssignment?.seatId);
  assert.equal(restored?.assignments.find((assignment) => assignment.personId === "grandma-chen")?.placementIntent, "manual");
  assert.equal(restored?.assignments.find((assignment) => assignment.personId === "grandma-chen")?.preservePlacement, true);
  assert.deepEqual(restored?.explanationLabels, result.explanationLabels);
  assert.equal(restored?.semanticKind, "wedding_comparison");
  assert.equal(restored?.semanticObject?.comparison?.columns[0]?.label, "Table");
  assert.deepEqual(restored?.tableLayout, result.tableLayout);
  assert.deepEqual(restored?.floorFeatures, result.floorFeatures);
});

test("seating venue context survives AFP persistence without requiring a floor-plan upload", () => {
  const message = weddingSeatingOptimizationResultToAfpMessage({
    result: {
      assignments: [], tableLayout: [], floorFeatures: [], venuePlan: null,
      venueContext: { eventName: "Reception", locationName: "Harbour Bar", venueName: null, vendorId: null, roomName: "Private dining room", arrangementName: "Banquet / seated dining", arrangementCapacity: 90, roomDimensionsMeters: { width: 10, length: 16 } },
      totalScore: 0, hardViolations: [], softSignals: [], explanationLabels: ["Room context saved."], proactiveIssueLabels: [], applyLabel: "Save", alternativeLabel: "Alternative", fingerprint: null,
    },
    metadata: { weddingPlanId: "plan-room", responseWorkspaceId: "workspace-room" },
  });
  assert.equal(message.content.venue_context.location_name, "Harbour Bar");
  assert.deepEqual(weddingSeatingOptimizationResultFromAfpMessage(message)?.venueContext, {
    eventName: "Reception", locationName: "Harbour Bar", venueName: null, vendorId: null, roomName: "Private dining room", arrangementName: "Banquet / seated dining", arrangementCapacity: 90, roomDimensionsMeters: { width: 10, length: 16 },
  });
});

test("buildWeddingSeatingOptimizationResult keeps a saved household together ahead of a soft table preference", () => {
  const result = buildWeddingSeatingOptimizationResult({
    tables: [
      { id: "table-a", label: "Table A", capacity: 10, distanceToExitMeters: 24 },
      { id: "table-b", label: "Table B", capacity: 10, distanceToExitMeters: 6 },
    ],
    people: [
      { id: "alex", label: "Alex Lee", householdId: "lee" },
      { id: "bella", label: "Bella Lee", householdId: "lee", preferredTableFeatures: ["near_exit"] },
    ],
  });
  const alex = result.assignments.find((assignment) => assignment.personId === "alex");
  const bella = result.assignments.find((assignment) => assignment.personId === "bella");

  assert.equal(bella?.tableId, alex?.tableId);
  assert.ok(bella?.reasonLabels.some((label) => /household/i.test(label)));
});

test("a saved blank room is a canonical seating revision with every guest unseated", () => {
  const message = weddingSeatingOptimizationResultToAfpMessage({
    result: {
      assignments: [], tableLayout: [], floorFeatures: [], venuePlan: null,
      totalScore: 0, hardViolations: [], softSignals: [], explanationLabels: ["Blank room saved."], proactiveIssueLabels: [],
      applyLabel: "Save", alternativeLabel: "Alternative", fingerprint: null,
    },
    metadata: { weddingPlanId: "plan-blank", responseWorkspaceId: "workspace-blank" },
  });
  const restored = weddingSeatingOptimizationResultFromAfpMessage(message);
  assert.deepEqual(restored?.assignments, []);
  assert.deepEqual(restored?.tableLayout, []);
});


test("draft leaves guests unassigned instead of overfilling available tables", () => {
  const people: WeddingSeatingPersonNode[] = Array.from({ length: 5 }, (_, index) => ({ id: `capacity-${index}`, label: `Guest ${index}`, rsvpStatus: "Attending" }));
  const result = buildWeddingSeatingOptimizationResult({ people, tables: [{ id: "small", label: "Small", capacity: 2 }] });
  assert.equal(result.assignments.length, 2);
  assert.equal(result.hardViolations.some(item => item.type === "table_capacity"), false);
  assert.ok(result.proactiveIssueLabels.some(label => label.includes("available capacity")));
});
