import test from "node:test";
import assert from "node:assert/strict";
import { parseGuestImport, suggestGuestImportMapping, reviewGuestImport } from "../src/lib/weddingGuestImportReviewState";
test("import preserves quoted cells and embedded line breaks", () => {
  assert.deepEqual(parseGuestImport('Name,Meal\n"Smith, Alex","Vegan\nNo nuts"'), [["Name", "Meal"], ["Smith, Alex", "Vegan\nNo nuts"]]);
  assert.throws(() => parseGuestImport('Name\n"Alex'), /unfinished/);
});
test("mapped site exports retain explicit households and flag duplicates", () => {
  const rows = parseGuestImport('First Name,Last Name,Party Name,RSVP Status,Plus One Name\nJosé,García,Garcia,Yes,Sam Garcia\nJose,Garcia,Other,No,');
  const review = reviewGuestImport(rows.slice(1), suggestGuestImportMapping(rows[0]!), []);
  assert.equal(review[0]!.displayName, "José García"); assert.equal(review[0]!.householdLabel, "Garcia"); assert.equal(review[0]!.plusOneName, "Sam Garcia");
  assert.equal(review[0]!.rsvpStatus, "Attending"); assert.equal(review[1]!.selected, false); assert.match(review[1]!.warning, /already present/);
});
test("unknown RSVP is flagged and surnames never invent households", () => {
  const mapping = suggestGuestImportMapping(["Name", "RSVP"]);
  const result = reviewGuestImport([["Alex Smith", "Possibly"], ["Pat Smith", "No"]], mapping, ["Alex Smith"]);
  assert.equal(result[0]!.selected, false); assert.equal(result[1]!.householdLabel, ""); assert.equal(result[1]!.rsvpStatus, "Not attending");
  assert.match(reviewGuestImport([["Alex", "Possibly"]], mapping, [])[0]!.warning, /confirm status/);
});
