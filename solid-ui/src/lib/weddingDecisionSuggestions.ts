import type { AfpMessage } from "./api";
import type { WeddingArtifactSummary } from "./weddingArtifactState";
import type { DecisionPlanScope } from "./decisionPlanEditState";
import { findDecisionTopic } from "./weddingDecisionTopics";

export type DecisionCoverageSuggestion = { topicId: string; reason: string; sourceLabel: string; sourceId: string; observedAt: string | null };
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";

/** Only already-authorised projections enter here. Exact plan/workspace checks add defence in depth.
 * Rules suggest a review, not a fact, commitment or completion. No raw document/private health text is copied. */
export function weddingDecisionSuggestions(input: { scope: DecisionPlanScope; messages: readonly AfpMessage[]; artifacts: readonly WeddingArtifactSummary[] }): DecisionCoverageSuggestion[] {
  const { scope } = input;
  if (scope.kind !== "wedding" || !scope.weddingPlanId || !scope.responseWorkspaceId) return [];
  const sameScope = (plan: unknown, workspace: unknown) => plan === scope.weddingPlanId && workspace === scope.responseWorkspaceId;
  const suggestions = new Map<string, DecisionCoverageSuggestion>();
  const add = (key: string, reason: string, sourceLabel: string, sourceId: string, observedAt: string | null) => {
    const topicId = `coverage-topic:${key}`;
    if (sourceId && findDecisionTopic(topicId) && !suggestions.has(topicId)) suggestions.set(topicId, { topicId, reason, sourceLabel, sourceId, observedAt });
  };
  const profile = input.messages.filter(message => {
    const content = record(message.content);
    return message.subtype === "wedding_intake_profile" && content.kind === "wedding_intake_profile"
      && sameScope(content.wedding_plan_id, content.response_workspace_id)
      && Number.isFinite(Date.parse(message.timestamp));
  }).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp) || a.id.localeCompare(b.id))[0];
  if (profile) {
    const content = record(profile.content);
    const atmosphere = text(content.atmosphere_description).toLowerCase();
    const priorities = Array.isArray(content.top_priorities) ? content.top_priorities.filter(value => typeof value === "string").join(" ").toLowerCase() : "";
    const suggest = (key: string, reason: string) => add(key, reason, "Latest wedding intake", profile.id, profile.timestamp);
    if (/\b(outdoor|garden|beach|open.air)\b/.test(atmosphere)) suggest("weather-backup", "Your atmosphere notes mention an outdoor setting. Check whether any part of the day needs a weather alternative.");
    if (/\b(music|dancing|dance|playlist)\b/.test(priorities)) {
      suggest("reception-music", "Your priorities mention music or dancing. Review the approach you want.");
      suggest("music-playback", "Music appears in your priorities. Equipment and a person to cue tracks may need a separate check.");
    }
    if (/\b(access|accessibility|inclusive|inclusion)\b/.test(priorities)) suggest("step-free-route", "Your priorities mention access or inclusion. Confirm the actual arrival route with the venue.");
    if (text(content.vow_preference) && !/^(none|no|undecided|not.sure)$/i.test(text(content.vow_preference))) suggest("ceremony-vows", "Your intake includes a vow preference. Check whether personal vows need their own decision.");
  }
  const artifacts = input.artifacts.filter(artifact => sameScope(artifact.metadata.weddingPlanId, artifact.metadata.responseWorkspaceId) && artifact.approvalState !== "archived")
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
  for (const artifact of artifacts) {
    const title = artifact.title.toLowerCase();
    const observed = Number.isFinite(artifact.createdAt) && artifact.createdAt > 0 ? new Date(artifact.createdAt).toISOString() : null;
    const suggest = (key: string, reason: string) => add(key, reason, artifact.title.slice(0, 160), artifact.id, observed);
    if (/\b(weather|rain|outdoor|garden|beach)\b/.test(title)) suggest("weather-backup", "A planning document mentions weather or an outdoor setting. It may contain a backup arrangement to review.");
    if (/\b(music|sound|playlist|speaker|dj|band)\b/.test(title)) suggest("music-playback", "A planning document mentions music or sound. Review equipment, timing and who operates it; a document does not confirm these are arranged.");
    if (/\b(accessibility|step.free|wheelchair)\b/.test(title)) suggest("step-free-route", "A planning document mentions access. Review the route and confirmations without copying private guest details here.");
    if (artifact.kind === "timeline") suggest("day-contacts", "A timeline is available. Check who receives the handover and handles questions on the day.");
  }
  return [...suggestions.values()].slice(0, 8);
}
