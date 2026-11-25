import assert from "node:assert/strict";
import test from "node:test";
import type { WeddingVendor } from "../src/lib/api.ts";
import {
  adminWeddingVendorCategories,
  adminWeddingVendorClaimLabel,
  filterAdminWeddingVendors,
  paginateAdminWeddingVendors,
} from "../src/lib/adminWeddingVendorDirectoryState.ts";

const vendor = (name: string, category: string, claimStatus = "unclaimed"): WeddingVendor => ({
  vendorId: name.toLowerCase().replace(/\W+/g, "-"), vendorSlug: name.toLowerCase().replace(/\W+/g, "-"),
  vendorName: name, category, serviceArea: "Sydney NSW", address: null, websiteUrl: null,
  contactPhone: null, contactEmail: null, sourceUrl: null, sourceLabel: null, sourceCheckedAt: null,
  status: "active", claimStatus, linkedAgentId: null, notes: null, evidence: {}, caveatLabels: [],
  createdAt: "", updatedAt: "", photos: [], rooms: [], userContact: null, attributes: {},
});

const vendors = [
  vendor("Harbour House", "Venue", "verified"),
  vendor("Willow & Stone", "Florist"),
  vendor("Silver Lining Celebrations", "Celebrant", "claimed"),
];

test("admin vendor search tolerates common spelling mistakes and ranks the name", () => {
  assert.deepEqual(filterAdminWeddingVendors(vendors, "harbor hous", "").map((item) => item.vendorName), ["Harbour House"]);
  assert.deepEqual(filterAdminWeddingVendors(vendors, "selver lining", "").map((item) => item.vendorName), ["Silver Lining Celebrations"]);
});

test("admin vendor filters categories without losing the complete unsearched list", () => {
  assert.deepEqual(adminWeddingVendorCategories(vendors), ["Celebrant", "Florist", "Venue"]);
  assert.deepEqual(filterAdminWeddingVendors(vendors, "", "Florist").map((item) => item.vendorName), ["Willow & Stone"]);
  assert.equal(filterAdminWeddingVendors(vendors, "", "").length, 3);
});

test("admin vendor claim labels distinguish verified, pending and unclaimed listings", () => {
  assert.equal(adminWeddingVendorClaimLabel("verified"), "Claimed and verified");
  assert.equal(adminWeddingVendorClaimLabel("claimed"), "Claimed — verification pending");
  assert.equal(adminWeddingVendorClaimLabel("unclaimed"), "Unclaimed listing");
});

test("admin vendor pages are bounded to 10, 20 or 50 and clamp after filtering", () => {
  const many = Array.from({ length: 26 }, (_, index) => vendor(`Venue ${String(index + 1).padStart(2, "0")}`, "Venue"));
  const first = paginateAdminWeddingVendors(many, 1, 10);
  assert.equal(first.items.length, 10);
  assert.equal(first.firstItem, 1);
  assert.equal(first.lastItem, 10);
  assert.equal(first.hasPrevious, false);
  assert.equal(first.hasNext, true);

  const last = paginateAdminWeddingVendors(many, 99, 20);
  assert.equal(last.page, 2);
  assert.equal(last.items.length, 6);
  assert.equal(last.firstItem, 21);
  assert.equal(last.lastItem, 26);
  assert.equal(last.hasNext, false);

  const empty = paginateAdminWeddingVendors([], 3, 999);
  assert.equal(empty.pageSize, 10);
  assert.equal(empty.firstItem, 0);
  assert.equal(empty.lastItem, 0);
});
