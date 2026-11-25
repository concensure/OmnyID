import type { SendAfpMessageInput } from "@/lib/api";
import { normalizeWeddingPlanningMetadata, safeWeddingLabel } from "@/lib/weddingPlanningTemplateState";

export type WeddingSeatingOutputKind = "alphabetical_finder" | "place_cards" | "caterer_counts" | "venue_layout";

export function weddingSeatingOutputReceiptToAfpSendInput(input: {
  outputKind: WeddingSeatingOutputKind;
  sourceFingerprint: string;
  generatedAt: string;
  metadata?: unknown;
  createdAt?: string;
}): SendAfpMessageInput {
  const metadata = normalizeWeddingPlanningMetadata(input.metadata);
  const createdAt = input.createdAt ?? new Date().toISOString();
  return {
    thread_id: `wedding_seating:${safeWeddingLabel(metadata.responseWorkspaceId)}`,
    from: "system://wedding-planning",
    to: ["agent://wedding-planning"],
    timestamp: createdAt,
    type: "ledger",
    kind: "wedding_seating_output_receipt",
    subtype: "wedding_seating_output_receipt",
    content: {
      ledger_kind: "wedding_seating_output_receipt",
      output_kind: input.outputKind,
      output_action: "downloaded",
      source_seating_fingerprint: input.sourceFingerprint,
      generated_at: input.generatedAt,
      created_at: createdAt,
      markdown: `# Seating output downloaded\n\n${input.outputKind.replaceAll("_", " ")} from seating revision ${input.sourceFingerprint}.`,
    },
    references: [
      { type: "wedding_plan", target: metadata.weddingPlanId, label: "Wedding plan" },
      { type: "response_workspace", target: metadata.responseWorkspaceId, label: "Wedding workspace" },
      { type: "wedding_seating_revision", target: input.sourceFingerprint, label: "Source seating revision" },
    ],
    supertags: [...metadata.supertags, "wedding_seating", "wedding_seating:output_receipt"],
    metadata: { ...metadata, seating_output_receipt: true },
    store_in_relational: true,
  };
}
