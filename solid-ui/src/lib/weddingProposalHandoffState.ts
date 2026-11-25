// @locs-version: 1.0
import type { SendAfpMessageInput } from "@/lib/api";
import type { WeddingPlanningMetadata } from "@/lib/weddingPlanningTemplateState";

export const WEDDING_PROPOSAL_HANDOFF_KEY = "omnyid.proposal-handoff.v1";

export type WeddingProposalHandoff = {
  version: 1;
  preparedAt: string;
  proposalWindow: string;
  locationCount: number;
  photographerPlanned: boolean;
  backupPlanned: boolean;
  checklistComplete: boolean;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function boundedCount(value: unknown): number {
  const count = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, Math.min(5, count));
}

/** Reads only the deliberately redacted, short-lived handoff created after “They said yes”. */
export function readWeddingProposalHandoff(storage: Pick<Storage, "getItem" | "removeItem">, now = new Date()): WeddingProposalHandoff | null {
  try {
    const raw = storage.getItem(WEDDING_PROPOSAL_HANDOFF_KEY);
    if (!raw || raw.length > 2_000) return null;
    const source = record(JSON.parse(raw));
    const preparedAt = typeof source.prepared_at === "string" ? source.prepared_at : "";
    const preparedMs = Date.parse(preparedAt);
    if (source.version !== 1 || !Number.isFinite(preparedMs) || preparedMs > now.getTime() + 5 * 60_000 || now.getTime() - preparedMs > 30 * 86_400_000) {
      storage.removeItem(WEDDING_PROPOSAL_HANDOFF_KEY);
      return null;
    }
    return {
      version: 1,
      preparedAt,
      proposalWindow: typeof source.proposal_window === "string" ? source.proposal_window.trim().slice(0, 80) : "",
      locationCount: boundedCount(source.location_count),
      photographerPlanned: source.photographer_planned === true,
      backupPlanned: source.backup_planned === true,
      checklistComplete: source.checklist_complete === true,
    };
  } catch {
    return null;
  }
}

function fingerprint(handoff: WeddingProposalHandoff): string {
  let hash = 2166136261;
  const material = `${handoff.preparedAt}|${handoff.proposalWindow}|${handoff.locationCount}|${handoff.photographerPlanned}|${handoff.backupPlanned}|${handoff.checklistComplete}`;
  for (const character of material) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return `proposal_yes:${(hash >>> 0).toString(36)}`;
}

export function weddingProposalHandoffToAfpSendInput(handoff: WeddingProposalHandoff, metadata: WeddingPlanningMetadata): SendAfpMessageInput {
  const importFingerprint = fingerprint(handoff);
  return {
    id: `wedding_proposal_handoff:${importFingerprint}`,
    thread_id: `wedding_proposal_handoff:${metadata.responseWorkspaceId}`,
    from: "user://wedding-proposal-plan",
    to: ["agent://wedding-planning"],
    timestamp: handoff.preparedAt,
    type: "ledger",
    kind: "wedding_proposal_handoff",
    subtype: "proposal_answer_redacted",
    content: {
      proposal_window: handoff.proposalWindow || null,
      location_ideas_count: handoff.locationCount,
      photographer_planned: handoff.photographerPlanned,
      backup_planned: handoff.backupPlanned,
      checklist_complete: handoff.checklistComplete,
      excluded_private_fields: ["ring_budget", "proposal_notes", "names", "contact_list"],
    },
    supertags: ["template:wedding_planning", "event:wedding", "privacy:private"],
    metadata: {
      ...metadata,
      import_source: "proposal_yes",
      import_fingerprint: importFingerprint,
      privacy_scope: "private",
      account_scoped: true,
    },
    store_in_relational: true,
  };
}

/** Consumes the browser handoff only after the authenticated account ledger accepts it. */
export async function importWeddingProposalHandoff(input: {
  storage: Pick<Storage, "getItem" | "removeItem">;
  metadata: WeddingPlanningMetadata;
  saveProjection: (message: SendAfpMessageInput) => Promise<unknown>;
  now?: Date;
}): Promise<"nothing_to_import" | "imported"> {
  const handoff = readWeddingProposalHandoff(input.storage, input.now);
  if (!handoff) return "nothing_to_import";
  await input.saveProjection(weddingProposalHandoffToAfpSendInput(handoff, input.metadata));
  input.storage.removeItem(WEDDING_PROPOSAL_HANDOFF_KEY);
  return "imported";
}
