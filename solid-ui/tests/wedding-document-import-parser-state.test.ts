import assert from "node:assert/strict";
import test from "node:test";

import {
  weddingDocumentImportInputFromBrowserFile,
  weddingDocumentImportKind,
} from "../src/lib/weddingDocumentImportParserState.ts";

test("document import recognises PDF and Word formats without treating spreadsheets as documents", () => {
  assert.equal(weddingDocumentImportKind({ name: "plan.pdf", type: "application/pdf" } as File), "pdf");
  assert.equal(weddingDocumentImportKind({ name: "guests.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } as File), "docx");
  assert.equal(weddingDocumentImportKind({ name: "old.doc", type: "application/msword" } as File), "legacy_word");
  assert.equal(weddingDocumentImportKind({ name: "guests.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } as File), null);
});

test("legacy Word imports preserve the source for review but never invent seating rows", async () => {
  const file = new File(["legacy guest names"], "guests.doc", { type: "application/msword", lastModified: 1 });
  const parsed = await weddingDocumentImportInputFromBrowserFile(file);
  assert.equal(parsed?.text, "");
  assert.match(parsed?.parserWarningLabels?.[0] ?? "", /retained but not interpreted/i);
  assert.equal("assignments" in (parsed ?? {}), false);
});
