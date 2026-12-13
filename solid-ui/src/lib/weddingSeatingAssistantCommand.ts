import { consumeWeddingAssistantWorkspaceCommand } from "@/lib/weddingAssistantWorkspaceCommandState";
import { buildWeddingSeatingChairNodes } from "@/lib/weddingSeatingSeatAssignmentState";
import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type { WeddingSeatingPersonNode } from "@/lib/weddingSeatingOptimizationState";
export function seatingAssistantCommand(context: {
  people: () => readonly WeddingSeatingPersonNode[];
  tables: () => WeddingSeatingCanvasTable[];
  notice: (message: string) => void;
  select: (ids: string[]) => void;
  assign: (ids: string[], tableId: string, seatId: string | null) => void;
  reveal: () => void;
}) {
  function normalizedHint(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function uniqueHintMatch<T>(values: readonly T[], hint: string, label: (value: T) => string): T | null {
    const normalized = normalizedHint(hint);
    const exact = values.filter((value) => normalizedHint(label(value)) === normalized);
    if (exact.length === 1) return exact[0]!;
    const partial = values.filter((value) => normalizedHint(label(value)).includes(normalized));
    return partial.length === 1 ? partial[0]! : null;
  }

  return function applyStagedSeatingCommand(): void {
    const envelope = consumeWeddingAssistantWorkspaceCommand("seating", ["prepare_seating_assignment"]);
    if (!envelope || envelope.command.kind !== "prepare_seating_assignment") return;
    const command = envelope.command;
    const person = uniqueHintMatch(context.people(), command.guestLabel, (value) => value.label);
    const table = uniqueHintMatch(context.tables(), command.tableLabel, (value) => `${value.label} ${value.id}`);
    if (!person) {
      context.notice(`Sprout could not uniquely match “${command.guestLabel}”. Choose the guest from To seat.`);
      return;
    }
    if (!table) {
      context.notice(`Sprout could not uniquely match “${command.tableLabel}”. Choose the table on the plan.`);
      context.select([person.id]);
      return;
    }
    let seatId: string | null = null;
    if (command.seatLabel) {
      const ordinal = Number.parseInt(command.seatLabel.replace(/\D/g, ""), 10);
      const chair = buildWeddingSeatingChairNodes(table).find((candidate) => candidate.ordinal === ordinal);
      if (!chair) {
        context.select([person.id]);
        context.notice(`${table.label} has no ${command.seatLabel}. Choose an available chair; no assignment changed.`);
        return;
      }
      seatId = chair.id;
    }
    context.assign([person.id], table.id, seatId);
    context.notice(`${person.label} is previewed at ${table.label}${seatId ? `, chair ${seatId.split(":").at(-1)}` : ""}. This is unsaved; review the plan and choose Save visual seating plan to confirm it.`);
    context.reveal();
  };
}
