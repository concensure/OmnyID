import type { WeddingArtifactSummary } from "./weddingArtifactState";
import type { DecisionPlanScope } from "./decisionPlanEditState";
import type { DecisionCoverageSuggestion } from "./weddingDecisionSuggestions";
import { findDecisionTopic } from "./weddingDecisionTopics";
export type DecisionReviewSource={id:string;label:string;text:string};
export function decisionReviewSources(scope:DecisionPlanScope,artifacts:readonly WeddingArtifactSummary[]):DecisionReviewSource[]{
 if(scope.kind!=="wedding"||!scope.weddingPlanId||!scope.responseWorkspaceId)return [];
 return artifacts.filter(a=>a.metadata.weddingPlanId===scope.weddingPlanId&&a.metadata.responseWorkspaceId===scope.responseWorkspaceId&&a.approvalState!=="archived"&&["research","timeline","vendor_table","quote"].includes(a.kind)).slice(0,12).map(a=>({id:a.id,label:a.title.slice(0,160),text:a.searchText.slice(0,1400)})).filter(a=>a.text.trim());
}
export function decisionReviewSuggestions(value:unknown,sources:readonly DecisionReviewSource[]):DecisionCoverageSuggestion[]{
 const checks=(value as {checks?:unknown[]})?.checks;if(!Array.isArray(checks))return [];
 const seen=new Set<string>();return checks.flatMap(raw=>{const c=raw as Record<string,unknown>,source=sources.find(s=>s.id===c?.source_id),topic=typeof c?.topic_id==="string"?findDecisionTopic(c.topic_id):null;
 if(!source||!topic||seen.has(topic.id)||!["applicability","execution","contradiction"].includes(String(c.kind)))return [];seen.add(topic.id);
 const reason=c.kind==="contradiction"?"AI found a possible conflict in the selected evidence. Compare the source before deciding.":c.kind==="execution"?"AI suggests checking how this will be carried out. The excerpt does not confirm arrangements.":"AI suggests this topic may apply. Review the source and your preferences before including it.";
 return [{topicId:topic.id,reason,sourceLabel:source.label,sourceId:source.id,observedAt:new Date().toISOString()}];}).slice(0,6);
}
