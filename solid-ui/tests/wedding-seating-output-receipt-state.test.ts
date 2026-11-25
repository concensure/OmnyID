import assert from "node:assert/strict";
import test from "node:test";

import { weddingSeatingOutputReceiptToAfpSendInput } from "@/lib/weddingSeatingOutputReceiptState";

test("seating output receipts record only output evidence and source revision", () => {
  const input = weddingSeatingOutputReceiptToAfpSendInput({
    outputKind: "venue_layout",
    sourceFingerprint: "revision-nine",
    generatedAt: "2026-11-25T04:00:00Z",
    createdAt: "2026-11-25T04:01:00Z",
    metadata: { weddingPlanId: "plan-one", responseWorkspaceId: "workspace-one" },
  });

  assert.equal(input.kind, "wedding_seating_output_receipt");
  assert.equal(input.content.output_action, "downloaded");
  assert.equal(input.content.source_seating_fingerprint, "revision-nine");
  assert.equal(JSON.stringify(input).includes("guest"), false);
});
