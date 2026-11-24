import type { WeddingSeatingCanvasTable } from "@/lib/weddingSeatingCanvasLayoutState";
import type {
  WeddingSeatingFloorFeature,
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingPersonNode,
} from "@/lib/weddingSeatingOptimizationState";
import { weddingSeatingSeatId } from "@/lib/weddingSeatingSeatAssignmentState";

export type WeddingSeating3DFixture = {
  people: WeddingSeatingPersonNode[];
  tables: WeddingSeatingCanvasTable[];
  assignments: WeddingSeatingOptimizationAssignment[];
  floorFeatures: WeddingSeatingFloorFeature[];
};

export function buildWeddingSeating3DFixture(guestCount: 40 | 120): WeddingSeating3DFixture {
  const tableCapacity = 10;
  const tableCount = Math.ceil(guestCount / tableCapacity);
  const tables = Array.from({ length: tableCount }, (_, index): WeddingSeatingCanvasTable => ({
    id: `fixture-table-${index + 1}`,
    tableId: `fixture-table-${index + 1}`,
    label: `Table ${index + 1}`,
    capacity: tableCapacity,
    shape: index % 3 === 2 ? "rectangle" : "round",
    x: 6 + (index % 4) * 23,
    y: 7 + Math.floor(index / 4) * 25,
    rotation: index % 3 === 2 ? 45 : 0,
  }));
  const people = Array.from({ length: guestCount }, (_, index): WeddingSeatingPersonNode => ({
    id: `fixture-guest-${index + 1}`,
    label: `Guest ${index + 1}`,
    socialGroups: [`fixture-group-${index % 8}`],
  }));
  const assignments = people.map((person, index): WeddingSeatingOptimizationAssignment => {
    const table = tables[Math.floor(index / tableCapacity)]!;
    return {
      personId: person.id,
      personLabel: person.label,
      tableId: table.id,
      tableLabel: table.label,
      seatId: weddingSeatingSeatId(table.id, index % tableCapacity),
      score: 0,
      reasonLabels: ["Fictional performance fixture."],
    };
  });
  return {
    people,
    tables,
    assignments,
    floorFeatures: [{
      id: "fixture-dance-floor",
      label: "Dance floor",
      kind: "dance_floor",
      x: 38,
      y: 34,
      width: 25,
      height: 21,
      rotation: 0,
    }],
  };
}
