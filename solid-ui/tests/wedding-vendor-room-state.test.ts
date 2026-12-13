import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeWeddingVendorRooms,
  selectWeddingVendorRoomForGuestCount,
  weddingVendorRoomCardRows,
  weddingVendorRoomCardRowsFromRecord,
  weddingVendorRoomCardRowsToRecords,
  weddingVendorRoomPhotoSrc,
  weddingVendorRoomsComparisonLabel,
} from "../src/lib/weddingVendorRoomState.ts";
import { normalizeWeddingVendorSourceEvidence, weddingVendorRankingCardFieldsFromRecord } from "../src/lib/weddingVendorRankingState.ts";

const serverRooms = [
  {
    room_id: "room-1",
    name: "Harvest Haven",
    pricing_label: "From $15,500 for ~100 guests",
    price_from_cents: 1_550_000,
    capacity_seated: 100,
    inclusions: ["Tables and chairs", "Cake table", "Bar", "Lighting", "Extra"],
    photo_urls: [
      "/api/public/wedding/vendor/room-photos/room-1/1",
      "javascript:alert(1)",
      "http://localhost/x.jpg",
      "https://cdn.example/barn.jpg",
    ],
  },
  { name: "  " },
  { name: "Lawn", price_from_cents: 500_000, minimum_spend_cents: -5 },
];

const rooms = [{
  room_id: "grand", name: "Grand Ballroom", pricing_label: null, price_from_cents: null,
  minimum_spend_cents: null, minimum_spend_note: null, capacity_seated: 220, capacity_standing: 450,
  inclusions: [], availability_note: null, photo_urls: [], length_m: 18, width_m: 12, area_sqm: 216,
  layouts: [
    { arrangement_name: "Cocktail / standing", capacity: 450, is_standing: true, source_url: null, source_label: null, layout_notes: null, capacity_status: "Figure recorded" },
    { arrangement_name: "Banquet / seated dining", capacity: 90, is_standing: false, source_url: null, source_label: null, layout_notes: null, capacity_status: "Figure recorded" },
    { arrangement_name: "Theatre", capacity: 220, is_standing: false, source_url: null, source_label: null, layout_notes: null, capacity_status: "Figure recorded" },
  ],
}, {
  room_id: "terrace", name: "Terrace", pricing_label: null, price_from_cents: null,
  minimum_spend_cents: null, minimum_spend_note: null, capacity_seated: null, capacity_standing: 120,
  inclusions: [], availability_note: null, photo_urls: [], layouts: [
    { arrangement_name: "Cocktail / standing", capacity: 120, is_standing: true, source_url: null, source_label: null, layout_notes: null, capacity_status: "Figure recorded" },
  ],
}];

test("rooms keep the vendor's own price text and drop unsafe photo urls", () => {
  const normalized = normalizeWeddingVendorRooms(serverRooms);
  assert.equal(normalized?.length, 2);
  assert.deepEqual(normalized?.[0].photo_urls, [
    "/api/public/wedding/vendor/room-photos/room-1/1",
    "https://cdn.example/barn.jpg",
  ]);
  const rows = weddingVendorRoomCardRows(normalized);
  assert.equal(
    rows[0].summary,
    "From $15,500 for ~100 guests · Seats 100 · Includes Tables and chairs, Cake table, Bar, Lighting…",
  );
  assert.equal(rows[0].imageUrl, "/api/public/wedding/vendor/room-photos/room-1/1");
});

test("derived price fills in only when no label exists and negatives are ignored", () => {
  const rows = weddingVendorRoomCardRows(normalizeWeddingVendorRooms(serverRooms));
  assert.equal(rows[1].summary, "From $5,000");
  assert.equal(weddingVendorRoomCardRows(normalizeWeddingVendorRooms([{ name: "Bare" }])).at(0)?.summary, "Pricing not provided");
  assert.equal(normalizeWeddingVendorRooms([]), null);
  assert.equal(normalizeWeddingVendorRooms("nope"), null);
});

test("room rows survive the persisted card round trip", () => {
  const rows = weddingVendorRoomCardRows(normalizeWeddingVendorRooms(serverRooms));
  const restored = weddingVendorRoomCardRowsFromRecord(weddingVendorRoomCardRowsToRecords(rows));
  assert.deepEqual(restored, rows);
  assert.deepEqual(weddingVendorRankingCardFieldsFromRecord({ rooms: weddingVendorRoomCardRowsToRecords(rows) }).rooms, rows);
  assert.deepEqual(weddingVendorRankingCardFieldsFromRecord({}).rooms, []);
});

test("source evidence carries rooms only when present", () => {
  assert.equal(normalizeWeddingVendorSourceEvidence({}).rooms, undefined);
  assert.equal(normalizeWeddingVendorSourceEvidence({ rooms: serverRooms }).rooms?.length, 2);
});

test("stored photo paths resolve against the API origin and comparison text is readable", () => {
  assert.equal(
    weddingVendorRoomPhotoSrc("/api/public/wedding/vendor/room-photos/room-1/1", "https://api.omnyid.com/"),
    "https://api.omnyid.com/api/public/wedding/vendor/room-photos/room-1/1",
  );
  assert.equal(weddingVendorRoomPhotoSrc("https://cdn.example/a.jpg", "https://api.omnyid.com"), "https://cdn.example/a.jpg");
  assert.equal(weddingVendorRoomPhotoSrc(null, "https://api.omnyid.com"), null);
  assert.equal(weddingVendorRoomsComparisonLabel([]), "No room details yet");
  assert.equal(
    weddingVendorRoomsComparisonLabel([{ name: "Lawn", summary: "From $5,000", imageUrl: null }]),
    "Lawn: From $5,000",
  );
});

test("room recommendation selects the tightest non-standing arrangement and retains dimensions", () => {
  const choice = selectWeddingVendorRoomForGuestCount(rooms, 80);
  assert.deepEqual(choice, { roomId: "grand", roomName: "Grand Ballroom", arrangementName: "Banquet / seated dining", capacity: 90, dimensionsLabel: "18 m × 12 m · 216 m²" });
  assert.equal(selectWeddingVendorRoomForGuestCount(rooms, 221), null);
});

test("comparison room rows put the applicable setup first without treating standing-only capacity as seated", () => {
  const rows = weddingVendorRoomCardRows(rooms, 80);
  assert.equal(rows[0]?.name, "Grand Ballroom");
  assert.match(rows[0]?.summary ?? "", /Banquet \/ seated dining · seats 90/);
  assert.match(rows[0]?.summary ?? "", /18 m × 12 m/);
});

test("legacy stated seated capacity remains a fallback when a room has no layout evidence", () => {
  const choice = selectWeddingVendorRoomForGuestCount([{
    ...rooms[0], room_id: "legacy", name: "Legacy Dining Room", capacity_seated: 110, layouts: [],
  }], 100);
  assert.deepEqual(choice && { roomName: choice.roomName, arrangementName: choice.arrangementName, capacity: choice.capacity }, {
    roomName: "Legacy Dining Room", arrangementName: "Seated capacity", capacity: 110,
  });
});
