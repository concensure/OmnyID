import assert from "node:assert/strict";
import test from "node:test";

import { weddingLivingSeatingEnabled } from "@/lib/weddingLivingSeatingFlagState";
import {
  buildWeddingSeatingChangeReview,
  weddingSeatingChangeReviewEvidenceFromAfpMessage,
  weddingSeatingChangeReviewEvidenceToAfpSendInput,
} from "@/lib/weddingSeatingChangeReviewState";
import type { WeddingGuestTrackingRow } from "@/lib/weddingGuestTrackingState";
import type { WeddingSeatingOptimizationAssignment } from "@/lib/weddingSeatingOptimizationState";

function guest(overrides: Partial<WeddingGuestTrackingRow> & Pick<WeddingGuestTrackingRow, "id" | "displayName" | "rsvpStatus">): WeddingGuestTrackingRow {
  return {
    personId: overrides.id,
    householdLabel: "",
    contactLabel: null,
    mealPreference: null,
    dietaryNote: null,
    accessibilityNote: null,
    mealRequired: false,
    eventResponses: [],
    sourceLabel: "Test fixture",
    ...overrides,
  };
}

function assignment(personId: string, tableId = "table-1", seatId = `${tableId}:seat:1`): WeddingSeatingOptimizationAssignment {
  return {
    personId,
    personLabel: personId,
    tableId,
    tableLabel: "Table 1",
    seatId,
    score: 0,
    reasonLabels: [],
  };
}

test("living seating is available by default with an explicit kill switch", () => {
  assert.equal(weddingLivingSeatingEnabled({}), true);
  assert.equal(weddingLivingSeatingEnabled({ VITE_WEDDING_LIVING_SEATING_ENABLED: "false" }), false);
  assert.equal(weddingLivingSeatingEnabled({ VITE_WEDDING_LIVING_SEATING_ENABLED: "true" }), true);
});

test("confirmed unseated and declined assigned guests become checks without moving anyone", () => {
  const currentAssignments = [assignment("declined")];
  const review = buildWeddingSeatingChangeReview({
    guests: [
      guest({ id: "new", displayName: "New Guest", rsvpStatus: "Attending" }),
      guest({ id: "declined", displayName: "Declined Guest", rsvpStatus: "Not attending" }),
    ],
    assignments: currentAssignments,
    baseSeatingFingerprint: "revision-7",
  });
  assert.deepEqual(review.changes.map((item) => item.kind), ["declined_assigned", "confirmed_unseated"]);
  assert.equal(review.changes[0]?.seatId, "table-1:seat:1");
  assert.deepEqual(currentAssignments, [assignment("declined")]);
  assert.match(review.summaryLabel, /No one has been moved/);
});

test("plus-one context and changed locked responses are explicit and urgent first", () => {
  const review = buildWeddingSeatingChangeReview({
    guests: [guest({
      id: "plus-one",
      displayName: "Guest of Sam",
      rsvpStatus: "Attending",
      eventResponses: [{
        invitationId: "invite-1",
        eventId: "event-1",
        attendance: "Attending",
        responseSource: "guest",
        viewedAt: null,
        respondedAt: "2026-11-25T01:00:00Z",
        lockedAt: "2026-11-24T01:00:00Z",
        changed: true,
        revision: 4,
        guestRole: "plus_one",
        companionToPersonId: null,
        namePending: true,
      }],
    })],
    assignments: [],
  });
  assert.equal(review.changes[0]?.kind, "post_lock_change");
  assert.deepEqual(new Set(review.changes.map((item) => item.kind)), new Set([
    "post_lock_change", "confirmed_unseated", "plus_one_context",
  ]));
});

test("changed meal and accessibility details are rechecked without copying private note text", () => {
  const review = buildWeddingSeatingChangeReview({
    guests: [guest({
      id: "alex",
      displayName: "Alex",
      rsvpStatus: "Attending",
      mealPreference: "Vegetarian",
      accessibilityNote: "private wheelchair details",
      eventResponses: [{
        invitationId: "invite-2",
        eventId: "event-1",
        attendance: "Attending",
        responseSource: "guest",
        viewedAt: null,
        respondedAt: "2026-11-25T02:00:00Z",
        lockedAt: null,
        changed: true,
        revision: 2,
      }],
    })],
    assignments: [assignment("alex")],
  });
  assert.deepEqual(review.changes.map((item) => item.kind), ["accessibility_recheck", "meal_recheck"]);
  assert.equal(JSON.stringify(review).includes("private wheelchair details"), false);
});

test("fingerprints are deterministic and response revision changes supersede the input", () => {
  const firstGuest = guest({
    id: "alex", displayName: "Alex", rsvpStatus: "Attending",
    eventResponses: [{
      invitationId: "invite", eventId: "event", attendance: "Attending",
      responseSource: "guest", viewedAt: null, respondedAt: null, lockedAt: null,
      changed: false, revision: 1,
    }],
  });
  const first = buildWeddingSeatingChangeReview({ guests: [firstGuest], assignments: [] });
  const replay = buildWeddingSeatingChangeReview({ guests: [firstGuest], assignments: [] });
  const next = buildWeddingSeatingChangeReview({
    guests: [{ ...firstGuest, eventResponses: [{ ...firstGuest.eventResponses[0]!, revision: 2 }] }],
    assignments: [],
  });
  assert.equal(first.fingerprint, replay.fingerprint);
  assert.notEqual(first.fingerprint, next.fingerprint);
});

test("pending unassigned guests do not create seating noise", () => {
  const review = buildWeddingSeatingChangeReview({
    guests: [guest({ id: "pending", displayName: "Pending", rsvpStatus: "Pending" })],
    assignments: [],
  });
  assert.equal(review.hasChanges, false);
  assert.equal(review.changes.length, 0);
});

test("acknowledged checks stay quiet until that guest response changes again", () => {
  const firstGuest = guest({
    id: "alex",
    displayName: "Alex",
    rsvpStatus: "Attending",
    eventResponses: [{
      invitationId: "invite", eventId: "event", attendance: "Attending",
      responseSource: "guest", viewedAt: null, respondedAt: "2026-11-25T01:00:00Z",
      lockedAt: null, changed: false, revision: 1,
    }],
  });
  const first = buildWeddingSeatingChangeReview({ guests: [firstGuest], assignments: [] });
  const quiet = buildWeddingSeatingChangeReview({
    guests: [firstGuest], assignments: [], acknowledgedChangeIds: first.changes.map((item) => item.id),
  });
  const changed = buildWeddingSeatingChangeReview({
    guests: [{ ...firstGuest, eventResponses: [{ ...firstGuest.eventResponses[0]!, revision: 2 }] }],
    assignments: [], acknowledgedChangeIds: first.changes.map((item) => item.id),
  });

  assert.equal(quiet.hasChanges, false);
  assert.equal(changed.hasChanges, true);
  assert.notEqual(first.changes[0]?.id, changed.changes[0]?.id);
});

test("review acknowledgement round-trips only ids and revision fingerprints", () => {
  const review = buildWeddingSeatingChangeReview({
    guests: [guest({ id: "alex", displayName: "Alex", rsvpStatus: "Attending" })],
    assignments: [],
    baseSeatingFingerprint: "seating-7",
  });
  const input = weddingSeatingChangeReviewEvidenceToAfpSendInput({
    review,
    metadata: { weddingPlanId: "plan-1", responseWorkspaceId: "workspace-1" },
    createdAt: "2026-11-25T03:00:00Z",
  });
  const message = {
    id: "review-1",
    thread_id: input.thread_id,
    from: input.from,
    to: input.to,
    timestamp: input.timestamp!,
    type: input.type,
    kind: input.kind,
    subtype: input.subtype,
    content: input.content,
    views: [], attachments: [], references: input.references ?? [], supertags: input.supertags ?? [],
    metadata: input.metadata ?? {},
  };
  assert.equal(JSON.stringify(input).includes("Alex"), false);
  assert.deepEqual(weddingSeatingChangeReviewEvidenceFromAfpMessage(message), {
    reviewFingerprint: review.fingerprint,
    baseSeatingFingerprint: "seating-7",
    changeIds: review.changes.map((item) => item.id),
    action: "acknowledged",
    createdAt: "2026-11-25T03:00:00Z",
  });
});
