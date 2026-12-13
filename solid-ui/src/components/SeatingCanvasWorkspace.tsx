import { createEffect, createMemo, createSignal, For, lazy, onCleanup, onMount, Show, Suspense } from "solid-js";
import { WeddingInlineHelpNote } from "@/components/WeddingInlineHelpNote";
import { WeddingSeatingCanvasGuestButton } from "@/components/WeddingSeatingCanvasGuestButton";
import { WeddingSeatingCanvasPalette } from "@/components/WeddingSeatingCanvasPalette";
import { WeddingSeatingCanvasIcon, WEDDING_SEATING_FLOOR_ICON, WEDDING_SEATING_TABLE_ICON } from "@/components/WeddingSeatingCanvasIcon";
import { draggedWeddingSeatingGuestIds, type DraftFlightChip, type SeatingCanvasSnapshot, weddingSeatingTableBodyClass } from "@/lib/weddingSeatingCanvasInteractionState";
import { WeddingSeatingVenuePlanControls } from "@/components/WeddingSeatingVenuePlanControls";
import { WeddingSeatingVenueContextControls } from "@/components/WeddingSeatingVenueContextControls";
import { apiUrlForPath } from "@/lib/api";
import {
  buildWeddingSeatingCanvasTables,
  findWeddingSeatingCanvasOpenPosition,
  normalizeWeddingSeatingCanvasTables,
  normalizeWeddingSeatingFloorFeatures,
  resizeWeddingSeatingCanvasTable,
  rotateWeddingSeatingCanvasTable,
  WEDDING_SEATING_TABLE_PRESETS,
  weddingSeatingTableLayout,
  type WeddingSeatingCanvasTable,
} from "@/lib/weddingSeatingCanvasLayoutState";
import { weddingAccountScopedStorageKey } from "@/lib/weddingLocalAccountScope";
import { buildWeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";
import { weddingSeating3DPreviewEnabled } from "@/lib/weddingSeating3DPreviewFlagState";
import { buildWeddingSeating3DRevealState } from "@/lib/weddingSeating3DRevealState";
import {
  applyWeddingSeatingSeatDrop,
  buildWeddingSeatingChairNodes,
  reconcileWeddingSeatingCanvasAssignments,
  weddingSeatingAssignmentHasResolvedSeat,
  weddingSeatingHighestOccupiedSeatOrdinal,
} from "@/lib/weddingSeatingSeatAssignmentState";
import type {
  WeddingSeatingOptimizationAssignment,
  WeddingSeatingFloorFeature,
  WeddingSeatingOptimizationResult,
  WeddingSeatingPersonNode,
  WeddingSeatingTableLayout,
  WeddingSeatingTableNode,
  WeddingSeatingVenuePlan,
  WeddingSeatingVenueContext,
} from "@/lib/weddingSeatingOptimizationState";
import { weddingSeatingOptimizationFingerprint } from "@/lib/weddingSeatingOptimizationState";
import {
  buildWeddingSeatingWalkwayPlanningAids,
  snapWeddingSeatingCanvasTablePosition,
  type WeddingSeatingSnapResult,
} from "@/lib/weddingSeatingPlanningAidState";
import { buildWeddingSeatingCalibratedPlanningChecks, validWeddingSeatingVenuePlan } from "@/lib/weddingSeatingVenuePlanState";
import {
  buildWeddingSeatingDraftPreview,
  buildWeddingSeatingManualPlacementReview,
  buildWeddingSeatingViolationConnectors,
  buildWeddingSeatingViolationMarkers,
  weddingSeatingTableOccupancy,
} from "@/lib/weddingSeatingCanvasPreviewState";
import {
  consumeWeddingAssistantWorkspaceCommand,
  WEDDING_ASSISTANT_WORKSPACE_COMMAND_EVENT,
} from "@/lib/weddingAssistantWorkspaceCommandState";

const WeddingSeating3DPreview = lazy(() => import("@/components/WeddingSeating3DPreview"));

const GUEST_DRAG_TYPE = "application/x-omnyid-wedding-guests";

export function WeddingSeatingCanvas(props: {
  workspaceId: string;
  people: readonly WeddingSeatingPersonNode[];
  tables: readonly WeddingSeatingTableNode[];
  result: WeddingSeatingOptimizationResult | null;
  draftResult?: WeddingSeatingOptimizationResult | null;
  saving?: boolean;
  allowVenuePlanEditing?: boolean;
  onApply: (result: WeddingSeatingOptimizationResult) => void;
  onReviewAssignments?: (
    assignments: readonly WeddingSeatingOptimizationAssignment[],
    tables: readonly WeddingSeatingCanvasTable[],
  ) => WeddingSeatingOptimizationResult | null;
}) {
  const [tables, setTables] = createSignal<WeddingSeatingCanvasTable[]>([]);
  const [floorFeatures, setFloorFeatures] = createSignal<WeddingSeatingFloorFeature[]>([]);
  const [assignments, setAssignments] = createSignal<WeddingSeatingOptimizationAssignment[]>([]);
  const [venuePlan, setVenuePlan] = createSignal<WeddingSeatingVenuePlan | null>(null);
  const [venueContext, setVenueContext] = createSignal<WeddingSeatingVenueContext | null>(null);
  const [selectedPersonIds, setSelectedPersonIds] = createSignal<string[]>([]);
  const [hoveredPersonId, setHoveredPersonId] = createSignal<string | null>(null);
  const [draggedPersonIds, setDraggedPersonIds] = createSignal<string[]>([]);
  const [seatDropTarget, setSeatDropTarget] = createSignal<{ tableId: string; seatId: string | null; valid: boolean; label: string } | null>(null);
  const [draggingTableId, setDraggingTableId] = createSignal<string | null>(null);
  const [zoom, setZoom] = createSignal(1);
  const [pan, setPan] = createSignal({ x: 0, y: 0 });
  const [fullscreen, setFullscreen] = createSignal(false);
  const [show3D, setShow3D] = createSignal(false);
  const [showGuide, setShowGuide] = createSignal(true);
  const [snapAndAlign, setSnapAndAlign] = createSignal(true);
  const [showWalkwayAids, setShowWalkwayAids] = createSignal(true);
  const [showTablePalette, setShowTablePalette] = createSignal(false);
  const [showAreaPalette, setShowAreaPalette] = createSignal(false);
  const [guestSearch, setGuestSearch] = createSignal("");
  const [guestGroupFilter, setGuestGroupFilter] = createSignal<string>("all");
  const [lockedTableIds, setLockedTableIds] = createSignal<string[]>([]);
  const [drawingCustomArea, setDrawingCustomArea] = createSignal(false);
  const [activeAlignment, setActiveAlignment] = createSignal<WeddingSeatingSnapResult | null>(null);
  const [canvasNotice, setCanvasNotice] = createSignal("Select a guest to begin.");
  const [undoStack, setUndoStack] = createSignal<SeatingCanvasSnapshot[]>([]);
  const [redoStack, setRedoStack] = createSignal<SeatingCanvasSnapshot[]>([]);
  const [draftSnapshot, setDraftSnapshot] = createSignal<SeatingCanvasSnapshot | null>(null);
  const [draftStatus, setDraftStatus] = createSignal<"idle" | "animating" | "previewing">("idle");
  const [arrivingPersonIds, setArrivingPersonIds] = createSignal<string[]>([]);
  const [draftFlights, setDraftFlights] = createSignal<DraftFlightChip[]>([]);
  const [draftFlightsStarted, setDraftFlightsStarted] = createSignal(false);
  const [manualReview, setManualReview] = createSignal<WeddingSeatingOptimizationResult | null>(null);
  const [manualReviewLabels, setManualReviewLabels] = createSignal<string[]>([]);
  let viewport: HTMLDivElement | undefined;
  let previewTrigger: HTMLButtonElement | undefined;
  let initializedFor = "";
  let draftFlightTimer: number | undefined;
  let draftFlightFrame: number | undefined;
  let panStart: { clientX: number; clientY: number; x: number; y: number } | null = null;
  const householdGroups = createMemo(() => {
    const groups = new Map<string, WeddingSeatingPersonNode[]>();
    for (const person of props.people) {
      const householdId = person.householdId?.trim();
      if (!householdId) continue;
      groups.set(householdId, [...(groups.get(householdId) ?? []), person]);
    }
    return Array.from(groups.values()).filter((members) => members.length > 1).slice(0, 8);
  });
  const socialGroups = createMemo(() => {
    const groups = new Map<string, WeddingSeatingPersonNode[]>();
    for (const person of props.people) for (const group of person.socialGroups ?? []) {
      const clean = group.trim();
      if (clean) groups.set(clean, [...(groups.get(clean) ?? []), person]);
    }
    return Array.from(groups.entries()).filter(([, members]) => members.length > 1).slice(0, 12);
  });

  createEffect(() => {
    const fingerprint = props.result?.fingerprint
      ?? `${props.people.map((person) => person.id).join("|")}:${props.tables.map((table) => table.id).join("|")}`;
    if (initializedFor === fingerprint) return;
    initializedFor = fingerprint;
    const hasSavedCanvas = Boolean(props.result && ((props.result.tableLayout?.length ?? 0) > 0 || props.result.assignments.length > 0 || (props.result.floorFeatures?.length ?? 0) > 0 || props.result.venuePlan));
    const recoveredTables = hasSavedCanvas ? buildWeddingSeatingCanvasTables(props.tables, props.result) : [];
    setTables(recoveredTables);
    setAssignments(hasSavedCanvas ? reconcileWeddingSeatingCanvasAssignments({
      assignments: props.result?.assignments ?? [], people: props.people, tables: recoveredTables,
    }) : []);
    setFloorFeatures(hasSavedCanvas ? normalizeWeddingSeatingFloorFeatures(props.result?.floorFeatures ?? []) : []);
    setVenuePlan(hasSavedCanvas ? props.result?.venuePlan ?? null : null);
    setVenueContext(hasSavedCanvas ? props.result?.venueContext ?? null : null);
    setUndoStack([]);
    setRedoStack([]);
    setDraftSnapshot(null);
    setDraftStatus("idle");
    setArrivingPersonIds([]);
    setDraftFlights([]);
    setDraftFlightsStarted(false);
    setManualReview(null);
    setManualReviewLabels([]);
  });

  function canvasSnapshot(): SeatingCanvasSnapshot {
    return {
      tables: tables().map((table) => ({ ...table })),
      floorFeatures: floorFeatures().map((feature) => ({ ...feature })),
      assignments: assignments().map((assignment) => ({ ...assignment, reasonLabels: [...assignment.reasonLabels] })),
      venuePlan: venuePlan() ? structuredClone(venuePlan()) : null,
      venueContext: venueContext() ? structuredClone(venueContext()) : null,
    };
  }

  function restoreCanvasSnapshot(snapshot: SeatingCanvasSnapshot): void {
    const recoveredTables = normalizeWeddingSeatingCanvasTables(snapshot.tables);
    setTables(recoveredTables);
    setFloorFeatures(normalizeWeddingSeatingFloorFeatures(snapshot.floorFeatures));
    setAssignments(reconcileWeddingSeatingCanvasAssignments({
      assignments: snapshot.assignments, people: props.people, tables: recoveredTables,
    }));
    setVenuePlan(snapshot.venuePlan ? structuredClone(snapshot.venuePlan) : null);
    setVenueContext(snapshot.venueContext ? structuredClone(snapshot.venueContext) : null);
    setSelectedPersonIds([]);
  }

  function recordCanvasEdit(): void {
    const current = canvasSnapshot();
    setUndoStack((history) => [...history.slice(-49), current]);
    setRedoStack([]);
  }

  function undoCanvasEdit(): void {
    const history = undoStack();
    const previous = history.at(-1);
    if (!previous) return;
    setRedoStack((future) => [...future.slice(-49), canvasSnapshot()]);
    setUndoStack(history.slice(0, -1));
    restoreCanvasSnapshot(previous);
    setManualReview(null);
    setManualReviewLabels([]);
    setCanvasNotice("Last unsaved seating edit undone.");
  }

  function redoCanvasEdit(): void {
    const future = redoStack();
    const next = future.at(-1);
    if (!next) return;
    setUndoStack((history) => [...history.slice(-49), canvasSnapshot()]);
    setRedoStack(future.slice(0, -1));
    restoreCanvasSnapshot(next);
    setManualReview(null);
    setManualReviewLabels([]);
    setCanvasNotice("Unsaved seating edit redone.");
  }

  const assignedIds = createMemo(() => new Set(assignments().map((assignment) => assignment.personId)));
  const unassigned = createMemo(() => props.people.filter((person) => !assignedIds().has(person.id)));
  const visibleUnassigned = createMemo(() => {
    const query = guestSearch().trim().toLowerCase();
    const group = guestGroupFilter();
    return unassigned().filter((person) => {
      const searchable = [person.label, person.relationshipLabel, person.weddingPartyRole, ...(person.socialGroups ?? [])]
        .filter(Boolean).join(" ").toLowerCase();
      return (!query || searchable.includes(query)) && (group === "all" || (person.socialGroups ?? []).includes(group));
    });
  });
  const hasUnsavedEdits = createMemo(() => undoStack().length > 0 || draftStatus() !== "idle");
  const hovered = createMemo(() => props.people.find((person) => person.id === hoveredPersonId()) ?? null);
  const peopleAt = (tableId: string) => assignments().filter((assignment) => assignment.tableId === tableId);
  const walkwayAids = createMemo(() => buildWeddingSeatingWalkwayPlanningAids(tables()));
  const calibratedChecks = createMemo(() => buildWeddingSeatingCalibratedPlanningChecks({
    plan: venuePlan(),
    tables: weddingSeatingTableLayout(tables()),
  }));
  const walkwayTableIds = createMemo(() => new Set(walkwayAids().flatMap((aid) => [aid.firstTableId, aid.secondTableId])));
  const draftPreview = createMemo(() => props.draftResult ? buildWeddingSeatingDraftPreview({
    candidate: props.draftResult,
    tables: tables(),
  }) : null);
  const displayedRuleResult = createMemo(() => draftStatus() === "previewing"
    ? props.draftResult
    : manualReview() ?? props.result);
  const violationMarkers = createMemo(() => buildWeddingSeatingViolationMarkers(displayedRuleResult()?.hardViolations ?? []));
  const violationTableIds = createMemo(() => new Set(violationMarkers().tableIds));
  const violationPersonIds = createMemo(() => new Set(violationMarkers().personIds));
  const violationConnectors = createMemo(() => buildWeddingSeatingViolationConnectors({
    links: violationMarkers().links,
    assignments: assignments(),
    tables: tables(),
  }));
  const previewEnabled = weddingSeating3DPreviewEnabled(import.meta.env);
  const previewProjection = createMemo(() => {
    const result = {
      assignments: assignments(),
      tableLayout: weddingSeatingTableLayout(tables()),
      floorFeatures: floorFeatures(),
      venuePlan: venuePlan(),
      venueContext: venueContext(),
    };
    return buildWeddingSeating3DProjection({
      assignments: result.assignments,
      people: props.people,
      tables: tables(),
      floorFeatures: result.floorFeatures,
      fingerprint: weddingSeatingOptimizationFingerprint(result),
    });
  });
  const revealState = createMemo(() => buildWeddingSeating3DRevealState(previewProjection()));

  const fitCanvas = () => {
    if (!viewport) return;
    const next = Math.min((viewport.clientWidth - 20) / 960, (viewport.clientHeight - 20) / 620, 1.35);
    setZoom(Math.max(0.32, next));
    setPan({ x: 0, y: 0 });
  };

  onMount(() => {
    try {
      setShowGuide(localStorage.getItem(weddingAccountScopedStorageKey(`omnyid.wedding.seating.guide.${props.workspaceId}`)) !== "dismissed");
    } catch { /* storage is optional */ }
    fitCanvas();
    const observer = new ResizeObserver(fitCanvas);
    if (viewport) observer.observe(viewport);
    const applyCommand = () => applyStagedSeatingCommand();
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedEdits()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener(WEDDING_ASSISTANT_WORKSPACE_COMMAND_EVENT, applyCommand);
    window.addEventListener("beforeunload", warnBeforeLeave);
    window.queueMicrotask(applyCommand);
    onCleanup(() => {
      observer.disconnect();
      window.removeEventListener(WEDDING_ASSISTANT_WORKSPACE_COMMAND_EVENT, applyCommand);
      window.removeEventListener("beforeunload", warnBeforeLeave);
      if (draftFlightTimer !== undefined) window.clearTimeout(draftFlightTimer);
      if (draftFlightFrame !== undefined) window.cancelAnimationFrame(draftFlightFrame);
    });
  });
  createEffect(() => { if (fullscreen()) requestAnimationFrame(fitCanvas); });

  function addTable(shape: WeddingSeatingTableLayout["shape"]): void {
    recordCanvasEdit();
    const index = tables().length + 1;
    const preset = WEDDING_SEATING_TABLE_PRESETS[shape];
    const id = canvasEntityId("canvas-table");
    const position = findWeddingSeatingCanvasOpenPosition(tables());
    setTables((current) => [...current, {
      id,
      tableId: id,
      label: `${preset.label} ${index}`,
      capacity: preset.capacity,
      shape,
      ...position,
      rotation: 0,
    }]);
    setShowTablePalette(false);
    setCanvasNotice(`${preset.label} added with ${preset.capacity} seats. Drag it into place.`);
  }

  function updateTable(tableId: string, update: (table: WeddingSeatingCanvasTable) => WeddingSeatingCanvasTable): void {
    setTables((current) => current.map((table) => table.id === tableId ? update(table) : table));
  }

  function randomUnit(): number {
    if (globalThis.crypto?.getRandomValues) {
      const value = new Uint32Array(1);
      globalThis.crypto.getRandomValues(value);
      return value[0]! / 0x1_0000_0000;
    }
    return Math.random();
  }

  function canvasEntityId(prefix: string): string {
    const uuid = globalThis.crypto?.randomUUID?.();
    return uuid ? `${prefix}-${uuid}` : `${prefix}-${Date.now()}-${Math.floor(randomUnit() * 0x1_0000_0000).toString(36)}`;
  }

  function addFloorFeature(kind: WeddingSeatingFloorFeature["kind"], label: string, width = 18, height = 12): void {
    if (kind === "dance_floor" && floorFeatures().some((floor) => floor.kind === "dance_floor")) {
      setCanvasNotice("A dance floor is already on the plan. Drag it to reposition it.");
      return;
    }
    recordCanvasEdit();
    const position = findWeddingSeatingCanvasOpenPosition(tables(), { offset: (floorFeatures().length % 5) * 3 });
    setFloorFeatures((current) => [...current, {
      id: canvasEntityId(kind),
      label,
      kind,
      x: position.x,
      y: position.y,
      width,
      height,
      rotation: 0,
    }]);
    setShowAreaPalette(false);
    setCanvasNotice(`${label} added. Drag or resize it before saving.`);
  }

  function beginCustomArea(): void {
    setShowAreaPalette(false);
    setDrawingCustomArea(true);
    setCanvasNotice("Draw the custom area on the room canvas: drag from one corner to the other.");
  }

  function assignMany(personIds: readonly string[], tableId: string, seatId: string | null = null): void {
    const table = tables().find((item) => item.id === tableId);
    if (!table) return;
    const result = applyWeddingSeatingSeatDrop({
      assignments: assignments(),
      people: props.people,
      tables: tables(),
      personIds,
      targetTableId: tableId,
      targetSeatId: seatId,
      random: randomUnit,
    });
    if (result.acceptedPersonIds.length > 0) recordCanvasEdit();
    setAssignments(result.assignments);
    setSeatDropTarget(null);
    setDraggedPersonIds([]);
    if (result.acceptedPersonIds.length > 0) setSelectedPersonIds([]);
    const reviewed = result.acceptedPersonIds.length > 0
      ? props.onReviewAssignments?.(result.assignments, tables()) ?? null
      : null;
    const review = reviewed ? buildWeddingSeatingManualPlacementReview({
      violations: reviewed.hardViolations,
      personIds: result.acceptedPersonIds,
      tableId,
    }) : null;
    setManualReview(review ? reviewed : null);
    setManualReviewLabels(review?.labels ?? []);
    if (review) {
      setCanvasNotice(`${review.labels[0]} The placement is still unsaved; undo it or choose another chair.`);
    } else if (result.swappedPersonId) {
      const swappedLabel = props.people.find((person) => person.id === result.swappedPersonId)?.label ?? "the seated guest";
      setCanvasNotice(`Seats swapped at ${table.label}; ${swappedLabel} moved to the released chair.`);
    } else if (result.status === "occupied") {
      setCanvasNotice("That chair is occupied. Move a guest who already has a chair there to swap them, or choose an empty chair.");
    } else if (result.status === "invalid" && seatId) {
      setCanvasNotice("Choose one guest for a particular chair. Drop multiple selected guests on the table instead.");
    } else if (result.acceptedPersonIds.length > 0) {
      const chairLabel = seatId ? "the chosen chair" : "available chairs";
      setCanvasNotice(`${result.acceptedPersonIds.length} guest${result.acceptedPersonIds.length === 1 ? "" : "s"} placed in ${chairLabel} at ${table.label}.`);
    } else {
      setCanvasNotice(`${table.label} is full. Increase its seats, move a guest, or choose another table.`);
    }
  }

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

  function applyStagedSeatingCommand(): void {
    const envelope = consumeWeddingAssistantWorkspaceCommand("seating", ["prepare_seating_assignment"]);
    if (!envelope || envelope.command.kind !== "prepare_seating_assignment") return;
    const command = envelope.command;
    const person = uniqueHintMatch(props.people, command.guestLabel, (value) => value.label);
    const table = uniqueHintMatch(tables(), command.tableLabel, (value) => `${value.label} ${value.id}`);
    if (!person) {
      setCanvasNotice(`Sprout could not uniquely match “${command.guestLabel}”. Choose the guest from To seat.`);
      return;
    }
    if (!table) {
      setCanvasNotice(`Sprout could not uniquely match “${command.tableLabel}”. Choose the table on the plan.`);
      setSelectedPersonIds([person.id]);
      return;
    }
    let seatId: string | null = null;
    if (command.seatLabel) {
      const ordinal = Number.parseInt(command.seatLabel.replace(/\D/g, ""), 10);
      const chair = buildWeddingSeatingChairNodes(table).find((candidate) => candidate.ordinal === ordinal);
      if (!chair) {
        setSelectedPersonIds([person.id]);
        setCanvasNotice(`${table.label} has no ${command.seatLabel}. Choose an available chair; no assignment changed.`);
        return;
      }
      seatId = chair.id;
    }
    assignMany([person.id], table.id, seatId);
    setCanvasNotice(`${person.label} is previewed at ${table.label}${seatId ? `, chair ${seatId.split(":").at(-1)}` : ""}. This is unsaved; review the plan and choose Save visual seating plan to confirm it.`);
    viewport?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function unseatSelected(): void {
    const ids = selectedPersonIds();
    if (ids.length === 0) return;
    recordCanvasEdit();
    setAssignments((current) => current.filter((assignment) => !ids.includes(assignment.personId)));
    setCanvasNotice(`${ids.length} guest${ids.length === 1 ? "" : "s"} moved back to the unseated list.`);
    setSelectedPersonIds([]);
  }

  function dismissGuide(): void {
    setShowGuide(false);
    try {
      localStorage.setItem(weddingAccountScopedStorageKey(`omnyid.wedding.seating.guide.${props.workspaceId}`), "dismissed");
    } catch { /* storage is optional */ }
  }

  function renameTable(tableId: string, label: string): void {
    const cleanLabel = label.trim().slice(0, 80) || "Untitled table";
    const currentLabel = tables().find((table) => table.id === tableId)?.label;
    if (currentLabel === cleanLabel) return;
    recordCanvasEdit();
    updateTable(tableId, (table) => ({ ...table, label: cleanLabel }));
    setAssignments((current) => current.map((assignment) => assignment.tableId === tableId
      ? { ...assignment, tableLabel: cleanLabel }
      : assignment));
  }

  function moveTable(event: PointerEvent, tableId: string): void {
    if (!viewport || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const table = tables().find((item) => item.id === tableId);
    if (!table) return;
    if (lockedTableIds().includes(tableId)) {
      setCanvasNotice(`${table.label} is locked. Use its Unlock control before dragging it.`);
      return;
    }
    const startX = event.clientX;
    const startY = event.clientY;
    const start = { x: table.x, y: table.y };
    setDraggingTableId(tableId);
    let frame = 0;
    let latestSnap: WeddingSeatingSnapResult | null = null;
    let changed = false;
    const onMove = (move: PointerEvent) => {
      const dx = (move.clientX - startX) / Math.max(zoom(), 0.1) / 960 * 100;
      const dy = (move.clientY - startY) / Math.max(zoom(), 0.1) / 620 * 100;
      const rawX = Math.max(0, Math.min(82, start.x + dx));
      const rawY = Math.max(0, Math.min(76, start.y + dy));
      latestSnap = snapAndAlign() ? snapWeddingSeatingCanvasTablePosition({
        tableId,
        x: rawX,
        y: rawY,
        tables: tables(),
      }) : { x: rawX, y: rawY, alignedXWith: null, alignedYWith: null };
      setActiveAlignment(latestSnap);
      if (!changed) {
        changed = true;
        recordCanvasEdit();
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => updateTable(tableId, (item) => ({
        ...item,
        x: latestSnap?.x ?? rawX,
        y: latestSnap?.y ?? rawY,
      })));
    };
    const onUp = () => {
      cancelAnimationFrame(frame);
      setDraggingTableId(null);
      setActiveAlignment(null);
      const alignments = [latestSnap?.alignedXWith, latestSnap?.alignedYWith].filter(Boolean);
      if (changed && alignments.length > 0) setCanvasNotice(`${table.label} aligned with ${[...new Set(alignments)].join(" and ")}. Confirm real dimensions with the venue.`);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // A drag update replaces the table value. Keep the gesture on a stable
    // target so reconciliation cannot discard pointer capture after one move.
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  }

  function moveFloor(event: PointerEvent, floorId: string): void {
    if (!viewport || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const floor = floorFeatures().find((item) => item.id === floorId);
    if (!floor) return;
    const startX = event.clientX;
    const startY = event.clientY;
    let changed = false;
    const onMove = (move: PointerEvent) => {
      const dx = (move.clientX - startX) / Math.max(zoom(), 0.1) / 960 * 100;
      const dy = (move.clientY - startY) / Math.max(zoom(), 0.1) / 620 * 100;
      if (!changed) {
        changed = true;
        recordCanvasEdit();
      }
      setFloorFeatures((current) => current.map((item) => item.id === floorId ? {
        ...item,
        x: Math.max(0, Math.min(88, floor.x + dx)),
        y: Math.max(0, Math.min(84, floor.y + dy)),
      } : item));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  }

  function startGuestDrag(event: DragEvent, person: WeddingSeatingPersonNode, selected: boolean): void {
    event.stopPropagation();
    const ids = selected ? selectedPersonIds() : [person.id];
    setDraggedPersonIds(ids);
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(GUEST_DRAG_TYPE, JSON.stringify(ids));
    event.dataTransfer.setData("text/plain", ids.join(","));
  }

  function guestButton(person: WeddingSeatingPersonNode, compact = false, unresolved = false) {
    return <WeddingSeatingCanvasGuestButton
      person={person} compact={compact} unresolved={unresolved} selected={selectedPersonIds().includes(person.id)}
      onStartDrag={(event, guest) => startGuestDrag(event, guest, selectedPersonIds().includes(guest.id))}
      onEndDrag={() => { setDraggedPersonIds([]); setSeatDropTarget(null); }} onHover={setHoveredPersonId}
      onToggle={(personId) => setSelectedPersonIds((current) => current.includes(personId) ? current.filter((id) => id !== personId) : [...current, personId])}
    />;
  }

  function rotateTable(table: WeddingSeatingCanvasTable, direction: -1 | 1): void {
    recordCanvasEdit();
    const rotated = rotateWeddingSeatingCanvasTable(table, direction);
    updateTable(table.id, () => rotated);
    setCanvasNotice(`${table.label} rotated to ${rotated.rotation} degrees.`);
  }

  function changeCapacity(table: WeddingSeatingCanvasTable, change: -1 | 1): void {
    const minimumCapacity = Math.max(
      1,
      peopleAt(table.id).length,
      weddingSeatingHighestOccupiedSeatOrdinal(assignments(), table.id),
    );
    if (change < 0 && table.capacity <= minimumCapacity) {
      setCanvasNotice(`Move guests from ${table.label} before removing that chair.`);
      return;
    }
    const resized = resizeWeddingSeatingCanvasTable(table, change);
    recordCanvasEdit();
    updateTable(table.id, () => resized);
    setCanvasNotice(`${table.label} now has ${resized.capacity} seats.`);
  }

  function removeTable(table: WeddingSeatingCanvasTable): void {
    recordCanvasEdit();
    const displaced = peopleAt(table.id).length;
    setTables((current) => current.filter((item) => item.id !== table.id));
    setAssignments((current) => current.filter((assignment) => assignment.tableId !== table.id));
    setLockedTableIds((current) => current.filter((id) => id !== table.id));
    setCanvasNotice(`${table.label} removed${displaced ? `; ${displaced} guest${displaced === 1 ? " is" : "s are"} back in To seat` : ""}.`);
  }

  function duplicateTable(table: WeddingSeatingCanvasTable): void {
    recordCanvasEdit();
    const id = canvasEntityId("canvas-table");
    const position = findWeddingSeatingCanvasOpenPosition(tables(), { offset: 3 });
    setTables((current) => [...current, { ...table, id, tableId: id, label: `${table.label} copy`, ...position }]);
    setCanvasNotice(`${table.label} duplicated in open space. It has no guest assignments yet.`);
  }

  function toggleTableLock(table: WeddingSeatingCanvasTable): void {
    setLockedTableIds((current) => current.includes(table.id) ? current.filter((id) => id !== table.id) : [...current, table.id]);
    setCanvasNotice(`${table.label} ${lockedTableIds().includes(table.id) ? "unlocked" : "locked"} for this editing session.`);
  }

  function nudgeTable(table: WeddingSeatingCanvasTable, x: number, y: number): void {
    if (lockedTableIds().includes(table.id)) {
      setCanvasNotice(`${table.label} is locked. Unlock it before moving it.`);
      return;
    }
    recordCanvasEdit();
    updateTable(table.id, (item) => ({ ...item, x: Math.max(0, Math.min(82, item.x + x)), y: Math.max(0, Math.min(76, item.y + y)) }));
    setCanvasNotice(`${table.label} moved with the keyboard. Save when the room feels right.`);
  }

  function previewSeatDrop(personIds: readonly string[], tableId: string, seatId: string | null): void {
    const result = applyWeddingSeatingSeatDrop({
      assignments: assignments(), people: props.people, tables: tables(), personIds, targetTableId: tableId, targetSeatId: seatId, random: () => 0,
    });
    const valid = result.status === "assigned" && result.acceptedPersonIds.length === personIds.length;
    const label = valid ? "Drop will place guests here" : result.status === "full" ? "Table is full" : result.status === "occupied" ? "Chair is occupied — only a seated guest can swap" : "Choose one guest for this chair";
    setSeatDropTarget({ tableId, seatId, valid, label });
  }

  function previewDraft(): void {
    const candidate = props.draftResult;
    const preview = draftPreview();
    if (!candidate || !preview) {
      setCanvasNotice("Draft seating is not ready yet.");
      return;
    }
    if (tables().length === 0) {
      setCanvasNotice("Add and position tables before previewing a draft seating plan.");
      return;
    }
    if (candidate.hardViolations.length > 0) {
      setCanvasNotice(`${candidate.hardViolations.length} required seating check${candidate.hardViolations.length === 1 ? "" : "s"} needs review before a draft can be previewed.`);
      return;
    }
    setDraftSnapshot(canvasSnapshot());
    setManualReview(null);
    setManualReviewLabels([]);
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const flights = preview.assignments.flatMap((assignment, index): DraftFlightChip[] => {
      const table = tables().find((item) => item.id === assignment.tableId);
      const chair = table ? buildWeddingSeatingChairNodes(table).find((item) => item.id === assignment.seatId) : null;
      if (!table || !chair) return [];
      const person = props.people.find((item) => item.id === assignment.personId);
      return [{
        personId: assignment.personId,
        label: person?.label ?? assignment.personLabel,
        from: { x: 22 + (index % 3) * 70, y: 584 - Math.floor(index / 3) % 2 * 32 },
        to: { x: table.x * 9.6 + 160 + chair.x, y: table.y * 6.2 + 112 + chair.y },
        delayMs: Math.min(45 * index, 360),
      }];
    });
    const settle = () => {
      setAssignments(preview.assignments);
      setDraftStatus("previewing");
      setDraftFlights([]);
      setDraftFlightsStarted(false);
      setArrivingPersonIds(preview.mappedPersonIds);
      window.setTimeout(() => setArrivingPersonIds([]), 850);
      setCanvasNotice(`Draft preview placed ${preview.mappedPersonIds.length} guest${preview.mappedPersonIds.length === 1 ? "" : "s"}${preview.unmatchedPersonIds.length ? `; ${preview.unmatchedPersonIds.length} remain in the unseated tray` : ""}. It is not saved.`);
    };
    if (reducedMotion || flights.length === 0) {
      settle();
      return;
    }
    setDraftStatus("animating");
    setDraftFlights(flights);
    setDraftFlightsStarted(false);
    draftFlightFrame = window.requestAnimationFrame(() => {
      setDraftFlightsStarted(true);
      draftFlightFrame = undefined;
    });
    draftFlightTimer = window.setTimeout(() => {
      draftFlightTimer = undefined;
      settle();
    }, Math.min(900, 480 + Math.max(0, flights.length - 1) * 45));
  }

  function discardDraft(): void {
    const snapshot = draftSnapshot();
    if (snapshot) restoreCanvasSnapshot(snapshot);
    setDraftSnapshot(null);
    setDraftStatus("idle");
    setArrivingPersonIds([]);
    if (draftFlightTimer !== undefined) window.clearTimeout(draftFlightTimer);
    if (draftFlightFrame !== undefined) window.cancelAnimationFrame(draftFlightFrame);
    draftFlightTimer = undefined;
    draftFlightFrame = undefined;
    setDraftFlights([]);
    setDraftFlightsStarted(false);
    setManualReview(null);
    setManualReviewLabels([]);
    setCanvasNotice("Draft preview discarded. Your saved layout has not changed.");
  }

  function save(): void {
    const base = props.result;
    if (venuePlan() && !validWeddingSeatingVenuePlan(venuePlan())) {
      setCanvasNotice("Record a real known distance on the venue plan before saving this seating revision.");
      return;
    }
    const repairedAssignments = reconcileWeddingSeatingCanvasAssignments({
      assignments: assignments(), people: props.people, tables: tables(),
    });
    setAssignments(repairedAssignments);
    props.onApply({
      assignments: repairedAssignments,
      tableLayout: weddingSeatingTableLayout(tables()),
      floorFeatures: floorFeatures(),
      venuePlan: venuePlan(),
      venueContext: venueContext(),
      totalScore: base?.totalScore ?? 0,
      hardViolations: base?.hardViolations ?? [],
      softSignals: base?.softSignals ?? [],
      explanationLabels: ["Updated by the couple on the visual seating canvas."],
      proactiveIssueLabels: base?.proactiveIssueLabels ?? [],
      applyLabel: "Apply seating plan",
      alternativeLabel: base?.alternativeLabel ?? "Show another option",
      fingerprint: null,
      semanticTags: base?.semanticTags,
      semanticKind: base?.semanticKind,
      semanticObject: base?.semanticObject,
    });
  }

  return <Show when={!show3D()} fallback={<Suspense fallback={<div class="rounded-xl border border-wedding-border bg-wedding-card p-6 text-sm" role="status">Loading the private 3D preview…</div>}>
    <WeddingSeating3DPreview projection={previewProjection()} onBack={() => {
      setShow3D(false);
      requestAnimationFrame(() => previewTrigger?.focus());
    }} />
  </Suspense>}><section
    data-wedding-spatial-canvas
    class={`${fullscreen() ? "fixed inset-0 z-[6000] overflow-auto bg-white p-4" : "mt-3 rounded-xl border border-wedding-border bg-wedding-card p-3"}`}
    aria-labelledby="seating-canvas-title"
    onKeyDown={(event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
      event.preventDefault();
      if (event.shiftKey) redoCanvasEdit();
      else undoCanvasEdit();
    }}
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 id="seating-canvas-title" class="text-sm font-semibold text-wedding-ink">Visual seating plan</h3>
        <p class="mt-1 text-xs leading-5 text-wedding-ink/65">Drag a guest name onto a table, or select names and tap a table. Move and rotate tables to match the room.</p>
      </div>
      <div class="flex flex-wrap gap-2" aria-label="Seating canvas controls">
        <button type="button" disabled={undoStack().length === 0} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold disabled:opacity-40" onClick={undoCanvasEdit}>Undo</button>
        <button type="button" disabled={redoStack().length === 0} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold disabled:opacity-40" onClick={redoCanvasEdit}>Redo</button>
        <WeddingSeatingCanvasPalette id="seating-table-palette" label="Choose table shape" trigger="+ Add table" open={showTablePalette()} onToggle={() => { setShowTablePalette((value) => !value); setShowAreaPalette(false); }} onOpen={() => { setShowTablePalette(true); setShowAreaPalette(false); }} onClose={() => setShowTablePalette(false)} suggestedItems={[
          { label: "Round · 10 seats", icon: "table_round", action: () => addTable("round") }, { label: "Square · 4 seats", icon: "table_square", action: () => addTable("square") }, { label: "Rectangular · 8 seats", icon: "table_banquet", action: () => addTable("rectangle") }, { label: "Head / wedding party · 10 seats", icon: "table_head", action: () => addTable("head") },
        ]} items={[
          { label: "Round · 10 seats", icon: "table_round", action: () => addTable("round") }, { label: "Square · 4 seats", icon: "table_square", action: () => addTable("square") }, { label: "Rectangular · 8 seats", icon: "table_banquet", action: () => addTable("rectangle") }, { label: "Head / wedding party · 10 seats", icon: "table_head", action: () => addTable("head") }, { label: "Sweetheart couple table · 2 seats", icon: "table_sweetheart", action: () => addTable("sweetheart") },
        ]} />
        <WeddingSeatingCanvasPalette id="seating-area-palette" label="Choose reception area" trigger="+ Add area" open={showAreaPalette()} onToggle={() => { setShowAreaPalette((value) => !value); setShowTablePalette(false); }} onOpen={() => { setShowAreaPalette(true); setShowTablePalette(false); }} onClose={() => setShowAreaPalette(false)} suggestedItems={[
          { label: "Dance floor", icon: "dance_floor", action: () => addFloorFeature("dance_floor", "Dance floor", 25, 20) }, { label: "Bar", icon: "bar", action: () => addFloorFeature("bar", "Bar", 16, 8) }, { label: "Buffet / food station", icon: "buffet", action: () => addFloorFeature("buffet", "Buffet / food station", 18, 8) }, { label: "Band stage", icon: "band_stage", action: () => addFloorFeature("band_stage", "Band stage", 20, 10) },
        ]} items={[
          { label: "Dance floor", icon: "dance_floor", action: () => addFloorFeature("dance_floor", "Dance floor", 25, 20) }, { label: "DJ booth", icon: "dj_booth", action: () => addFloorFeature("dj_booth", "DJ booth", 12, 8) }, { label: "Band stage", icon: "band_stage", action: () => addFloorFeature("band_stage", "Band stage", 20, 10) }, { label: "Bar", icon: "bar", action: () => addFloorFeature("bar", "Bar", 16, 8) }, { label: "Buffet / food station", icon: "buffet", action: () => addFloorFeature("buffet", "Buffet / food station", 18, 8) }, { label: "Cake table", icon: "table_cake", action: () => addFloorFeature("cake_table", "Cake table", 10, 7) }, { label: "Cards and gifts", icon: "table_gift", action: () => addFloorFeature("gift_table", "Cards and gifts", 10, 7) }, { label: "Photo booth", icon: "photo_booth", action: () => addFloorFeature("photo_booth", "Photo booth", 14, 14) }, { label: "Lounge", icon: "lounge_setting", action: () => addFloorFeature("lounge", "Lounge", 18, 12) }, { label: "Entrance", icon: "entrance", action: () => addFloorFeature("entrance", "Entrance", 14, 7) }, { label: "Draw custom area…", icon: "custom_area", action: beginCustomArea, secondary: true },
        ]} />
        <Show when={previewEnabled}><div>
          <button ref={previewTrigger} type="button" disabled={!revealState().roomReady} aria-describedby="wedding-3d-reveal-hint" class="min-h-10 rounded-lg border border-violet-300 bg-violet-50 px-3 text-xs font-semibold text-violet-950 disabled:cursor-not-allowed disabled:opacity-50" onClick={() => setShow3D(true)}>Reveal in 3D</button>
          <span id="wedding-3d-reveal-hint" class="sr-only">{revealState().launchHint}</span>
        </div></Show>
        <button type="button" class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold" onClick={() => setFullscreen((value) => !value)}>{fullscreen() ? "Exit full screen" : "Full screen"}</button>
      </div>
    </div>
    <WeddingInlineHelpNote class="mt-3">Start with a blank room, add the tables and areas you actually need, then seat guests. Drag blank room space to pan; use Ctrl/Cmd + wheel or the zoom buttons to zoom. Table moves, seat counts and 90° rotation are saved with this seating plan.</WeddingInlineHelpNote>
    <WeddingSeatingVenueContextControls value={venueContext()} onChange={(next) => {
      recordCanvasEdit();
      setVenueContext(next);
      setCanvasNotice(next?.locationName.trim() ? `${next.eventName} location set to ${next.locationName}. Save the seating plan to project it to the run sheet.` : "Add an event location to include it in the run sheet.");
    }} />
    <Show when={props.allowVenuePlanEditing !== false}><WeddingSeatingVenuePlanControls value={venuePlan()} onChange={(next) => {
      recordCanvasEdit();
      setVenuePlan(next);
      setCanvasNotice(next ? "Venue plan updated in this unsaved seating draft." : "Venue plan removed from this unsaved seating draft.");
    }} /></Show>
    <Show when={showGuide()}>
      <div class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3" aria-label="Seating plan quick start">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-emerald-950">Seat guests in three steps</p>
            <ol class="mt-2 grid gap-2 text-sm text-emerald-950/80 sm:grid-cols-3">
              <li><strong>1.</strong> Drag a name, or select one or more.</li>
              <li><strong>2.</strong> Drop or tap on a table.</li>
              <li><strong>3.</strong> Arrange the room and save.</li>
            </ol>
          </div>
          <button type="button" class="min-h-10 shrink-0 rounded-lg border border-emerald-700 px-3 text-xs font-semibold text-emerald-950" onClick={dismissGuide}>Got it</button>
        </div>
      </div>
    </Show>
    <div class="mt-3 flex flex-wrap items-center gap-2 text-xs" aria-label="Seating progress">
      <span class="rounded-lg bg-wedding-page px-2 py-1 font-semibold">{assignments().length} seated</span>
      <span class="rounded-lg bg-wedding-page px-2 py-1 font-semibold">{unassigned().length} to seat</span>
      <span class="rounded-lg bg-wedding-page px-2 py-1 font-semibold">{tables().length} tables</span>
      <Show when={hasUnsavedEdits()}><span class="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 font-semibold text-amber-950" role="status">Unsaved changes · kept open in this browser</span></Show>
      <Show when={seatDropTarget()}>{(target) => <span class={`rounded-lg border px-2 py-1 font-semibold ${target().valid ? "border-emerald-300 bg-emerald-50 text-emerald-950" : "border-rose-300 bg-rose-50 text-rose-950"}`} role="status">{target().label}</span>}</Show>
    </div>
    <p class="sr-only" aria-live="polite">{canvasNotice()}</p>
    <p class="mt-2 rounded-lg border border-wedding-primary/20 bg-wedding-page px-3 py-2 text-xs font-medium text-wedding-ink" role="status">{canvasNotice()}</p>
    <div class={`mt-3 grid gap-3 lg:grid-cols-[minmax(13rem,18rem)_minmax(0,1fr)] ${fullscreen() ? "min-h-[calc(100dvh-18rem)]" : ""}`}>
      <aside class={`${fullscreen() ? "max-h-[calc(100dvh-18rem)]" : "max-h-[34rem]"} overflow-auto rounded-xl border border-wedding-border bg-wedding-page p-3`}>
        <div class="flex items-center justify-between gap-2">
          <div><p class="text-xs font-semibold">To seat</p><p class="mt-1 text-[11px] text-wedding-ink/70">Drop on a table for any free chair, or directly on a chair.</p></div>
          <span class="text-[11px] text-wedding-ink/70">{selectedPersonIds().length} selected</span>
        </div>
        <div class="mt-2 grid gap-2">
          <input type="search" value={guestSearch()} onInput={(event) => setGuestSearch(event.currentTarget.value)} placeholder="Find a guest, role or group" aria-label="Find an unseated guest" class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-sm" />
          <Show when={socialGroups().length > 0}><select aria-label="Filter unseated guests by group" value={guestGroupFilter()} onChange={(event) => setGuestGroupFilter(event.currentTarget.value)} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold"><option value="all">All saved groups</option><For each={socialGroups()}>{([label, members]) => <option value={label}>{label} ({members.length})</option>}</For></select></Show>
        </div>
        <div class="mt-2 grid gap-2"><For each={visibleUnassigned()}>{(person) => guestButton(person)}</For></div>
        <Show when={unassigned().length > 0 && visibleUnassigned().length === 0}><p class="mt-2 text-xs text-wedding-ink/65">No unseated guests match this filter.</p></Show>
        <Show when={unassigned().length === 0}><p class="mt-2 text-xs text-wedding-ink/65">Every guest is assigned. Drag a seated name to move them.</p></Show>
        <Show when={householdGroups().length > 0}>
          <div class="mt-3 border-t border-wedding-border pt-3">
            <p class="text-[11px] font-semibold text-wedding-ink/75">Select an explicitly saved household</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <For each={householdGroups()}>
                {(members) => (
                  <button
                    type="button"
                    class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-left text-xs font-semibold"
                    onClick={() => {
                      setSelectedPersonIds(members.map((person) => person.id));
                      setCanvasNotice(`${members.length} members of ${members[0]!.label}'s saved household selected. Choose a table to preview its available chairs.`);
                    }}
                  >
                    {members[0]!.label}'s household ({members.length})
                  </button>
                )}
              </For>
            </div>
          </div>
        </Show>
      </aside>
      <div class="min-w-0">
        <div class="mb-2 flex flex-wrap gap-2">
          <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={fitCanvas}>Fit</button>
          <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={() => setZoom((value) => Math.min(1.8, value + 0.15))}>Zoom in</button>
          <button type="button" class="min-h-10 rounded-lg border bg-white px-3 text-xs font-semibold" onClick={() => setZoom((value) => Math.max(0.32, value - 0.15))}>Zoom out</button>
          <button type="button" aria-pressed={snapAndAlign()} class={`min-h-10 rounded-lg border px-3 text-xs font-semibold ${snapAndAlign() ? "bg-wedding-primary text-white" : "bg-white"}`} onClick={() => setSnapAndAlign((value) => !value)}>Snap &amp; align {snapAndAlign() ? "on" : "off"}</button>
          <button type="button" aria-pressed={showWalkwayAids()} class={`min-h-10 rounded-lg border px-3 text-xs font-semibold ${showWalkwayAids() ? "bg-wedding-primary text-white" : "bg-white"}`} onClick={() => setShowWalkwayAids((value) => !value)}>Spacing aid {showWalkwayAids() ? "on" : "off"}</button>
        </div>
        <Show when={showWalkwayAids() && venuePlan() && calibratedChecks().length > 0}>
          <div class="mb-2 rounded-lg border border-sky-300 bg-sky-50 p-3 text-xs leading-5 text-sky-950" role="status">
            <p class="font-semibold">Calibrated planning checks: {calibratedChecks().length}</p>
            <p>These are image-based estimates, not fire, accessibility, aisle, capacity, venue or legal compliance.</p>
            <ul class="mt-1 list-disc pl-4"><For each={calibratedChecks().slice(0, 4)}>{(check) => <li>{check.label}</li>}</For></ul>
          </div>
        </Show>
        <Show when={showWalkwayAids() && !venuePlan() && walkwayAids().length > 0}>
          <div class="mb-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950" role="status">
            <p class="font-semibold">Spacing planning aid: {walkwayAids().length} close table pair{walkwayAids().length === 1 ? "" : "s"}</p>
            <p>This canvas is not calibrated and does not confirm venue, fire-safety or accessibility clearance. Check real measurements with the venue.</p>
            <ul class="mt-1 list-disc pl-4"><For each={walkwayAids().slice(0, 3)}>{(aid) => <li>{aid.label}</li>}</For></ul>
          </div>
        </Show>
        <div
          ref={viewport}
          class={`${fullscreen() ? "h-[calc(100dvh-14rem)]" : "h-[30rem]"} relative overflow-hidden rounded-xl border border-wedding-border bg-[radial-gradient(circle_at_center,_rgba(20,83,45,0.08)_1px,_transparent_1px)] bg-[length:18px_18px] touch-none`}
          aria-label="Reception floor canvas"
          onWheel={(event) => {
            if (!(event.ctrlKey || event.metaKey)) return;
            event.preventDefault();
            setZoom((value) => Math.max(0.32, Math.min(1.8, value + (event.deltaY < 0 ? 0.08 : -0.08))));
          }}
          onPointerDown={(event) => {
            if (drawingCustomArea() && event.target === event.currentTarget) {
              event.preventDefault();
              // Solid's delegated event currentTarget is not a reliable value
              // once these native listeners run. Keep the actual canvas element
              // so a drawn area always cleans its listeners up correctly.
              const canvas = event.currentTarget;
              const bounds = canvas.getBoundingClientRect();
              const start = {
                x: Math.max(0, Math.min(88, (event.clientX - bounds.left) * 100 / Math.max(bounds.width, 1))),
                y: Math.max(0, Math.min(84, (event.clientY - bounds.top) * 100 / Math.max(bounds.height, 1))),
              };
              const id = canvasEntityId("custom");
              let drawn = false;
              recordCanvasEdit();
              setFloorFeatures((current) => [...current, { id, label: "Custom area", kind: "custom", x: start.x, y: start.y, width: 8, height: 8, rotation: 0 }]);
              canvas.setPointerCapture(event.pointerId);
              const onMove = (move: PointerEvent) => {
                drawn = true;
                const currentX = Math.max(0, Math.min(96, (move.clientX - bounds.left) * 100 / Math.max(bounds.width, 1)));
                const currentY = Math.max(0, Math.min(92, (move.clientY - bounds.top) * 100 / Math.max(bounds.height, 1)));
                const left = Math.min(start.x, currentX);
                const top = Math.min(start.y, currentY);
                const width = Math.max(8, Math.abs(currentX - start.x) * 2.12);
                const height = Math.max(8, Math.abs(currentY - start.y) * 1.82);
                setFloorFeatures((features) => features.map((feature) => feature.id === id ? { ...feature, x: left, y: top, width: Math.min(60, width), height: Math.min(60, height) } : feature));
              };
              const onUp = (up: PointerEvent) => {
                canvas.removeEventListener("pointermove", onMove);
                canvas.removeEventListener("pointerup", onUp);
                canvas.removeEventListener("pointercancel", onUp);
                setDrawingCustomArea(false);
                if (!drawn && up.type === "pointercancel") {
                  setFloorFeatures((features) => features.filter((feature) => feature.id !== id));
                  setCanvasNotice("Custom area drawing cancelled.");
                  return;
                }
                setCanvasNotice("Custom area drawn. Drag, resize or rename it before saving.");
              };
              canvas.addEventListener("pointermove", onMove);
              canvas.addEventListener("pointerup", onUp);
              canvas.addEventListener("pointercancel", onUp);
              return;
            }
            if (event.target !== event.currentTarget) return;
            panStart = { clientX: event.clientX, clientY: event.clientY, ...pan() };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => { if (panStart) setPan({ x: panStart.x + event.clientX - panStart.clientX, y: panStart.y + event.clientY - panStart.clientY }); }}
          onPointerUp={() => { panStart = null; }}
          onPointerCancel={() => { panStart = null; }}
        >
          <div class="absolute left-1/2 top-1/2 h-[620px] w-[960px] origin-center" style={{ transform: `translate(calc(-50% + ${pan().x}px), calc(-50% + ${pan().y}px)) scale(${zoom()})` }}>
            <Show when={props.allowVenuePlanEditing !== false && venuePlan()?.previewUrl}>{(url) => <img aria-hidden="true" src={apiUrlForPath(url())} class="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-45" alt="" />}</Show>
            <Show when={venuePlan()?.roomDimensionsMeters ?? venueContext()?.roomDimensionsMeters}>{(dimensions) => {
              const longest = Math.max(dimensions().width, dimensions().length);
              const width = dimensions().width / longest * 84;
              const height = dimensions().length / longest * 84;
              return <div aria-label={`Booked room ${dimensions().width} by ${dimensions().length} metres`} class="pointer-events-none absolute left-1/2 top-1/2 z-0 flex -translate-x-1/2 -translate-y-1/2 items-start justify-center border-[3px] border-sky-700/80 bg-sky-100/10 pt-1 text-[11px] font-bold text-sky-950" style={{ width: `${width}%`, height: `${height}%` }}><span class="rounded bg-white/85 px-2 py-1">{venueContext()?.roomName || "Booked room"} · {dimensions().width} m × {dimensions().length} m</span></div>;
            }}</Show>
            <Show when={activeAlignment()?.alignedXWith}><div aria-hidden="true" class="pointer-events-none absolute inset-y-0 z-50 border-l-2 border-dashed border-emerald-500" style={{ left: `${(activeAlignment()?.x ?? 0) + 16.67}%` }} /></Show>
            <Show when={activeAlignment()?.alignedYWith}><div aria-hidden="true" class="pointer-events-none absolute inset-x-0 z-50 border-t-2 border-dashed border-emerald-500" style={{ top: `${(activeAlignment()?.y ?? 0) + 18.06}%` }} /></Show>
            <Show when={tables().length === 0 && floorFeatures().length === 0}><p class="pointer-events-none absolute inset-0 z-0 flex items-center justify-center text-center text-sm font-semibold text-wedding-ink/55">Blank room ready — add a table or area to start your layout.</p></Show>
            <For each={floorFeatures()}>{(floor) => <div
              role="group"
              aria-label={`${floor.label}, ${Math.round(floor.width)} by ${Math.round(floor.height)}, rotated ${floor.rotation} degrees`}
              class="absolute z-0 flex touch-none items-center justify-center rounded-xl border-2 border-dashed border-violet-400 bg-violet-100/75 text-center text-xs font-bold text-violet-950 shadow-inner"
              style={{ left: `${floor.x}%`, top: `${floor.y}%`, width: `${floor.width * 4.5}px`, height: `${floor.height * 3.4}px`, transform: `rotate(${floor.rotation}deg)` }}
              onPointerDown={(event) => moveFloor(event, floor.id)}
            >
              <span class="pointer-events-none flex items-center gap-1"><WeddingSeatingCanvasIcon id={WEDDING_SEATING_FLOOR_ICON[floor.kind]} class="h-8 w-8 text-violet-800" /><span>{floor.label}</span></span>
              <div class="absolute right-1 top-1 flex gap-1" onPointerDown={(event) => event.stopPropagation()}>
                <button type="button" aria-label={`Make ${floor.label} smaller`} disabled={floor.width <= 10 || floor.height <= 10} class="min-h-9 rounded bg-white px-2 text-[10px] disabled:opacity-40" onClick={() => { recordCanvasEdit(); setFloorFeatures((current) => current.map((item) => item.id === floor.id ? { ...item, width: Math.max(8, item.width - 2), height: Math.max(8, item.height - 2) } : item)); }}>Size −</button>
                <button type="button" aria-label={`Make ${floor.label} larger`} disabled={floor.width >= 58 || floor.height >= 58} class="min-h-9 rounded bg-white px-2 text-[10px] disabled:opacity-40" onClick={() => { recordCanvasEdit(); setFloorFeatures((current) => current.map((item) => item.id === floor.id ? { ...item, width: Math.min(60, item.width + 2), height: Math.min(60, item.height + 2) } : item)); }}>Size +</button>
                <button type="button" aria-label={`Rotate ${floor.label} 90 degrees`} class="min-h-9 rounded bg-white px-2 text-[10px]" onClick={() => { recordCanvasEdit(); setFloorFeatures((current) => current.map((item) => item.id === floor.id ? { ...item, rotation: (item.rotation + 90) % 360 } : item)); }}>Rotate 90°</button>
                <button type="button" aria-label={`Remove ${floor.label}`} class="min-h-9 rounded bg-white px-2 text-[10px]" onClick={() => { recordCanvasEdit(); setFloorFeatures((current) => current.filter((item) => item.id !== floor.id)); }}>Remove</button>
              </div>
            </div>}</For>
            <Show when={violationConnectors().length > 0}>
              <svg aria-hidden="true" class="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible" viewBox="0 0 960 620">
                <For each={violationConnectors()}>{(connector) => <g>
                  <line x1={connector.from.x} y1={connector.from.y} x2={connector.to.x} y2={connector.to.y} stroke="#e11d48" stroke-width="3" stroke-dasharray="7 7" stroke-linecap="round" />
                  <circle cx={connector.from.x} cy={connector.from.y} r="5" fill="#fff1f2" stroke="#e11d48" stroke-width="2" />
                  <circle cx={connector.to.x} cy={connector.to.y} r="5" fill="#fff1f2" stroke="#e11d48" stroke-width="2" />
                </g>}</For>
              </svg>
            </Show>
            <For each={draftFlights()}>{(flight) => {
              const position = () => draftFlightsStarted() ? flight.to : flight.from;
              return <div
                data-seat-flight={flight.personId}
                aria-hidden="true"
                class="pointer-events-none absolute z-40 max-w-28 truncate rounded-full border border-sky-300 bg-white px-2 py-1 text-[10px] font-bold text-sky-950 shadow-lg"
                style={{
                  transform: `translate(${position().x - 42}px, ${position().y - 16}px) scale(${draftFlightsStarted() ? 0.92 : 1})`,
                  opacity: draftFlightsStarted() ? 0.96 : 0.68,
                  transition: `transform 520ms cubic-bezier(0.16, 1, 0.3, 1) ${flight.delayMs}ms, opacity 220ms ease ${flight.delayMs}ms`,
                }}
              >{flight.label}</div>;
            }}</For>
            <For each={tables()}>{(table) => {
              const seated = () => peopleAt(table.id);
              return <div
                role="group"
                tabIndex={0}
                aria-label={`${table.label}, ${seated().length} of ${table.capacity} seats filled${table.shape === "round" ? "" : `, rotated ${table.rotation} degrees`}`}
                class="absolute h-56 w-80"
                style={{ left: `${table.x}%`, top: `${table.y}%`, "will-change": draggingTableId() === table.id ? "left, top" : "auto" }}
                onDragOver={(event) => { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = "move"; previewSeatDrop(draggedWeddingSeatingGuestIds(event, draggedPersonIds(), GUEST_DRAG_TYPE), table.id, null); }}
                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSeatDropTarget(null); }}
                onDrop={(event) => { event.preventDefault(); event.stopPropagation(); assignMany(draggedWeddingSeatingGuestIds(event, draggedPersonIds(), GUEST_DRAG_TYPE), table.id); }}
                onClick={() => { if (selectedPersonIds().length) assignMany(selectedPersonIds(), table.id); }}
                onKeyDown={(event) => {
                  const nudges: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
                  const nudge = nudges[event.key];
                  if (nudge && !event.altKey && !event.ctrlKey && !event.metaKey) {
                    event.preventDefault();
                    nudgeTable(table, nudge[0], nudge[1]);
                    return;
                  }
                  if ((event.key === "Enter" || event.key === " ") && selectedPersonIds().length > 0) {
                    event.preventDefault();
                    assignMany(selectedPersonIds(), table.id);
                  }
                }}
              >
                <div
                  data-table-body
                  class={`absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none flex-col items-center justify-center border-2 bg-white/95 p-3 shadow-sm transition-[border-color,box-shadow] active:cursor-grabbing motion-reduce:transition-none ${weddingSeatingTableBodyClass(table.shape)} ${violationTableIds().has(table.id) || weddingSeatingTableOccupancy(assignments(), table.id) > table.capacity ? "border-rose-600 ring-4 ring-rose-200 animate-pulse motion-reduce:animate-none" : seatDropTarget()?.tableId === table.id ? seatDropTarget()!.valid ? "border-emerald-500 ring-4 ring-emerald-200" : "border-rose-500 ring-4 ring-rose-200" : showWalkwayAids() && walkwayTableIds().has(table.id) ? "border-amber-500 ring-2 ring-amber-200" : "border-wedding-primary/45"}`}
                  style={{ transform: `translate(-50%, -50%) rotate(${table.rotation}deg)` }}
                  onPointerDown={(event) => moveTable(event, table.id)}
                />
                <div class="pointer-events-none absolute left-1/2 top-1/2 z-10 w-40 -translate-x-1/2 -translate-y-1/2 text-center">
                  <WeddingSeatingCanvasIcon id={WEDDING_SEATING_TABLE_ICON[table.shape]} class="mx-auto h-7 w-7 text-wedding-primary/70" />
                  <input
                    aria-label={`Table name for ${table.label}`}
                    value={table.label}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => renameTable(table.id, event.currentTarget.value)}
                    class="pointer-events-auto w-full rounded border-0 bg-white/75 px-1 text-center text-xs font-bold text-wedding-ink focus:bg-white focus:ring-2 focus:ring-wedding-primary"
                  />
                  <p class="mt-1 text-[11px] font-semibold text-wedding-ink/65">{seated().length}/{table.capacity} seats</p>
                  <Show when={weddingSeatingTableOccupancy(assignments(), table.id) > table.capacity}><p class="mt-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">{weddingSeatingTableOccupancy(assignments(), table.id) - table.capacity} over capacity</p></Show>
                </div>
                <div class="absolute right-0 top-0 z-20 flex items-center gap-1 rounded-lg border border-wedding-border bg-white p-1 shadow-sm" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
                  <button type="button" aria-label={`Remove one seat from ${table.label}`} disabled={table.capacity <= Math.max(1, seated().length, weddingSeatingHighestOccupiedSeatOrdinal(assignments(), table.id))} class="h-9 min-w-9 rounded-md border text-sm font-bold disabled:opacity-35" onClick={() => changeCapacity(table, -1)}>−</button>
                  <span class="min-w-12 text-center text-[11px] font-semibold">{table.capacity} seats</span>
                  <button type="button" aria-label={`Add one seat to ${table.label}`} disabled={table.capacity >= 40} class="h-9 min-w-9 rounded-md border text-sm font-bold disabled:opacity-35" onClick={() => changeCapacity(table, 1)}>+</button>
                </div>
                <div class="absolute left-0 top-0 z-20 flex gap-1 rounded-lg border border-wedding-border bg-white p-1 shadow-sm" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
                  <button type="button" aria-label={`Duplicate ${table.label}`} class="min-h-9 rounded-md border px-2 text-[10px] font-semibold" onClick={() => duplicateTable(table)}>Copy</button>
                  <button type="button" aria-label={`${lockedTableIds().includes(table.id) ? "Unlock" : "Lock"} ${table.label}`} class="min-h-9 rounded-md border px-2 text-[10px] font-semibold" onClick={() => toggleTableLock(table)}>{lockedTableIds().includes(table.id) ? "Unlock" : "Lock"}</button>
                  <button type="button" aria-label={`Remove ${table.label}`} class="min-h-9 rounded-md border border-rose-200 px-2 text-[10px] font-semibold text-rose-800" onClick={() => removeTable(table)}>Remove</button>
                </div>
                <Show when={table.shape !== "round"}>
                  <div class="absolute bottom-0 right-0 z-20 flex gap-1" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
                    <button type="button" aria-label={`Rotate ${table.label} left 90 degrees`} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold shadow-sm" onClick={() => rotateTable(table, -1)}>↶ 90°</button>
                    <button type="button" aria-label={`Rotate ${table.label} right 90 degrees`} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold shadow-sm" onClick={() => rotateTable(table, 1)}>90° ↷</button>
                  </div>
                </Show>
                <For each={buildWeddingSeatingChairNodes(table)}>{(chair) => {
                  const assignment = () => seated().find((item) => (
                    item.seatId === chair.id
                    && weddingSeatingAssignmentHasResolvedSeat(item, assignments(), tables())
                  ));
                  const person = () => props.people.find((item) => item.id === assignment()?.personId);
                  const selected = () => person() ? selectedPersonIds().includes(person()!.id) : false;
                  return <button
                    type="button"
                    draggable={Boolean(person())}
                    aria-label={person()
                      ? `${person()!.label}, ${table.label} chair ${chair.ordinal}. Drag to move, or select.`
                      : `${table.label} empty chair ${chair.ordinal}. Drop or select a guest here.`}
                    aria-pressed={selected()}
                    class={`absolute left-1/2 top-1/2 z-30 flex min-h-10 min-w-10 ${table.capacity > 10 ? "max-w-14 px-1 text-[9px]" : "max-w-28 px-2 text-[10px]"} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-semibold shadow-sm transition-[transform,opacity,box-shadow] ${arrivingPersonIds().includes(person()?.id ?? "") ? "animate-bounce ring-4 ring-sky-200 motion-reduce:animate-none" : ""} ${violationPersonIds().has(person()?.id ?? "") ? "border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-200" : seatDropTarget()?.seatId === chair.id ? seatDropTarget()!.valid ? "border-emerald-700 bg-emerald-100 ring-4 ring-emerald-200" : "border-rose-700 bg-rose-100 ring-4 ring-rose-200" : selected() ? "border-wedding-primary bg-wedding-primary text-white" : person() ? "border-wedding-primary/50 bg-white text-wedding-ink" : "border-dashed border-wedding-primary/40 bg-white/90 text-wedding-ink/80"}`}
                    style={{ transform: `translate(calc(-50% + ${chair.x}px), calc(-50% + ${chair.y}px))` }}
                    onPointerDown={(event) => event.stopPropagation()}
                    onDragStart={(event) => { const value = person(); if (value) startGuestDrag(event, value, selected()); }}
                    onDragEnd={() => { setDraggedPersonIds([]); setSeatDropTarget(null); }}
                    onDragOver={(event) => { event.preventDefault(); event.stopPropagation(); if (event.dataTransfer) event.dataTransfer.dropEffect = "move"; previewSeatDrop(draggedWeddingSeatingGuestIds(event, draggedPersonIds(), GUEST_DRAG_TYPE), table.id, chair.id); }}
                    onDrop={(event) => { event.preventDefault(); event.stopPropagation(); assignMany(draggedWeddingSeatingGuestIds(event, draggedPersonIds(), GUEST_DRAG_TYPE), table.id, chair.id); }}
                    onMouseEnter={() => setHoveredPersonId(person()?.id ?? null)}
                    onMouseLeave={() => setHoveredPersonId(null)}
                    onFocus={() => setHoveredPersonId(person()?.id ?? null)}
                    onBlur={() => setHoveredPersonId(null)}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (selectedPersonIds().length > 0) assignMany(selectedPersonIds(), table.id, chair.id);
                      else if (person()) setSelectedPersonIds([person()!.id]);
                    }}
                  >{person() ? table.capacity > 10 ? person()!.label.split(/\s+/).map((part) => part[0]).join("").slice(0, 3) : person()!.label : chair.ordinal}</button>;
                }}</For>
                <Show when={seated().some((assignment) => !weddingSeatingAssignmentHasResolvedSeat(assignment, assignments(), tables()))}>
                  <div class="absolute bottom-10 left-1/2 z-30 flex w-64 -translate-x-1/2 flex-wrap justify-center gap-1" aria-label={`${table.label} guests whose chair is not assigned`}>
                    <For each={seated().filter((assignment) => !weddingSeatingAssignmentHasResolvedSeat(assignment, assignments(), tables()))}>{(assignment) => {
                      const person = props.people.find((item) => item.id === assignment.personId);
                      return person ? guestButton(person, true, true) : null;
                    }}</For>
                  </div>
                </Show>
              </div>;
            }}</For>
          </div>
        </div>
      </div>
    </div>
    <Show when={hovered()}>{(person) => <div class="pointer-events-none fixed bottom-4 left-4 z-[6100] max-w-sm rounded-lg border border-wedding-border bg-wedding-page p-3 text-xs text-wedding-ink shadow-lg" role="status">
      <p class="font-semibold">{person().label}</p>
      <p class="mt-1 text-wedding-ink/70">{[
        person().relationshipLabel,
        person().weddingPartyRole,
        ...(person().dietaryRequirements ?? []),
        ...(person().accessibilityNeeds ?? []),
        ...(person().socialGroups ?? []),
      ].filter(Boolean).join(" · ") || "No additional guest notes recorded."}</p>
    </div>}</Show>
    <Show when={manualReviewLabels().length > 0}>
      <section class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-950" aria-label="Placement co-pilot">
        <p class="font-semibold">Placement needs a quick review</p>
        <p class="mt-1 text-xs leading-5">{manualReviewLabels()[0]} Your chosen seat remains in place so you can compare it with the room markers.</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" class="min-h-10 rounded-lg border border-rose-300 bg-white px-3 text-xs font-semibold" onClick={undoCanvasEdit}>Undo last placement</button>
          <button type="button" class="min-h-10 rounded-lg border border-rose-300 bg-white px-3 text-xs font-semibold" onClick={() => {
            viewport?.scrollIntoView({ behavior: "smooth", block: "center" });
            setCanvasNotice("Rule markers are visible in the room. Review them, then choose another chair or keep this unsaved placement.");
          }}>View rule markers</button>
        </div>
      </section>
    </Show>
    <div class="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" disabled={props.saving || fullscreen()} aria-describedby={fullscreen() ? "seating-save-after-fullscreen" : undefined} class="min-h-11 rounded-lg bg-wedding-primary px-4 text-sm font-semibold text-white disabled:opacity-50" onClick={save}>{props.saving ? "Saving…" : "Save visual seating plan"}</button>
          <Show when={fullscreen()}><span id="seating-save-after-fullscreen" class="text-xs font-medium text-wedding-ink/70">Exit full screen when you are ready to save this seating plan.</span></Show>
      <Show when={props.draftResult && draftStatus() === "idle"}>
        <button type="button" disabled={props.saving || props.draftResult!.hardViolations.length > 0} class="min-h-11 rounded-lg border border-sky-300 bg-sky-50 px-4 text-sm font-semibold text-sky-950 disabled:opacity-50" onClick={previewDraft}>Preview draft placement</button>
      </Show>
      <Show when={draftStatus() === "animating"}><span class="text-sm font-semibold text-sky-900" role="status">Guests are finding their seats…</span></Show>
      <Show when={draftStatus() === "previewing"}>
        <span class="rounded-full bg-sky-100 px-3 py-2 text-xs font-semibold text-sky-950" role="status">Draft preview — unsaved</span>
        <button type="button" class="min-h-11 rounded-lg border border-wedding-border bg-white px-4 text-sm font-semibold" onClick={discardDraft}>Discard draft</button>
      </Show>
      <Show when={selectedPersonIds().length > 0}>
        <button type="button" class="min-h-11 rounded-lg border border-wedding-border bg-white px-4 text-sm font-semibold" onClick={() => setSelectedPersonIds([])}>Clear selection</button>
        <Show when={selectedPersonIds().some((id) => assignedIds().has(id))}>
          <button type="button" class="min-h-11 rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-950" onClick={unseatSelected}>Move to unseated</button>
        </Show>
      </Show>
    </div>
    <Show when={violationMarkers().links.length > 0 || violationMarkers().tableIds.length > 0 || violationMarkers().personIds.length > 0}>
      <p class="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-950" role="status">Rule markers are shown on this plan{violationConnectors().length ? `, including ${violationConnectors().length} dotted guest connection${violationConnectors().length === 1 ? "" : "s"}` : ""}. Review the private seating checks before saving; marker labels do not reveal private notes.</p>
    </Show>
  </section></Show>;
}
