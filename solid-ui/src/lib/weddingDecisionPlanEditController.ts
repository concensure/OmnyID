import { createSignal, untrack } from "solid-js";
import { categoryDecisionFollowUps } from "./weddingDecisionCoverage";
import { findDecisionTopic, topicMatches } from "./weddingDecisionTopics";
import type { AfpMessage, SendAfpMessageInput } from "@/lib/api";
import type { WeddingPersonalOsRankedItem } from "@/lib/weddingPersonalOsProjectionState";
import {
  applyCustomPlanDecision,
  applyDecisionApplicability,
  customPlanDecisionToAfpSendInput,
  decisionApplicabilityToAfpSendInput,
  decisionPlanEditStateFromMessages,
  directCausalDecisionFollowUps,
  loadDecisionPlanEditState,
  mergeDecisionPlanEditState,
  newCustomPlanDecision,
  saveDecisionPlanEditState,
  type DecisionPlanEditState,
  type DecisionPlanScope,
  type CustomPlanDecision,
} from "@/lib/decisionPlanEditState";

export function weddingCustomDecisionItem(decision: CustomPlanDecision): WeddingPersonalOsRankedItem {
  return {
    id: decision.id, kind: "decision", title: decision.title,
    pressureFamily: "attention", rankWeight: decision.dueAt ? 28 : 12,
    dueLabel: decision.dueAt ? `Due ${new Date(decision.dueAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}` : null,
    dueAt: decision.dueAt,
    explanation: decision.note || (decision.parentDecisionTitle ? `Follow-up to ${decision.parentDecisionTitle}.` : "Added by the couple to their wedding plan."),
    evidenceLabels: decision.parentDecisionTitle ? [`Linked to: ${decision.parentDecisionTitle}`] : [],
    sourceSurface: "decision_queue", simulatorSeedKind: "decision",
    linkedArtifactId: null, workspaceMenu: null,
    actionMetadata: { custom_plan_decision: true, custom_choices: decision.choices, parent_decision_id: decision.parentDecisionId, coverage_topic_id: findDecisionTopic(decision.id)?.id },
    decisionContract: null,
  };
}

export function createWeddingDecisionPlanEditController(input: {
  scope: DecisionPlanScope;
  messages: readonly AfpMessage[];
  getItems: () => readonly WeddingPersonalOsRankedItem[];
  saveProjection?: ((value: SendAfpMessageInput) => Promise<unknown>) | null;
  refresh?: (() => void) | null;
}) {
  const initial = mergeDecisionPlanEditState(
    loadDecisionPlanEditState(input.scope),
    decisionPlanEditStateFromMessages(input.messages, input.scope),
  );
  const [state, setState] = createSignal<DecisionPlanEditState>(initial);
  const [notApplicableCandidate, setNotApplicableCandidate] = createSignal<WeddingPersonalOsRankedItem | null>(null);
  const [showEditor, setShowEditor] = createSignal(false);
  const [editorParent, setEditorParent] = createSignal<WeddingPersonalOsRankedItem | null>(null);
  const [title, setTitle] = createSignal("");
  const [choices, setChoices] = createSignal("");
  const [dueAt, setDueAt] = createSignal("");
  const [note, setNote] = createSignal("");
  const [notice, setNotice] = createSignal<string | null>(null);
  const [undoItem, setUndoItem] = createSignal<WeddingPersonalOsRankedItem | null>(null);

  const persist = (next: DecisionPlanEditState) => {
    setState(next);
    saveDecisionPlanEditState(input.scope, next);
  };
  const sync = (value: SendAfpMessageInput, fallback: string, refreshAfterSync = true) => {
    if (!input.saveProjection) return;
    void input.saveProjection(value).then(() => {
      if (refreshAfterSync) input.refresh?.();
    }).catch(() => setNotice(fallback));
  };
  const projectMessages = (messages: readonly AfpMessage[]) => {
    const next = mergeDecisionPlanEditState(untrack(state), decisionPlanEditStateFromMessages(messages, input.scope));
    persist(next);
  };
  const saveApplicability = (item: WeddingPersonalOsRankedItem, requestedState: "not_applicable" | "restored") => {
    const affected = requestedState === "not_applicable" ? [...directCausalDecisionFollowUps(input.getItems(), item.id), ...categoryDecisionFollowUps(input.getItems(), item.id)] : [];
    const change = {
      decisionId: item.id,
      title: item.title,
      state: requestedState,
      affectedDecisionIds: affected.map((candidate) => candidate.id),
      affectedDecisionTitles: affected.map((candidate) => candidate.title),
      changedAt: new Date().toISOString(),
    } as const;
    persist(applyDecisionApplicability(state(), change));
    setNotApplicableCandidate(null);
    setUndoItem(requestedState === "not_applicable" ? item : null);
    setNotice(requestedState === "not_applicable"
      ? "Removed from Today. Notes, quotes, bookings and previous answers are still saved."
      : "Decision restored to the wedding plan.");
    sync(decisionApplicabilityToAfpSendInput(input.scope, change), "Saved on this device. OmnyID will sync the plan choice when the connection returns.");
  };
  const openEditor = (parent: WeddingPersonalOsRankedItem | null = null) => {
    setEditorParent(parent);
    setTitle(""); setChoices(""); setDueAt(""); setNote("");
    setShowEditor(true);
  };
  const saveDecision = () => {
    if (!title().trim()) return;
    const parent = editorParent();
    const decision = newCustomPlanDecision({
      title: title(), choices: choices().split(/\r?\n|,/),
      dueAt: dueAt() ? new Date(`${dueAt()}T12:00:00`).toISOString() : null,
      note: note(), parentDecisionId: parent?.id, parentDecisionTitle: parent?.title,
    });
    persist(applyCustomPlanDecision(state(), decision));
    setShowEditor(false);
    setNotice(parent ? "Follow-up decision added and linked to its source." : "Decision added to your wedding plan.");
    sync(customPlanDecisionToAfpSendInput(input.scope, decision), "Added on this device. OmnyID will sync the decision when the connection returns.", false);
  };
  const completeDecision = (item: WeddingPersonalOsRankedItem) => {
    const current = state().customDecisions.find((decision) => decision.id === item.id);
    if (!current) return;
    const completed = { ...current, status: "completed" as const, changedAt: new Date().toISOString() };
    persist(applyCustomPlanDecision(state(), completed));
    setNotice("Custom decision marked complete. You can still add a linked follow-up from Past decisions.");
    sync(customPlanDecisionToAfpSendInput(input.scope, completed), "Completed on this device. OmnyID will sync when the connection returns.");
  };

  const includeCoverageTopic = (id: string, topicTitle: string, reviewedSource?: string) => {
    const existing = input.getItems().find(item => item.id === id);
    const prior = state().customDecisions.find(item => item.id === id);
    const topic = findDecisionTopic(id);
    if (!existing && !prior && !input.getItems().some(item => topicMatches(item, id)) && !categoryDecisionFollowUps(input.getItems(), id).length) {
      const decision = { ...newCustomPlanDecision({ title: topic?.title ?? `Plan ${topicTitle.toLowerCase()}`, choices: topic?.choices, note: [topic?.prompt ?? "Included from your known-topic coverage review. Nothing is booked or sent.", reviewedSource?.slice(0, 1000)].filter(Boolean).join("\n\n") }), id };
      persist(applyCustomPlanDecision(state(), decision));
      sync(customPlanDecisionToAfpSendInput(input.scope, decision), "Added on this device. Account sync did not complete.", false);
    }
    const item = existing ?? weddingCustomDecisionItem(prior ?? { ...newCustomPlanDecision({ title: topicTitle }), id });
    saveApplicability(item, "restored");
  };

  const setCoverageCompletion = (id: string, completed: boolean, completionNote = "") => {
    const prior = state().customDecisions.find(item => item.id === id);
    const topic = findDecisionTopic(id);
    // Generated tasks retain their existing approval/booking contracts.
    if (!prior && (!topic || input.getItems().some(item => topicMatches(item, id)))) return;
    if (completed && !completionNote.trim()) return;
    if (!completed && (!prior || prior.status !== "completed")) return;
    const now = new Date().toISOString();
    const decision: CustomPlanDecision = {
      ...(prior ?? { ...newCustomPlanDecision({ title: topic!.title, note: topic!.prompt, choices: topic!.choices }), id }),
      status: completed ? "completed" : "open", changedAt: now,
      completionNote: completed ? completionNote.trim().slice(0, 2000) : prior?.completionNote,
      completedAt: completed ? now : prior?.completedAt,
    };
    persist(applyCustomPlanDecision(state(), decision));
    sync(customPlanDecisionToAfpSendInput(input.scope, decision), "Saved on this device. Account sync did not complete.", false);
    saveApplicability(weddingCustomDecisionItem(decision), "restored");
    setNotice(completed ? "Recorded as sorted with your note. This does not confirm a booking or send anything." : "Reopened with your previous completion note retained.");
  };

  return {
    state, projectMessages, notApplicableCandidate, setNotApplicableCandidate,
    showEditor, setShowEditor, editorParent, title, setTitle, choices, setChoices,
    dueAt, setDueAt, note, setNote, notice, undoItem,
    saveApplicability, openEditor, saveDecision, completeDecision, includeCoverageTopic, setCoverageCompletion,
  };
}
