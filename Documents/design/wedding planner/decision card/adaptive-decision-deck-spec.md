# Adaptive decision coverage — extension specification

Task WED-464. Reference: `adaptive and complete decision deck.md`. The reference is a
direction, not a mandate for a parallel planning system or replacement onboarding.

## Outcome and boundary

Keep the active decision deck and its primary action. Add a collapsed **All decisions
& categories** review inside the existing Plan controls. Couples can search current
cards, existing vendor categories and saved exclusions, filter Included / To review /
Not needed, and explicitly add categories back after changing their minds. An empty
search offers the existing custom decision composer with the search text prefilled.

The first release covers known vendor categories and current/custom cards. It does
not claim a complete wedding ontology. Songs, unusual traditions and other missing
topics can be registered through the existing custom decision mechanism. Explainable
AI gap reconciliation and richer library bundles are later phases, not silently
implied by a percentage or a completion badge.

## Existing authorities

Extend `WeddingDecisionPlanControls`, `createWeddingDecisionPlanEditController` and
`decisionPlanEditState`; reuse `WEDDING_VENDOR_CHECKLIST` as the category vocabulary.
Category IDs are stable `coverage-category:<existing-category-id>` identifiers.
Existing generated card IDs and the `vendor_lead_time_category_id` metadata remain
authoritative; never fuzzy-match titles to infer exclusions.

Reuse scoped append-only `decision_plan_applicability` and
`decision_plan_custom_decision` AFP records, existing plan/account storage, and the
current shared-plan authorization. No extra database, permissions or publication
path. A category inclusion uses an existing matching card when present, or one
deterministically identified custom card. Repeat inclusion must not duplicate it.

## Reversibility and commitments

Not needed opens the existing confirmation with an explicit affected-card list.
Category exclusions suppress only matching vendor-category cards and their explicit
causal follow-ups; no guessed cascade from florist to candles/decor or DJ to songs.
Exclusions remain searchable. Add back appends a restored event; individually
excluded decisions retain their own preferences. Bookings, quotes, answers and
completed decisions are never deleted or silently reopened. Tell couples to review
existing commitments before changing plans; this release does not infer contractual
cancellation or automatically cancel vendors.

Decide later remains the existing reminder/deferral path on active cards. Completed
work remains in Past decisions. These are not represented as Not needed. A future
Already sorted workflow must capture an outcome through the existing decision
closure authority, not merely hide an unresolved task.

## Interaction

Retain the existing primary card CTA and do not add buttons to its action row.
Coverage opens progressively: review → search/filter → expand one topic → at most
three actions. Native details/summary controls support keyboard use; buttons and
inputs have labels and at least 44 px heights. Lists scroll within phone-sized
containers and wrap without horizontal page overflow. New coverage controls carry
an Experimental tag. Onboarding questions and ordering stay unchanged.

## Verification

Test exclude/add-back across reload, scoped AFP replay, duplicate prevention,
independent-category preservation, existing commitments retained, empty-search
creation, and mobile action reachability. Verify that category-level choices and
individual choices can coexist. Use actual existing controller/components in browser
fixtures and state tests; do not substitute a separate demonstration system.

## Later extensions

1. Curated ceremony/music/weather/accessibility topic bundles, with reviewed aliases
   and explicit dependency edges. Add no legal requirements without source evidence.
2. Progressive coverage review from existing intake answers; preserve the questionnaire.
3. Explainable gaps classified as applicability, execution or contradiction. Show the
   evidence and uncertainty; user approval precedes activating inferred tasks.
4. Document/vendor-event reconciliation through current AFP scope and approval gates.

These phases require their own acceptance tests and task claims before implementation.

## WED-465: curated review and recorded completion

Add fourteen optional topics across Ceremony, Music, Weather & logistics and Guest
access to the existing collapsed coverage view. A planning-area selector narrows the
review without another onboarding questionnaire. Each prompt explains the choice,
provides suggested alternatives when included and explicitly avoids legal or booking
claims. Browsing never creates tasks. Stable coverage-topic identifiers and explicit
coverage_topic_id metadata connect generated cards; search aliases are discovery only,
never fuzzy merging or exclusion rules. DJ/band exclusions cannot suppress songs or
playback. Exact topic exclusions cover explicitly linked generated cards and their
existing direct causal children, with the existing confirmation and restoration.

Already sorted requires an outcome/confirmation note for custom/library decisions.
Use the existing custom-decision AFP with additive completion_note and completed_at
fields; reopening retains these fields, original note, choices, identity and creation
time. Prior events remain in AFP. This is couple-recorded evidence, not independently
verified completion. Existing generated/vendor tasks retain their own completion and
approval contracts. Category placeholders can be reopened only while they are the
sole custom card for that category. Completed custom decisions remain discoverable
through Already sorted even when absent from the active deck.

Expanded review rows expose at most four actions. The completion form replaces those
actions with Save/Cancel and a required, length-limited textarea. Existing active card
primary actions and Decide later reminders are unchanged. No new account, publication,
backend schema or document ingestion path.

Remaining work: intake-informed applicability suggestions; AI-assisted gap suggestions
with source evidence and uncertainty; document/vendor-event reconciliation. These
require explicit review before activation and must consume existing approval/AFP
contracts. No automatic inference is shipped in this phase.

## WED-466: source-backed suggested checks

Use existing authorised AFP intake profiles and document summaries, additionally
requiring exact wedding-plan and response-workspace IDs. Use only the latest dated
intake profile; older answers must not keep stale suggestions alive. Curated rules
recognise outdoor atmosphere, music/access priorities and vow preferences. Document
title mentions of weather, music/sound or access, and timeline documents, suggest
specific reviewed library topics. Do not scan raw guest details or document bodies.
Archived documents and mismatched/missing scope are excluded. Limit to eight unique
topics and show only those still To review. Explicit exclusions, completed and already
included topics suppress suggestions without changing their saved state.

Suggested checks is collapsed within coverage, and each prompt reveals its source,
date and uncertain interpretation. Review this topic filters/opens the existing row;
only the existing Include action activates it. Accepted prompts append source identity
and reason to the existing custom-decision note in AFP. No auto-restore, completion,
external request or replacement questionnaire. These are deterministic suggestions,
not AI analysis or independently verified document gaps. Future semantic AI extraction
and vendor-event reconciliation still require their own evidence and approval gates.


### Structured quote evidence (WED-467)

Existing quote-received AFP events can offer optional weather, sound or step-free-route
checks from structured inclusions/exclusions. Exact plan/workspace matching and verified
attachment extraction are required. Reasons do not copy raw terms or private guest data.
This extends the existing suggestion/Include path, without automatic task activation or
claims that excluded services are arranged. It is not semantic AI document analysis.


## WED-468 selected-excerpt semantic review

Extends the existing coverage suggestions. Couples select up to four eligible scoped planning excerpts, can preview the exact text, and explicitly consent to analysis. The bounded existing funded AI service returns at most six source/topic checks; unexpected identifiers and model prose are discarded. Suggestions explain uncertainty and require the existing Review/Include action. They do not change exclusions, completed topics or onboarding. Changing plan/source context discards old results. This reviews searchable excerpts already supplied by the artifact pipeline; it does not fetch original private documents, guest lists or health records. Provider failure preserves the plan and presents a retry message.
