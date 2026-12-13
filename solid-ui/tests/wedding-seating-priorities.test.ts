import assert from "node:assert/strict";
import test from "node:test";
import { buildWeddingSeatingOptimizationResult as optimize } from "../src/lib/weddingSeatingOptimizationState";
import { weddingSeatingBookedRoom } from "../src/lib/weddingSeatingBookedRoomState";
import { seatingKeepApartPairs } from "../src/lib/weddingSeatingGuestAppearance";
import { weddingSeatingPrintPack } from "../src/lib/weddingSeatingPrintPack";
import { buildWeddingSeatingRevisionOutput } from "../src/lib/weddingSeatingOutputState";

test("a household reserves enough chairs before alphabetical singleton placement", () => {
  const result = optimize({ people: [{ id: "a", label: "A" }, ...["B", "C", "D"].map((label) => ({ id: label, label, householdId: "family" }))],
    tables: [{ id: "small", label: "A small", capacity: 2 }, { id: "large", label: "B large", capacity: 3 }] });
  assert.equal(result.hardViolations.length, 0);
  assert.deepEqual(result.assignments.filter((p) => p.personId !== "a").map((p) => p.tableId), ["large", "large", "large"]);
});
test("keep-apart outranks household and explains an unavoidable split", () => {
  const result = optimize({ people: [{ id: "a", label: "A", householdId: "h", conflictPersonIds: ["b"] }, { id: "b", label: "B", householdId: "h" }],
    tables: [{ id: "1", label: "1", capacity: 4 }, { id: "2", label: "2", capacity: 4 }] });
  assert.equal(result.hardViolations.length, 0);
  assert.notEqual(result.assignments[0]!.tableId, result.assignments[1]!.tableId);
  assert.ok(result.proactiveIssueLabels.some((label) => label.includes("household could not fit")));
});
test("declined and pending people remain in the input but are not auto seated", () => {
  const result = optimize({ people: [{ id: "a", label: "A", rsvpStatus: "Not attending" }, { id: "b", label: "B", rsvpStatus: "Pending" }, { id: "c", label: "C", rsvpStatus: "Maybe" }], tables: [{ id: "1", label: "1", capacity: 4 }] });
  assert.deepEqual(result.assignments.map((p) => p.personId), ["c"]);
});
test("no table produces a useful unseated explanation rather than a crash", () => {
  assert.match(optimize({ people: [{ id: "a", label: "A" }] }).proactiveIssueLabels[0]!, /needs a table/);
});
test("booked room defaults require evidence and convert feet", () => {
  const bodyText = "Booking status: booked\nVenue: Example\nRoom: Ballroom\nRoom dimensions: 40 x 20 ft";
  assert.equal(weddingSeatingBookedRoom([{ bodyText }])?.roomDimensionsMeters?.width, 12.192);
  assert.equal(weddingSeatingBookedRoom([{ bodyText: bodyText.replace("booked", "open") }]), null);
});
test("pair ids and colours survive guest reordering and reciprocal rules", () => {
  const people = [{ id: "a", label: "A", conflictPersonIds: ["b", "c"] }, { id: "b", label: "B", conflictPersonIds: ["a"] }, { id: "c", label: "C" }];
  assert.deepEqual(seatingKeepApartPairs(people), seatingKeepApartPairs(people.toReversed()));
  assert.equal(seatingKeepApartPairs(people).length, 2);
  assert.notEqual(seatingKeepApartPairs(people)[0]!.color, seatingKeepApartPairs(people)[1]!.color);
});
test("print packs escape names and exclude private relationship reasons", () => {
  const result = optimize({ people: [{ id: "a", label: "<script>unsafe</script>" }], tables: [{ id: "1", label: "1", capacity: 4 }] });
  result.assignments[0]!.reasonLabels = ["PRIVATE REASON"];
  const output = buildWeddingSeatingRevisionOutput({ assignments: result.assignments });
  for (const audience of ["couple", "venue", "caterer"] as const) {
    const pack = weddingSeatingPrintPack(output, result, audience);
    assert.ok(!pack.includes("<script>"));
    assert.ok(!pack.includes("PRIVATE REASON"));
    if (audience === "venue") assert.ok(!pack.includes("unsafe"));
  }
});


test("reviewed Maybe and infant fields survive canonical guest projection", async () => {
  const { buildWeddingGuestBoundaryDraftObjects } = await import("../src/lib/weddingGuestBoundaryDraftState");
  const { buildWeddingGuestTrackingState } = await import("../src/lib/weddingGuestTrackingState");
  const objects = buildWeddingGuestBoundaryDraftObjects({ displayName: "Baby Jones", householdLabel: "Jones", rsvpStatus: "Maybe", ageBand: "infant", personId: "existing-person", invitationId: "existing-invitation", eventId: "reception" });
  const state = buildWeddingGuestTrackingState({ boundaryObjects: objects });
  assert.equal(state.guestRows?.[0]?.rsvpStatus, "Maybe");
  assert.equal(state.guestRows?.[0]?.ageBand, "infant");
  assert.equal(state.guestRows?.[0]?.personId, "existing-person");
  assert.equal(state.guestRows?.[0]?.eventResponses[0]?.invitationId, "existing-invitation");
});

test("poster cards escape initials and caterer counts retain age tiers", () => {
  const result = optimize({ people: [{ id: "a", label: "Baby Jones" }], tables: [{ id: "1", label: "Garden", capacity: 4 }] });
  const output = buildWeddingSeatingRevisionOutput({ assignments: result.assignments });
  output.rows[0]!.ageLabel = "Infant";
  const pack = weddingSeatingPrintPack(output, result, "couple", { paper: "poster", theme: "rose", initials: "<A&B>", showMeals: true });
  assert.match(pack, /size:30in 40in/); assert.match(pack, /&lt;A&amp;B&gt;/); assert.ok(!pack.includes("<A&B>"));
  assert.match(weddingSeatingPrintPack(output, result, "caterer"), /Infant/);
});


test("import does not duplicate a partner already listed as a guest", async () => {
  const { reviewGuestImport, suggestGuestImportMapping } = await import("../src/lib/weddingGuestImportReviewState");
  const rows = reviewGuestImport([["Alex", "Morgan"], ["Morgan", ""]], suggestGuestImportMapping(["Name", "Plus one"]), []);
  assert.equal(rows[0]!.plusOneName, ""); assert.match(rows[0]!.warning, /already listed/);
  assert.equal(rows[1]!.selected, true);
});
