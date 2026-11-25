import { render } from "solid-js/web";
import "../../src/index.css";
import UsageAdminWeddingVendorsPanel from "../../src/components/UsageAdminWeddingVendorsPanel";

const row = (index: number, category: string) => ({
  vendor_id: `${category.toLowerCase()}-${index}`,
  vendor_slug: `${category.toLowerCase()}-${index}`,
  vendor_name: `${category} ${String(index).padStart(2, "0")}`,
  category,
  service_area: "Sydney NSW",
  status: "active",
  claim_status: index % 2 === 0 ? "verified" : "unclaimed",
  evidence: {},
  caveat_labels: [],
  photos: [],
  rooms: [],
  created_at: "2026-11-25T00:00:00Z",
  updated_at: "2026-11-25T00:00:00Z",
});
const vendors = [
  ...Array.from({ length: 25 }, (_, index) => row(index + 1, "Venue")),
  ...Array.from({ length: 4 }, (_, index) => row(index + 1, "Celebrant")),
];

const originalFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
  if (url.includes("/admin/wedding/vendors")) {
    return new Response(JSON.stringify({ vendors, attribute_catalog: [] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.includes("/admin/")) {
    return new Response(JSON.stringify({ items: [], vendors: [] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.startsWith("http")) return originalFetch(input, init);
  return new Response(JSON.stringify({ items: [], vendors: [] }), { status: 200, headers: { "content-type": "application/json" } });
};

render(() => <UsageAdminWeddingVendorsPanel />, document.getElementById("root")!);
