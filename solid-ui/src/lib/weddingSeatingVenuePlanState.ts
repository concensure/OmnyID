import { seatingPixelsPerMeter } from "./weddingSeatingMetricGeometry";
// @locs-version: 1.0
import type { WeddingSeatingTableLayout, WeddingSeatingVenuePlan } from "@/lib/weddingSeatingOptimizationState";

export type WeddingSeatingPlanningCheck = {
  id: string;
  firstTableId: string;
  secondTableId: string;
  measuredMeters: number;
  thresholdMeters: number;
  status: "below_couple_threshold" | "meets_couple_threshold" | "venue_confirmed";
  label: string;
};

function finite(value: number): boolean {
  return Number.isFinite(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function bounded(value: unknown, minimum: number, maximum: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(minimum, Math.min(maximum, value))
    : fallback;
}

export function weddingSeatingVenuePlanFromValue(value: unknown): WeddingSeatingVenuePlan | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const calibration = record.calibration && typeof record.calibration === "object" ? record.calibration as Record<string, unknown> : {};
  const attachmentId = text(record.attachmentId ?? record.attachment_id);
  const uploadMessageId = text(record.uploadMessageId ?? record.upload_message_id);
  const sha256 = text(record.sha256);
  const knownDistanceMeters = bounded(calibration.knownDistanceMeters ?? calibration.known_distance_meters, 0.1, 500, 0);
  const room = record.roomDimensionsMeters && typeof record.roomDimensionsMeters === "object" ? record.roomDimensionsMeters as Record<string, unknown> : null;
  const roomWidth = room ? bounded(room.width, 0.5, 500, 0) : 0;
  const roomLength = room ? bounded(room.length, 0.5, 500, 0) : 0;
  const recordedAt = text(calibration.recordedAt ?? calibration.recorded_at);
  const confirmed = calibration.confirmed === true;
  if (!attachmentId || !uploadMessageId || !sha256 || !recordedAt || !confirmed || knownDistanceMeters <= 0) return null;
  return {
    attachmentId, uploadMessageId,
    fileName: text(record.fileName ?? record.file_name).slice(0, 180) || "Venue plan",
    mimeType: text(record.mimeType ?? record.mime_type).slice(0, 120),
    sha256,
    ...(typeof record.imageAspectRatio === "number" ? { imageAspectRatio: bounded(record.imageAspectRatio, 0.05, 20, 960 / 620) } : {}),
    previewUrl: text(record.previewUrl ?? record.preview_url).slice(0, 4000),
    calibration: {
      startX: bounded(calibration.startX ?? calibration.start_x, 0, 100, 10),
      startY: bounded(calibration.startY ?? calibration.start_y, 0, 100, 10),
      endX: bounded(calibration.endX ?? calibration.end_x, 0, 100, 30),
      endY: bounded(calibration.endY ?? calibration.end_y, 0, 100, 10),
      knownDistanceMeters, recordedAt, confirmed,
    },
    planningThresholdMeters: bounded(record.planningThresholdMeters ?? record.planning_threshold_meters, 0.2, 10, 1.2),
    roomDimensionsMeters: room && roomWidth > 0 && roomLength > 0
      ? { width: roomWidth, length: roomLength, recordedAt: text(room.recordedAt) || recordedAt }
      : null,
    venueConfirmedAt: text(record.venueConfirmedAt ?? record.venue_confirmed_at) || null,
    retentionLabel: "account_file_until_deleted",
  };
}

export function weddingSeatingVenuePlanLedgerValue(plan: WeddingSeatingVenuePlan | null | undefined): Omit<WeddingSeatingVenuePlan, "previewUrl"> | null {
  if (!plan) return null;
  const { previewUrl: _ephemeralSignedPreview, ...ledgerValue } = plan;
  return ledgerValue;
}

export function validWeddingSeatingVenuePlan(plan: WeddingSeatingVenuePlan | null | undefined): boolean {
  if (!plan?.attachmentId || !plan.uploadMessageId || !/^[a-f0-9]{64}$/i.test(plan.sha256)) return false;
  const calibration = plan.calibration;
  if (!calibration) return false;
  const lineLength = Math.hypot(calibration.endX - calibration.startX, calibration.endY - calibration.startY);
  return [calibration.startX, calibration.startY, calibration.endX, calibration.endY].every((value) => finite(value) && value >= 0 && value <= 100)
    && calibration.confirmed === true
    && finite(calibration.knownDistanceMeters)
    && calibration.knownDistanceMeters >= 0.1
    && calibration.knownDistanceMeters <= 500
    && lineLength >= 1
    && finite(plan.planningThresholdMeters)
    && plan.planningThresholdMeters >= 0.2
    && plan.planningThresholdMeters <= 10;
}

export function weddingSeatingMetersForPlanDistance(
  plan: WeddingSeatingVenuePlan,
  percentDistance: number,
): number | null {
  if (!validWeddingSeatingVenuePlan(plan) || !finite(percentDistance) || percentDistance < 0) return null;
  const lineLength = Math.hypot(
    plan.calibration.endX - plan.calibration.startX,
    plan.calibration.endY - plan.calibration.startY,
  );
  return lineLength > 0 ? percentDistance * plan.calibration.knownDistanceMeters / lineLength : null;
}

export function buildWeddingSeatingCalibratedPlanningChecks(input: {
  plan?: WeddingSeatingVenuePlan | null;
  tables?: readonly WeddingSeatingTableLayout[] | null;
}): WeddingSeatingPlanningCheck[] {
  const plan = input.plan;
  if (!plan || !validWeddingSeatingVenuePlan(plan)) return [];
  const tables = input.tables ?? [];
  const checks: WeddingSeatingPlanningCheck[] = [];
  for (let firstIndex = 0; firstIndex < tables.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < tables.length; secondIndex += 1) {
      const first = tables[firstIndex]!;
      const second = tables[secondIndex]!;
      const percentDistance = Math.hypot(first.x - second.x, first.y - second.y);
      const measured = plan.imageAspectRatio ? Math.hypot((first.x - second.x) * 9.6, (first.y - second.y) * 6.2) / seatingPixelsPerMeter(null, plan) : weddingSeatingMetersForPlanDistance(plan, percentDistance);
      if (measured === null || measured > plan.planningThresholdMeters * 2.5) continue;
      const measuredMeters = Math.round(measured * 100) / 100;
      const confirmed = Boolean(plan.venueConfirmedAt);
      const below = measuredMeters < plan.planningThresholdMeters;
      checks.push({
        id: [first.tableId, second.tableId].sort().join(":"),
        firstTableId: first.tableId,
        secondTableId: second.tableId,
        measuredMeters,
        thresholdMeters: plan.planningThresholdMeters,
        status: confirmed ? "venue_confirmed" : below ? "below_couple_threshold" : "meets_couple_threshold",
        label: `${first.label} to ${second.label}: about ${measuredMeters.toFixed(2)} m centre-to-centre on the calibrated image. ${confirmed ? "Venue measurement recorded; recheck after layout changes." : below ? `Below your ${plan.planningThresholdMeters.toFixed(1)} m planning threshold.` : `Meets your ${plan.planningThresholdMeters.toFixed(1)} m planning threshold on this image.`}`,
      });
    }
  }
  return checks.sort((left, right) => left.measuredMeters - right.measuredMeters || left.id.localeCompare(right.id));
}

export function weddingSeatingPlanningDisclaimer(plan?: WeddingSeatingVenuePlan | null): string {
  if (!plan) return "Upload and calibrate a venue plan before using measured planning checks.";
  return "Measurements are estimates from the two points and distance you entered. They do not prove fire, accessibility, aisle, capacity, venue or legal compliance. Confirm the final layout and every required clearance with the venue and relevant professionals.";
}
