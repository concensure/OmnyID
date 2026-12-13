import { weddingSeatingFloorSvg } from "@/lib/weddingSeatingFloorExport";
import { WeddingSeatingPublication } from "@/components/WeddingSeatingPublication";
import { weddingSeatingPrintPack } from "@/lib/weddingSeatingPrintPack";
// @locs-version: 2.1
import { createMemo, createSignal, For, Show } from "solid-js";

import { WeddingDashboardIcon } from "@/components/WeddingDashboardIcons";
import { WeddingInfoTip } from "@/components/WeddingInfoTip";
import { WeddingSeatingCanvas } from "@/components/WeddingSeatingCanvas";
import { WeddingSeatingOptionThumbnail } from "@/components/WeddingSeatingOptionThumbnail";
import { WeddingSeatingCollaboratorsCard } from "@/components/WeddingSeatingCollaboratorsCard";
import { WeddingSeatingConstraintEditor } from "@/components/WeddingSeatingConstraintEditor";
import { WeddingConfirmDialog } from "@/components/WeddingConfirmDialog";
import { WeddingInlineHelpNote } from "@/components/WeddingInlineHelpNote";
import { requestWeddingGuestRsvpQuickActions } from "@/lib/weddingGuestQuickActionsIntentState";
import type { SendAfpMessageInput } from "@/lib/api";
import type { WeddingResponseWorkspaceViewState } from "@/lib/weddingResponseWorkspaceViewState";
import {
  buildWeddingSeatingAlternativeResults,
  buildWeddingSeatingOptimizationResult,
  type WeddingSeatingOptimizationResult,
  weddingSeatingOptimizationFingerprint,
  weddingSeatingOptimizationResultToAfpSendInput,
} from "@/lib/weddingSeatingOptimizationState";
import { weddingSeatingDraftArchiveToAfpSendInput } from "@/lib/weddingSeatingDraftArchiveState";
import {
  applyWeddingSeatingConstraintAction,
  runWeddingSeatingConstraintInstruction,
  weddingSeatingConstraintActionToAfpSendInput,
  type WeddingSeatingConstraintAction,
  type WeddingSeatingConstraintRunResult,
} from "@/lib/weddingSeatingConstraintActionState";
import { buildWeddingSeatingDraftSidebarAction } from "@/lib/weddingSeatingPanelActionState";
import { WeddingSeatingProjectionConflictError } from "@/lib/weddingSeatingProjectionApi";
import { weddingLivingSeatingEnabled } from "@/lib/weddingLivingSeatingFlagState";
import {
  buildWeddingSeatingChangeReview,
  type WeddingSeatingChange,
  weddingSeatingChangeReviewEvidenceFromAfpMessage,
  weddingSeatingChangeReviewEvidenceToAfpSendInput,
} from "@/lib/weddingSeatingChangeReviewState";
import type { WeddingWorkspaceSidebarAction } from "@/lib/weddingWorkspaceActionState";
import type { WeddingWorkspaceMenuId } from "@/lib/weddingWorkspaceMenuState";
import {
  buildWeddingSeatingRevisionOutput,
  weddingSeatingAlphabeticalFinderCsv,
  weddingSeatingCatererCountCsv,
  weddingSeatingPlaceCardCsv,
  weddingSeatingVenueLayoutCsv,
} from "@/lib/weddingSeatingOutputState";
import {
  buildWeddingSeatingSuggestedMoves,
  weddingSeatingResultWithSuggestedMove,
} from "@/lib/weddingSeatingSuggestionState";
import {
  weddingSeatingOutputReceiptToAfpSendInput,
  type WeddingSeatingOutputKind,
} from "@/lib/weddingSeatingOutputReceiptState";

function downloadSeatingCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function seatingTaskSidebarAction(
  actionTitle: string,
  state: WeddingResponseWorkspaceViewState,
): WeddingWorkspaceSidebarAction {
  return {
    kind: "open_tasks",
    label: "Open wedding tasks",
    enabled: true,
    reason: null,
    metadata: {
      wedding_seating_task: {
        version: 1,
        title: actionTitle,
        unassigned_attending_count: state.seatingPlan.unassignedAttendingCount,
        table_count: state.seatingPlan.tableCount,
      },
    },
    contextLabels: [actionTitle, "Seating plan"],
  };
}

export function WeddingSeatingPanel(props: {
  state: WeddingResponseWorkspaceViewState;
  saveProjection?: ((input: SendAfpMessageInput) => Promise<unknown>) | null;
  onRefreshWorkspace?: () => void;
  onSelectMenu?: (menu: WeddingWorkspaceMenuId) => void;
  onSidebarAction: (action: WeddingWorkspaceSidebarAction) => void;
}) {
  let seatingCanvasAnchor: HTMLDivElement | undefined;
  const [saveNotice, setSaveNotice] = createSignal<string | null>(null);
  const [instructionNotice, setInstructionNotice] = createSignal<string | null>(null);
  const [seatingInstruction, setSeatingInstruction] = createSignal("");
  const [constraintRun, setConstraintRun] = createSignal<WeddingSeatingConstraintRunResult | null>(null);
  const [alternatives, setAlternatives] = createSignal<WeddingSeatingOptimizationResult[]>([]);
  const [seatingChangeIndex, setSeatingChangeIndex] = createSignal(0);
  const [saving, setSaving] = createSignal(false);
  const [confirmation, setConfirmation] = createSignal<{
    kind: "apply" | "alternative" | "hide" | "restore";
    result?: WeddingSeatingOptimizationResult;
  } | null>(null);
  const displayedPreview = createMemo(() => constraintRun()?.optimization ?? props.state.seatingPlan.optimizationPreview);
  const livingSeatingEnabled = weddingLivingSeatingEnabled(import.meta.env);
  const seatingReviewEvidence = createMemo(() => props.state.afpMessages
    .map(weddingSeatingChangeReviewEvidenceFromAfpMessage)
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)));
  const acceptedSeatingFingerprint = createMemo(() => props.state.seatingPlan.acceptedOptimization?.fingerprint ?? "no-saved-seating");
  const latestSeatingReviewEvidence = createMemo(() => seatingReviewEvidence()
    .filter((item) => item.baseSeatingFingerprint === acceptedSeatingFingerprint())
    .at(-1) ?? null);
  const seatingChangeReview = createMemo(() => buildWeddingSeatingChangeReview({
    guests: props.state.guestTracking.guestRows,
    assignments: props.state.seatingPlan.acceptedOptimization?.assignments,
    baseSeatingFingerprint: props.state.seatingPlan.acceptedOptimization?.fingerprint,
    acknowledgedChangeIds: latestSeatingReviewEvidence()?.action === "acknowledged"
      ? latestSeatingReviewEvidence()?.changeIds
      : [],
  }));
  const seatingOutput = createMemo(() => {
    const accepted = props.state.seatingPlan.acceptedOptimization;
    return accepted ? buildWeddingSeatingRevisionOutput({
      assignments: accepted.assignments,
      guests: props.state.guestTracking.guestRows,
      tableLayout: accepted.tableLayout,
      sourceFingerprint: accepted.fingerprint,
      sourceWorkspaceId: props.state.workspace.metadata.responseWorkspaceId,
      outstandingChangeCount: seatingChangeReview().changes.length,
    }) : null;
  });
  const suggestedMoves = createMemo(() => props.state.seatingPlan.acceptedOptimization ? buildWeddingSeatingSuggestedMoves({
    current: props.state.seatingPlan.acceptedOptimization.assignments,
    proposed: displayedPreview(),
  }) : []);

  function reviewSuggestedMove(move: ReturnType<typeof suggestedMoves>[number]): void {
    const current = props.state.seatingPlan.acceptedOptimization;
    const proposed = displayedPreview();
    if (!current || !proposed) {
      setSaveNotice("Save a first seating revision before applying one suggested move at a time.");
      return;
    }
    const result = weddingSeatingResultWithSuggestedMove({ current, proposed, move });
    if (!result) {
      setSaveNotice("Resolve the required seating checks before applying this move.");
      return;
    }
    setConfirmation({ kind: "alternative", result });
  }
  function previewStructuredConstraint(action: WeddingSeatingConstraintAction): void {
    const people = applyWeddingSeatingConstraintAction(props.state.seatingPlan.optimizationPeople, action);
    const optimization = buildWeddingSeatingOptimizationResult({
      people,
      tables: props.state.seatingPlan.optimizationTables,
      preservedAssignments: props.state.seatingPlan.acceptedOptimization?.assignments,
    });
    const run = { action, people, optimization, statusLabel: action.statusLabel };
    setConstraintRun(run);
    setInstructionNotice(action.statusLabel);
  }

  async function persistConstraint(action: WeddingSeatingConstraintAction, successLabel: string): Promise<void> {
    if (!props.saveProjection) {
      setInstructionNotice("This private rule is ready, but account saving is not connected.");
      return;
    }
    setSaving(true);
    try {
      await props.saveProjection(weddingSeatingConstraintActionToAfpSendInput({
        action,
        metadata: props.state.workspace.metadata,
      }));
      setInstructionNotice(successLabel);
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "instruction")) return;
      setInstructionNotice("The seating rule could not be saved. Your current seating plan has not changed.");
    } finally {
      setSaving(false);
    }
  }

  async function saveStructuredConstraint(action: WeddingSeatingConstraintAction): Promise<void> {
    await persistConstraint(action, "Private seating rule saved. The current plan stays unchanged until you apply a preview.");
  }

  async function setConstraintStatus(action: WeddingSeatingConstraintAction, status: "active" | "retired"): Promise<void> {
    await persistConstraint({
      ...action,
      status,
      statusLabel: status === "retired"
        ? `${action.instruction} is retired and will not affect new seating previews.`
        : `${action.instruction} is active for new seating previews.`,
    }, status === "retired" ? "Private rule retired. Existing notes and seating revisions were kept." : "Private rule restored for new seating previews.");
  }

  function openSeatingChange(change: WeddingSeatingChange): void {
    if (change.kind === "confirmed_unseated" || change.kind === "declined_assigned") {
      seatingCanvasAnchor?.scrollIntoView({ behavior: "smooth", block: "start" });
      seatingCanvasAnchor?.focus({ preventScroll: true });
      return;
    }
    requestWeddingGuestRsvpQuickActions();
    props.onSelectMenu?.("guests");
  }

  async function acknowledgeSeatingChanges(): Promise<void> {
    if (!props.saveProjection) {
      setSaveNotice("These seating checks remain open because account saving is not connected.");
      return;
    }
    setSaving(true);
    setSaveNotice(null);
    try {
      await props.saveProjection(weddingSeatingChangeReviewEvidenceToAfpSendInput({
        review: seatingChangeReview(),
        metadata: props.state.workspace.metadata,
      }));
      setSaveNotice("Current seating kept. These checks will return only if the RSVP or seating revision changes.");
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("The seating checks could not be recorded. No seating assignment changed.");
    } finally {
      setSaving(false);
    }
  }

  async function recordOutputDownload(outputKind: WeddingSeatingOutputKind): Promise<void> {
    const output = seatingOutput();
    if (!output || !props.saveProjection) return;
    try {
      await props.saveProjection(weddingSeatingOutputReceiptToAfpSendInput({
        outputKind,
        sourceFingerprint: output.sourceFingerprint,
        generatedAt: output.generatedAt,
        metadata: props.state.workspace.metadata,
      }));
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("The file downloaded, but its download receipt could not be recorded.");
    }
  }

  function showConflict(error: unknown, target: "save" | "instruction"): boolean {
    if (!(error instanceof WeddingSeatingProjectionConflictError)) return false;
    props.onRefreshWorkspace?.();
    const notice = "Your partner changed this shared seating plan. Your unsaved preview is still here; review the refreshed plan before saving it again.";
    if (target === "instruction") setInstructionNotice(notice);
    else setSaveNotice(notice);
    return true;
  }

  async function applySeatingDraft() {
    const preview = displayedPreview();
    if (!preview) {
      setSaveNotice("Add attending guests before saving a seating draft.");
      return;
    }
    if (!props.saveProjection) {
      setSaveNotice("This seating plan is ready, but saving is not connected for this account yet.");
      return;
    }
    setSaving(true);
    setSaveNotice(null);
    try {
      await props.saveProjection(weddingSeatingOptimizationResultToAfpSendInput({
        result: preview,
        metadata: props.state.workspace.metadata,
      }));
      setSaveNotice(`Seating plan applied for ${preview.assignments.length} guest${preview.assignments.length === 1 ? "" : "s"}.`);
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("The seating plan could not be applied. Your current plan has not changed.");
    } finally {
      setSaving(false);
    }
  }

  function showSeatingAlternatives() {
    const nextAlternatives = buildWeddingSeatingAlternativeResults({
      people: props.state.seatingPlan.optimizationPeople,
      tables: props.state.seatingPlan.optimizationTables,
      preservedAssignments: props.state.seatingPlan.acceptedOptimization?.assignments,
      count: 2,
    });
    setAlternatives(nextAlternatives);
    setSaveNotice(nextAlternatives.length > 0
      ? "Here are other ways to seat people without changing your saved guest list."
      : "Add more tables or attending guests before OmnyID can show a different option.");
  }

  async function saveAlternativeDraft(result: WeddingSeatingOptimizationResult) {
    if (!props.saveProjection) {
      setSaveNotice("This option is ready to review. Saving needs account saving to be connected.");
      return;
    }
    setSaving(true);
    try {
      await props.saveProjection(weddingSeatingOptimizationResultToAfpSendInput({
        result,
        metadata: props.state.workspace.metadata,
      }));
      setSaveNotice("Alternative seating draft saved with this wedding.");
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("This option is ready, but it could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function hideSavedDraft(result: WeddingSeatingOptimizationResult) {
    const fingerprint = result.fingerprint || weddingSeatingOptimizationFingerprint(result);
    if (!fingerprint) {
      setSaveNotice("This saved draft cannot be hidden yet.");
      return;
    }
    if (!props.saveProjection) {
      setSaveNotice("This old draft can be hidden once account saving is connected.");
      return;
    }
    setSaving(true);
    try {
      await props.saveProjection(weddingSeatingDraftArchiveToAfpSendInput({
        fingerprint,
        metadata: props.state.workspace.metadata,
        reasonLabel: "Hidden from the saved draft list by the couple.",
      }));
      setSaveNotice("Old seating draft hidden.");
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("This old draft could not be hidden.");
    } finally {
      setSaving(false);
    }
  }

  async function restoreSavedDraft(result: WeddingSeatingOptimizationResult) {
    const fingerprint = result.fingerprint || weddingSeatingOptimizationFingerprint(result);
    if (!fingerprint || !props.saveProjection) {
      setSaveNotice("This seating draft cannot be restored until account saving is connected.");
      return;
    }
    setSaving(true);
    try {
      await props.saveProjection(weddingSeatingDraftArchiveToAfpSendInput({
        fingerprint,
        metadata: props.state.workspace.metadata,
        action: "restore",
        reasonLabel: "Restored to the saved draft list by the couple.",
      }));
      setSaveNotice("Seating draft restored to the saved list.");
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "save")) return;
      setSaveNotice("This seating draft could not be restored.");
    } finally {
      setSaving(false);
    }
  }

  function previewSeatingInstruction(instruction = seatingInstruction()) {
    const result = runWeddingSeatingConstraintInstruction({
      instruction,
      people: props.state.seatingPlan.optimizationPeople,
      tables: props.state.seatingPlan.optimizationTables,
      currentAssignments: props.state.seatingPlan.acceptedOptimization?.assignments,
    });
    setConstraintRun(result);
    setInstructionNotice(result.statusLabel);
  }

  async function saveSeatingInstruction(instruction = seatingInstruction()) {
    const result = runWeddingSeatingConstraintInstruction({
      instruction,
      people: props.state.seatingPlan.optimizationPeople,
      tables: props.state.seatingPlan.optimizationTables,
      currentAssignments: props.state.seatingPlan.acceptedOptimization?.assignments,
    });
    setConstraintRun(result);
    if (!result.action) {
      setInstructionNotice(result.statusLabel);
      return;
    }
    if (!props.saveProjection) {
      setInstructionNotice("Preview updated. Saving this seating instruction needs account saving to be connected.");
      return;
    }
    setSaving(true);
    try {
      await props.saveProjection(weddingSeatingConstraintActionToAfpSendInput({
        action: result.action,
        metadata: props.state.workspace.metadata,
      }));
      setInstructionNotice("Private seating rule saved. The current seating plan has not changed; apply the preview separately if you want those moves.");
      props.onRefreshWorkspace?.();
    } catch (error) {
      if (showConflict(error, "instruction")) return;
      setInstructionNotice("The seating change preview is ready, but it could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function confirmSeatingChange() {
    const pending = confirmation();
    if (!pending) return;
    setConfirmation(null);
    if (pending.kind === "apply") void applySeatingDraft();
    else if (pending.kind === "alternative" && pending.result) void saveAlternativeDraft(pending.result);
    else if (pending.kind === "hide" && pending.result) void hideSavedDraft(pending.result);
    else if (pending.kind === "restore" && pending.result) void restoreSavedDraft(pending.result);
  }

  return (
    <div class="min-w-0 rounded-[24px] border border-sky-100/80 bg-sky-50/80 p-3 shadow-card sm:rounded-[28px] sm:p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white" style="background-color: #7C3AED" aria-hidden="true">
            <WeddingDashboardIcon id="table-cells" class="h-4 w-4" />
          </span>
          <p class="text-lg font-bold tracking-tight text-sky-950">Seating plan</p>
          <WeddingInfoTip title="Seating tip" tone="sky">
            Start with households, VIPs, accessibility needs, and known guest tensions. Share table counts and meal needs with vendors, but keep private relationship notes only for the couple.
          </WeddingInfoTip>
        </div>
        <span class="max-w-full break-words rounded-full bg-white/80 px-2 py-1 text-xs font-semibold text-sky-900">
          {props.state.seatingPlan.statusLabel}
        </span>
      </div>
      <p class="mt-2 text-sm leading-6 text-sky-900/75">
        {props.state.seatingPlan.summaryLabel}
      </p>
      <WeddingInlineHelpNote class="mt-3">Click or tap a guest, then a table, or drag their name. Hover or focus a name to see dietary, access and relationship notes.</WeddingInlineHelpNote>
      <Show when={livingSeatingEnabled && Boolean(props.state.seatingPlan.acceptedOptimization) && seatingChangeReview().hasChanges}>
        <section
          class="mt-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-3"
          aria-labelledby="wedding-seating-changes-title"
          data-seating-change-fingerprint={seatingChangeReview().fingerprint}
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 id="wedding-seating-changes-title" class="text-sm font-semibold text-amber-950">Seating changes</h3>
              <p class="mt-1 text-xs leading-5 text-amber-950/75">{seatingChangeReview().summaryLabel}</p>
            </div>
            <span class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-semibold text-amber-950">
              {seatingChangeReview().changes.length} to check
            </span>
          </div>
          <div class="mt-2 space-y-2">
            <For each={seatingChangeReview().changes.slice(0, 4)}>
              {(change, index) => (
                <article class={`rounded-xl border border-amber-200 bg-white/85 p-2.5 ${index() !== seatingChangeIndex() % Math.min(4, seatingChangeReview().changes.length) ? "hidden sm:block" : ""}`}>
                  <p class="text-xs font-semibold text-amber-950">{change.title}</p>
                  <p class="mt-1 text-xs leading-5 text-amber-950/70">{change.detail}</p>
                  <button
                    type="button"
                    class="mt-2 rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
                    data-magic-action="open"
                    data-magic-icon="seating"
                    data-magic-label={change.nextActionLabel}
                    data-magic-id={`wedding:seating:change:${change.id}`}
                    onClick={() => openSeatingChange(change)}
                  >
                    {change.nextActionLabel}
                  </button>
                </article>
              )}
            </For>
          </div>
          <Show when={seatingChangeReview().changes.length > 1}>
            <button
              type="button"
              class="mt-2 rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 sm:hidden"
              onClick={() => setSeatingChangeIndex((seatingChangeIndex() + 1) % Math.min(4, seatingChangeReview().changes.length))}
            >
              Next check
            </button>
          </Show>
          <button
            type="button"
            disabled={saving()}
            class="mt-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-200 disabled:opacity-50"
            onClick={() => void acknowledgeSeatingChanges()}
          >
            Keep current plan
          </button>
        </section>
      </Show>
      <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 px-3 py-2">
        <p class="text-sm font-semibold text-sky-950">
          {props.state.seatingPlan.guestRowsConsidered > 0 ? "Seating draft can start from your guest list." : "Add attending guests to start a seating draft."}
        </p>
        <p class="mt-1 text-xs leading-5 text-sky-950/70">
          {props.state.seatingPlan.guestRowsConsidered > 0
            ? "OmnyID can group guests into a first draft when the guest list includes names and attendance. Household, meal, access, and table notes make the draft better."
            : "Once attending guests are saved, this page can suggest table counts and seating follow-ups."}
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-950"
            data-magic-action="assign-seat"
            data-magic-icon="seating"
            data-magic-label={props.state.seatingPlan.guestRowsConsidered > 0 ? "Draft seating plan" : "Add attending guests"}
            data-magic-id="wedding:seating:draft"
            onClick={() => {
              if (props.state.seatingPlan.guestRowsConsidered > 0) {
                // This button lives in more than one surface. Navigate the
                // visible workspace directly before publishing the semantic
                // handoff, so it cannot fall back to a generic task view.
                props.onSelectMenu?.("seating");
                props.onSidebarAction(buildWeddingSeatingDraftSidebarAction(props.state.seatingPlan));
                return;
              }
              requestWeddingGuestRsvpQuickActions();
              props.onSelectMenu?.("guests");
            }}
          >
            {props.state.seatingPlan.guestRowsConsidered > 0 ? "Draft seating plan" : "Add attending guests"}
          </button>
          <button
            type="button"
            class="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-950 transition hover:bg-white"
            data-magic-action="open"
            data-magic-icon="guests"
            data-magic-label="Open guest list"
            data-magic-id="wedding:seating:open-guests"
            onClick={() => props.onSelectMenu?.("guests")}
          >
            Open guest list
          </button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-3 gap-2">
        <div class="rounded-2xl border border-sky-100 bg-white/75 px-2.5 py-2">
          <p class="text-xs font-semibold text-sky-950/65">Assigned</p>
          <p class="mt-1 text-2xl font-semibold text-sky-950">{props.state.seatingPlan.assignedSeatCount}</p>
        </div>
        <div class="rounded-2xl border border-sky-100 bg-white/75 px-2.5 py-2">
          <p class="text-xs font-semibold text-sky-950/65">Unassigned</p>
          <p class="mt-1 text-2xl font-semibold text-sky-950">{props.state.seatingPlan.unassignedAttendingCount}</p>
        </div>
        <div class="rounded-2xl border border-sky-100 bg-white/75 px-2.5 py-2">
          <p class="text-xs font-semibold text-sky-950/65">Tables</p>
          <p class="mt-1 text-2xl font-semibold text-sky-950">{props.state.seatingPlan.suggestedTableCount}</p>
        </div>
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5">
        <span class="max-w-full break-words rounded-full border border-sky-100 bg-white/80 px-2 py-1 text-xs text-sky-950/75">
          {props.state.seatingPlan.householdGroupCount} household group{props.state.seatingPlan.householdGroupCount === 1 ? "" : "s"}
        </span>
        <span class="max-w-full break-words rounded-full border border-sky-100 bg-white/80 px-2 py-1 text-xs text-sky-950/75">
          {props.state.seatingPlan.vipOrWeddingPartyCount} VIP/party guest{props.state.seatingPlan.vipOrWeddingPartyCount === 1 ? "" : "s"}
        </span>
      </div>
      <Show when={props.state.seatingPlan.warningLabels.length > 0} fallback={
        <p class="mt-3 rounded-2xl border border-sky-100 bg-white/70 px-2.5 py-2 text-sm leading-6 text-sky-950/75">
          Seating looks okay right now.
        </p>
      }>
        <ul class="mt-3 space-y-1">
          <For each={props.state.seatingPlan.warningLabels}>
            {(label) => <li class="text-xs leading-5 text-sky-950/70">{label}</li>}
          </For>
        </ul>
      </Show>
      <Show when={props.state.seatingPlan.actionItems.length > 0}>
        <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
          <p class="text-xs font-semibold text-sky-950/70">Seating to-dos</p>
          <ul class="mt-2 space-y-2">
            <For each={props.state.seatingPlan.actionItems.slice(0, 4)}>
              {(item) => (
                <li class="rounded-xl border border-sky-100 bg-sky-50/70 px-2.5 py-2 text-xs leading-5 text-sky-950/70">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span><span class="font-semibold">{item.title}</span> - {item.priorityLabel}</span>
                    <button
                      type="button"
                      class="rounded-full border border-sky-100 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-sky-950 transition hover:bg-white"
                      data-magic-action="open"
                      data-magic-icon="task"
                      data-magic-label={`Open task: ${item.title}`}
                      data-magic-id={`wedding:seating:task:${item.id}`}
                      onClick={() => props.onSidebarAction(seatingTaskSidebarAction(item.title, props.state))}
                    >
                      Open task
                    </button>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </div>
      </Show>
      <Show when={displayedPreview()}>
        {(preview) => (
          <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs font-semibold text-sky-950/70">Draft seating suggestion</p>
              <span class="rounded-full bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-950">
                {preview().assignments.length} placed
              </span>
            </div>
            <p class="mt-2 text-xs leading-5 text-sky-950/70">
              {preview().explanationLabels[0] ?? "OmnyID has a first seating draft ready for review."}
            </p>
            <Show when={preview().proactiveIssueLabels.length > 0}>
              <p class="mt-2 text-xs leading-5 text-sky-950/70">
                {preview().proactiveIssueLabels[0]}
              </p>
            </Show>
            <div class="mt-2 grid gap-1.5 sm:grid-cols-2">
              <For each={preview().assignments.slice(0, 4)}>
                {(assignment) => (
                  <p class="rounded-xl border border-sky-100 bg-sky-50/70 px-2.5 py-2 text-xs leading-5 text-sky-950/70">
                    <span class="font-semibold">{assignment.personLabel}</span> - {assignment.tableLabel}
                  </p>
                )}
              </For>
            </div>
            <Show when={suggestedMoves().length > 0}>
              <div class="mt-3 space-y-2" aria-label="Suggested seating moves">
                <For each={suggestedMoves()}>
                  {(move) => (
                    <article class="rounded-xl border border-sky-100 bg-sky-50/70 p-2.5">
                      <p class="text-xs font-semibold text-sky-950">{move.personLabel}: {move.currentLabel} → {move.proposedLabel}</p>
                      <p class="mt-1 text-xs leading-5 text-sky-950/75">Why: {move.reasonLabel}</p>
                      <p class="text-xs leading-5 text-sky-950/75">Trade-off: {move.tradeoffLabel}</p>
                      <div class="mt-2 flex flex-wrap gap-2">
                        <button type="button" disabled={!move.canApply || saving()} class="rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" onClick={() => reviewSuggestedMove(move)}>Apply this move</button>
                        <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950" onClick={() => seatingCanvasAnchor?.scrollIntoView({ behavior: "smooth", block: "start" })}>Choose another seat</button>
                        <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950" onClick={() => {
                          setConstraintRun(null);
                          setSaveNotice(`${move.personLabel}'s saved placement was kept.`);
                        }}>Keep current placement</button>
                      </div>
                    </article>
                  )}
                </For>
              </div>
            </Show>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving() || preview().hardViolations.length > 0}
                class="rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-950 disabled:cursor-not-allowed disabled:opacity-50"
                data-magic-action="approve"
                data-magic-icon="save"
                data-magic-label={saving() ? "Saving..." : preview().applyLabel}
                data-magic-id="wedding:seating:apply-draft"
                onClick={() => setConfirmation({ kind: "apply" })}
              >
                {saving() ? "Saving..." : preview().applyLabel}
              </button>
              <button
                type="button"
                class="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-950 transition hover:bg-white"
                data-magic-action="swap-table"
                data-magic-icon="swap"
                data-magic-label={preview().alternativeLabel}
                data-magic-id="wedding:seating:show-alternatives"
                onClick={showSeatingAlternatives}
              >
                {preview().alternativeLabel}
              </button>
            </div>
            <Show when={preview().hardViolations.length > 0}>
              <p class="mt-2 text-xs leading-5 text-amber-900">Resolve {preview().hardViolations.length} required seating check{preview().hardViolations.length === 1 ? "" : "s"} before this suggestion can be applied.</p>
            </Show>
            <Show when={saveNotice()}>
              {(notice) => <p class="mt-2 text-xs leading-5 text-sky-950/65">{notice()}</p>}
            </Show>
            <Show when={alternatives().length > 0}>
              <div class="mt-3 space-y-2">
                <For each={alternatives()}>
                  {(option, index) => (
                    <div class="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <p class="text-xs font-semibold text-sky-950/70">Option {index() + 1}</p>
                        <span class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-semibold text-sky-950">
                          {option.totalScore >= 0 ? "+" : ""}{option.totalScore} fit
                        </span>
                      </div>
                      <p class="mt-1 text-xs leading-5 text-sky-950/65">
                        {option.explanationLabels[0] ?? "Alternative seating draft."}
                      </p>
                      <WeddingSeatingOptionThumbnail
                        label={`Floor-plan preview for seating option ${index() + 1}`}
                        tables={props.state.seatingPlan.optimizationTables}
                        result={option}
                        fallbackTableLayout={props.state.seatingPlan.acceptedOptimization?.tableLayout}
                      />
                      <button
                        type="button"
                        disabled={saving()}
                        class="mt-2 rounded-full bg-sky-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-950 disabled:cursor-not-allowed disabled:opacity-50"
                        data-magic-action="approve"
                        data-magic-icon="save"
                        data-magic-label={`Save seating option ${index() + 1}`}
                        data-magic-id={`wedding:seating:alternative:${index() + 1}:save`}
                        onClick={() => setConfirmation({ kind: "alternative", result: option })}
                      >
                        Save this option
                      </button>
                    </div>
                  )}
                </For>
              </div>
            </Show>
            <Show when={props.state.seatingDraftCards.length > 0}>
              <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
                <p class="text-xs font-semibold text-sky-950/70">Saved seating revisions</p>
                <p class="mt-1 text-[11px] leading-4 text-sky-950/60">Restoring creates a new current revision. It does not erase this history.</p>
                <div class="mt-2 space-y-2">
                  <For each={props.state.seatingDraftCards.slice(0, 4)}>
                    {(draft) => (
                      <div class="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p class="text-xs font-semibold text-sky-950">{draft.title}</p>
                            <p class="mt-1 text-[11px] leading-4 text-sky-950/60">{draft.detailLabel}</p>
                          </div>
                          <span class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-semibold text-sky-950">
                            {draft.statusLabel}
                          </span>
                        </div>
                        <div class="mt-2 flex flex-wrap gap-1.5">
                          <For each={draft.metadataLabels}>
                            {(label) => (
                              <span class="rounded-full border border-sky-100 bg-white/80 px-2 py-1 text-[11px] text-sky-950/70">
                                {label}
                              </span>
                            )}
                          </For>
                        </div>
                        <Show when={!draft.isCurrent}>
                          <div class="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={saving()}
                              class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
                              data-magic-action="approve"
                              data-magic-icon="save"
                              data-magic-label={`Make current: ${draft.title}`}
                              data-magic-id={`wedding:seating:saved-draft:${draft.id}:make-current`}
                              onClick={() => setConfirmation({ kind: "alternative", result: draft.result })}
                            >
                              Restore as current
                            </button>
                            <button
                              type="button"
                              disabled={saving()}
                              class="rounded-full border border-sky-100 bg-white/70 px-3 py-1.5 text-xs font-semibold text-sky-950/70 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                              data-magic-action="dismiss"
                              data-magic-icon="hide"
                              data-magic-label={`Hide old draft: ${draft.title}`}
                              data-magic-id={`wedding:seating:saved-draft:${draft.id}:hide`}
                              onClick={() => setConfirmation({ kind: "hide", result: draft.result })}
                            >
                              Hide old draft
                            </button>
                          </div>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </Show>
            <Show when={props.state.seatingArchivedDraftCards.length > 0}>
              <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
                <p class="text-xs font-semibold text-sky-950/70">Hidden drafts</p>
                <p class="mt-1 text-[11px] leading-4 text-sky-950/60">Hidden drafts remain in the Wedding history and can be restored.</p>
                <div class="mt-2 space-y-2">
                  <For each={props.state.seatingArchivedDraftCards.slice(0, 4)}>
                    {(draft) => (
                      <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
                        <div>
                          <p class="text-xs font-semibold text-sky-950">{draft.title}</p>
                          <p class="mt-1 text-[11px] leading-4 text-sky-950/60">{draft.detailLabel}</p>
                        </div>
                        <button
                          type="button"
                          disabled={saving()}
                          class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
                          data-magic-action="restore"
                          data-magic-icon="restore"
                          data-magic-label={`Restore hidden draft: ${draft.title}`}
                          data-magic-id={`wedding:seating:saved-draft:${draft.id}:restore`}
                          onClick={() => setConfirmation({ kind: "restore", result: draft.result })}
                        >
                          Restore draft
                        </button>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </Show>
            <WeddingSeatingConstraintEditor
              people={props.state.seatingPlan.optimizationPeople}
              constraints={props.state.seatingConstraints}
              saving={saving()}
              notice={instructionNotice()}
              onPreview={previewStructuredConstraint}
              onSave={(action) => void saveStructuredConstraint(action)}
              onStatus={(action, status) => void setConstraintStatus(action, status)}
              onDescribePreview={(instruction) => {
                setSeatingInstruction(instruction);
                previewSeatingInstruction(instruction);
              }}
              onDescribeSave={(instruction) => {
                setSeatingInstruction(instruction);
                void saveSeatingInstruction(instruction);
              }}
            />
          </div>
        )}
      </Show>
      <Show when={livingSeatingEnabled}>
        <div ref={seatingCanvasAnchor} tabindex="-1" class="scroll-mt-4 outline-none">
          <WeddingSeatingCanvas
            workspaceId={props.state.workspace.metadata.responseWorkspaceId}
            people={props.state.seatingPlan.optimizationPeople}
            tables={props.state.seatingPlan.optimizationTables}
            defaultVenueContext={props.state.seatingPlan.defaultVenueContext}
            result={props.state.seatingPlan.acceptedOptimization}
            draftResult={displayedPreview()}
            saving={saving()}
            onReviewAssignments={(assignments, currentTables) => buildWeddingSeatingOptimizationResult({
              people: props.state.seatingPlan.optimizationPeople,
              tables: currentTables.map((table) => ({
                ...(props.state.seatingPlan.optimizationTables.find((candidate) => candidate.id === table.id) ?? {}),
                id: table.id,
                label: table.label,
                capacity: table.capacity,
              })),
              preservedAssignments: assignments.map((assignment) => ({
                ...assignment,
                placementIntent: "manual" as const,
                preservePlacement: true,
              })),
            })}
            onApply={(result) => setConfirmation({ kind: "alternative", result })}
          />
        </div>
        <WeddingConfirmDialog
          open={Boolean(confirmation())}
          title={confirmation()?.kind === "hide"
            ? "Hide this seating draft?"
            : confirmation()?.kind === "restore"
              ? "Restore this seating draft?"
              : "Apply this seating change?"}
          detail={confirmation()?.kind === "hide"
            ? "The draft will leave the active saved-draft list. Your guest list and other seating drafts will not change."
            : confirmation()?.kind === "restore"
              ? "The draft will return to the saved-draft list without changing the current table assignments."
            : "This saves the displayed table assignments as the current seating draft. Review the people and table counts before confirming."}
          confirmLabel={confirmation()?.kind === "hide" ? "Hide draft" : confirmation()?.kind === "restore" ? "Restore draft" : "Apply plan"}
          destructive={confirmation()?.kind === "hide"}
          busy={saving()}
          onCancel={() => setConfirmation(null)}
          onConfirm={confirmSeatingChange}
        />
      </Show>
      <Show when={seatingOutput()}>
        {(output) => (
          <section class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3" aria-labelledby="seating-output-title">
            <h3 id="seating-output-title" class="text-xs font-semibold text-sky-950/70">Outputs from this saved seating revision</h3>
            <p class="mt-1 text-xs leading-5 text-sky-950/70">
              These files are generated from the current saved plan and do not send anything. {output().unresolvedChairCount > 0 ? `${output().unresolvedChairCount} guest chair assignment still needs review.` : "Every included guest has a stable chair."}
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" class="min-h-11 rounded-lg border border-sky-300 px-3 text-xs font-semibold" onClick={() => {
                const url = URL.createObjectURL(new Blob([weddingSeatingFloorSvg(props.state.seatingPlan.acceptedOptimization!)], { type: "image/svg+xml" }));
                const anchor = document.createElement("a"); anchor.href = url; anchor.download = "wedding-floor-plan.svg"; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}>Floor plan image (SVG)</button>
              <For each={["couple", "venue", "caterer"] as const}>{(audience) => <button type="button" class="min-h-11 rounded-lg border border-sky-300 px-3 text-xs font-semibold" onClick={() => {
                const content = weddingSeatingPrintPack(output(), props.state.seatingPlan.acceptedOptimization!, audience);
                const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" }));
                const anchor = document.createElement("a"); anchor.href = url; anchor.download = `wedding-seating-${audience}.html`; anchor.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                setSaveNotice(`Downloaded ${audience} print pack. Open it to print or save as PDF; regenerate after edits.`);
              }}>Print pack: {audience}</button>}</For>

              <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-50" onClick={() => {
                downloadSeatingCsv("wedding-seating-alphabetical-finder.csv", weddingSeatingAlphabeticalFinderCsv(output()));
                setSaveNotice("Downloaded an alphabetical finder from the current seating revision.");
                void recordOutputDownload("alphabetical_finder");
              }}>Alphabetical finder CSV</button>
              <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-50" onClick={() => {
                downloadSeatingCsv("wedding-place-cards.csv", weddingSeatingPlaceCardCsv(output()));
                setSaveNotice("Downloaded place-card data without private meal or accessibility notes.");
                void recordOutputDownload("place_cards");
              }}>Place-card CSV</button>
              <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-50" onClick={() => {
                downloadSeatingCsv("wedding-caterer-table-counts.csv", weddingSeatingCatererCountCsv(output()));
                setSaveNotice("Downloaded table meal counts. No dietary or accessibility note text was included.");
                void recordOutputDownload("caterer_counts");
              }}>Caterer counts CSV</button>
              <button type="button" class="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-50" onClick={() => {
                downloadSeatingCsv("wedding-venue-layout.csv", weddingSeatingVenueLayoutCsv(output()));
                setSaveNotice("Downloaded venue table geometry and counts without guest names or private notes.");
                void recordOutputDownload("venue_layout");
              }}>Venue layout CSV</button>
            </div>
          </section>
        )}
      </Show>
      <Show when={props.state.seatingPlan.tableBriefs.length > 0}>
        <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
          <p class="text-xs font-semibold text-sky-950/70">Table notes</p>
          <div class="mt-2 space-y-1.5">
            <For each={props.state.seatingPlan.tableBriefs.slice(0, 4)}>
              {(brief) => (
                <p class="text-xs leading-5 text-sky-950/70">
                  <span class="font-semibold">{brief.tableLabel}</span> - {brief.summaryLabel}
                </p>
              )}
            </For>
          </div>
        </div>
      </Show>
      <Show when={props.state.seatingPlan.vendorBriefLines.length > 0}>
        <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
          <p class="text-xs font-semibold text-sky-950/70">Notes for vendors</p>
          <ul class="mt-2 space-y-1">
            <For each={props.state.seatingPlan.vendorBriefLines.slice(0, 4)}>
              {(line) => <li class="text-xs leading-5 text-sky-950/70">{line}</li>}
            </For>
          </ul>
        </div>
      </Show>
      <Show when={props.state.seatingPlan.dietaryAccessibilityBrief.dietarySummaryLabels.length > 0 || props.state.seatingPlan.dietaryAccessibilityBrief.accessibilitySummaryLabels.length > 0}>
        <div class="mt-3 rounded-2xl border border-sky-100 bg-white/75 p-3">
          <p class="text-xs font-semibold text-sky-950/65">Meal and access notes</p>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <For each={[...props.state.seatingPlan.dietaryAccessibilityBrief.dietarySummaryLabels, ...props.state.seatingPlan.dietaryAccessibilityBrief.accessibilitySummaryLabels].slice(0, 6)}>
              {(label) => (
                <span class="max-w-full break-words rounded-full border border-sky-100 bg-sky-50 px-2 py-1 text-xs text-sky-950/75">
                  {label}
                </span>
              )}
            </For>
          </div>
          <Show when={props.state.seatingPlan.dietaryAccessibilityBrief.approvalRequiredLabels.length > 0}>
            <ul class="mt-2 space-y-1">
              <For each={props.state.seatingPlan.dietaryAccessibilityBrief.approvalRequiredLabels.slice(0, 3)}>
                {(label) => <li class="text-xs leading-5 text-sky-950/70">{label}</li>}
              </For>
            </ul>
          </Show>
          <p class="mt-2 text-xs leading-5 text-sky-950/60">
            {props.state.seatingPlan.dietaryAccessibilityBrief.correctionLoopLabel}
          </p>
        </div>
      </Show>
      <Show when={props.state.seatingPlan.tableLabels.length > 0}>
        <p class="mt-3 text-xs leading-5 text-sky-950/65">
          Tables: {props.state.seatingPlan.tableLabels.slice(0, 6).join(", ")}
        </p>
      </Show>
      <WeddingSeatingPublication weddingPlanId={props.state.workspace.metadata.weddingPlanId} workspaceId={props.state.workspace.metadata.responseWorkspaceId} ready={Boolean(props.state.seatingPlan.acceptedOptimization?.assignments.length)} />
        <WeddingSeatingCollaboratorsCard
        weddingPlanId={props.state.workspace.metadata.weddingPlanId}
        responseWorkspaceId={props.state.workspace.metadata.responseWorkspaceId}
      />
    </div>
  );
}
