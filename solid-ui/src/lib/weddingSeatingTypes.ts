import type { WeddingSemanticUiKind, WeddingSemanticUiObject } from "@/lib/weddingSemanticUiState";
export type WeddingSeatingOptimizationNeed =
  | "wheelchair"
  | "mobility"
  | "hearing"
  | "vision"
  | "sensory";

export type WeddingSeatingPersonNode = {
  id: string;
  label: string;
  rsvpStatus?: "Attending" | "Maybe" | "Pending" | "Not attending";
  mealPreference?: string | null;
  householdId?: string | null;
  familyId?: string | null;
  relationshipLabel?: string | null;
  relationshipStrength?: number | null;
  ageBand?: "adult" | "child" | "teen" | "infant" | "unknown" | null;
  languages?: readonly string[] | null;
  accessibilityNeeds?: readonly WeddingSeatingOptimizationNeed[] | null;
  dietaryRequirements?: readonly string[] | null;
  childGuardianIds?: readonly string[] | null;
  weddingPartyRole?: string | null;
  socialGroups?: readonly string[] | null;
  conflictPersonIds?: readonly string[] | null;
  preferTogetherWithIds?: readonly string[] | null;
  requiredTogetherWithIds?: readonly string[] | null;
  preferAwayFromIds?: readonly string[] | null;
  requiredTableFeatures?: readonly ("accessible_route" | "near_exit" | "away_from_speakers")[] | null;
  preferredTableFeatures?: readonly ("accessible_route" | "near_exit" | "away_from_speakers")[] | null;
  preferences?: readonly string[] | null;
  historyLabels?: readonly string[] | null;
};

export type WeddingSeatingTableNode = {
  id: string;
  label: string;
  capacity: number;
  accessible?: boolean | null;
  distanceToExitMeters?: number | null;
  distanceToSpeakerMeters?: number | null;
  tags?: readonly string[] | null;
};

export type WeddingSeatingTableLayout = {
  tableId: string;
  label: string;
  shape: "round" | "square" | "rectangle" | "head" | "sweetheart" | "oval" | "ceremony_row";
  capacity: number;
  x: number;
  y: number;
  rotation: number;
  widthMeters?: number;
  depthMeters?: number;
  layoutLocked?: boolean;
};

export type WeddingSeatingFloorFeature = {
  iconId?: (typeof import("./weddingSeatingDecorCatalog").seatingDecorCatalog)[number]["id"];
  id: string;
  label: string;
  kind: "venue_room" | "dance_floor" | "dj_booth" | "band_stage" | "bar" | "buffet" | "cake_table" | "gift_table" | "photo_booth" | "lounge" | "entrance" | "custom";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  widthMeters?: number;
  depthMeters?: number;
  layoutLocked?: boolean;
};

export type WeddingSeatingVenuePlan = {
  attachmentId: string;
  uploadMessageId: string;
  fileName: string;
  mimeType: string;
  sha256: string;
  previewUrl: string;
  imageAspectRatio?: number;
  calibration: {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    knownDistanceMeters: number;
    recordedAt: string;
    confirmed: boolean;
  };
  planningThresholdMeters: number;
  roomDimensionsMeters?: {
    width: number;
    length: number;
    recordedAt: string;
  } | null;
  venueConfirmedAt?: string | null;
  retentionLabel: "account_file_until_deleted";
};

/** The couple's editable event/place choice. This is separate from a private
 * uploaded floor plan, so a useful run-sheet location can be saved without
 * uploading a drawing. */
export type WeddingSeatingVenueContext = {
  eventName: string;
  locationName: string;
  venueName: string | null;
  vendorId: string | null;
  roomName: string | null;
  arrangementName: string | null;
  arrangementCapacity: number | null;
  roomDimensionsMeters: { width: number; length: number } | null;
};

export type WeddingSeatingOptimizationHardViolation = {
  type: "table_capacity" | "conflict_same_table" | "accessibility_table_required" | "child_without_guardian" | "manual_placement_unavailable" | "required_table_feature" | "required_together_separate";
  personId?: string | null;
  tableId?: string | null;
  relatedPersonId?: string | null;
  label: string;
};

export type WeddingSeatingOptimizationSoftSignal = {
  personId: string;
  tableId: string;
  scoreDelta: number;
  reasonLabel: string;
};

export type WeddingSeatingOptimizationAssignment = {
  personId: string;
  personLabel: string;
  tableId: string;
  tableLabel: string;
  seatId?: string | null;
  placementIntent?: "manual" | "accepted_suggestion" | "imported" | null;
  preservePlacement?: boolean;
  score: number;
  reasonLabels: string[];
};

export type WeddingSeatingOptimizationResult = {
  assignments: WeddingSeatingOptimizationAssignment[];
  tableLayout?: WeddingSeatingTableLayout[];
  floorFeatures?: WeddingSeatingFloorFeature[];
  venuePlan?: WeddingSeatingVenuePlan | null;
  venueContext?: WeddingSeatingVenueContext | null;
  totalScore: number;
  hardViolations: WeddingSeatingOptimizationHardViolation[];
  softSignals: WeddingSeatingOptimizationSoftSignal[];
  explanationLabels: string[];
  proactiveIssueLabels: string[];
  applyLabel: string;
  alternativeLabel: string;
  savedAt?: string | null;
  fingerprint?: string | null;
  semanticKind?: WeddingSemanticUiKind | null;
  semanticTags?: string[];
  semanticObject?: WeddingSemanticUiObject | null;
};

