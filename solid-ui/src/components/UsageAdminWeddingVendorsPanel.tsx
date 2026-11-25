// @locs-version: 2.0
import { For, Show, createEffect, createMemo, createResource, createSignal } from "solid-js";
import {
  apiFetch,
  createAdminWeddingVendor,
  deleteAdminWeddingVendor,
  fetchAdminWeddingVendors,
  updateAdminWeddingVendor,
  type WeddingVendor,
} from "@/lib/api";
import {
  adminWeddingVendorCategories,
  adminWeddingVendorClaimLabel,
  filterAdminWeddingVendors,
  paginateAdminWeddingVendors,
  ADMIN_WEDDING_VENDOR_PAGE_SIZES,
  type AdminWeddingVendorPageSize,
} from "@/lib/adminWeddingVendorDirectoryState";
import {
  adminWeddingVendorDraftFromVendor,
  buildAdminWeddingVendorPayload,
  emptyAdminWeddingVendorDraft,
  type AdminWeddingVendorDraft,
} from "@/lib/adminWeddingVendorFormState";
import UsageAdminWeddingVendorAttributesEditor from "@/components/UsageAdminWeddingVendorAttributesEditor";
import UsageAdminWeddingVendorEnrichmentPanel from "@/components/UsageAdminWeddingVendorEnrichmentPanel";
import UsageAdminWeddingVendorRoomsEditor from "@/components/UsageAdminWeddingVendorRoomsEditor";
import {
  buildWeddingVendorAttributeWrites,
  weddingVendorAttributeCoverage,
  weddingVendorAttributeRows,
  type WeddingVendorAttributeCatalogEntry,
  type WeddingVendorAttributeEdit,
} from "@/lib/weddingVendorAttributeCatalogState";
import type { WeddingVendorAttributeEvidence } from "@/lib/weddingVendorRankingState";
import { WeddingConfirmDialog } from "@/components/WeddingConfirmDialog";
import VendorPublicationReviewPanel from "@/components/VendorPublicationReviewPanel";

export default function UsageAdminWeddingVendorsPanel() {
  const [query, setQuery] = createSignal("");
  const [category, setCategory] = createSignal("");
  const [page, setPage] = createSignal(1);
  const [pageSize, setPageSize] = createSignal<AdminWeddingVendorPageSize>(10);
  const [draft, setDraft] = createSignal<AdminWeddingVendorDraft>(emptyAdminWeddingVendorDraft());
  const [busy, setBusy] = createSignal(false);
  const [notice, setNotice] = createSignal<string | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [validationErrors, setValidationErrors] = createSignal<string[]>([]);
  const [pendingDelete, setPendingDelete] = createSignal<WeddingVendor | null>(null);
  const [attributeCatalog, setAttributeCatalog] = createSignal<WeddingVendorAttributeCatalogEntry[]>([]);
  const [attributeBaseline, setAttributeBaseline] = createSignal<Record<string, WeddingVendorAttributeEvidence>>({});
  const [attributeEdits, setAttributeEdits] = createSignal<Record<string, WeddingVendorAttributeEdit | undefined>>({});
  const [calendarBusyVendorId, setCalendarBusyVendorId] = createSignal<string | null>(null);
  const [calendarLinks, setCalendarLinks] = createSignal<Record<string, { managementUrl: string; expiresAt: string }>>({});
  const attributeRows = createMemo(() =>
    weddingVendorAttributeRows({ catalog: attributeCatalog(), attributes: attributeBaseline(), category: draft().category }),
  );
  const [vendors, { refetch }] = createResource(async () =>
    fetchAdminWeddingVendors({ limit: 500 }).then((response) => {
      setAttributeCatalog(response.attributeCatalog ?? []);
      return response.vendors;
    }),
  );
  const categories = createMemo(() => adminWeddingVendorCategories(vendors() ?? []));
  const visibleVendors = createMemo(() => filterAdminWeddingVendors(vendors() ?? [], query(), category()));
  const vendorPage = createMemo(() => paginateAdminWeddingVendors(visibleVendors(), page(), pageSize()));
  const editedVendor = createMemo(() => vendors()?.find((vendor) => vendor.vendorId === draft().vendorId) ?? null);
  const attributeCoverage = createMemo(() => weddingVendorAttributeCoverage({
    catalog: attributeCatalog(),
    vendors: vendors() ?? [],
  }));

  createEffect(() => {
    query();
    category();
    pageSize();
    setPage(1);
  });

  function selectVendorForEdit(vendor: WeddingVendor | null) {
    setValidationErrors([]);
    setDraft(vendor ? adminWeddingVendorDraftFromVendor(vendor) : emptyAdminWeddingVendorDraft());
    setAttributeBaseline(vendor?.attributes ?? {});
    setAttributeEdits({});
  }

  function updateDraft<K extends keyof AdminWeddingVendorDraft>(key: K, value: AdminWeddingVendorDraft[K]) {
    setValidationErrors([]);
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function saveVendor(event: Event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setValidationErrors([]);
    try {
      const current = draft();
      const { payload, errors } = buildAdminWeddingVendorPayload(current);
      const { writes, errors: attributeErrors } = buildWeddingVendorAttributeWrites({ rows: attributeRows(), edits: attributeEdits() });
      if (!payload || attributeErrors.length > 0) {
        setValidationErrors([...errors, ...attributeErrors]);
        return;
      }
      const body = writes.length > 0 ? { ...payload, attributes: writes } : payload;
      const response = current.vendorId
        ? await updateAdminWeddingVendor(current.vendorId, body)
        : await createAdminWeddingVendor(body);
      setNotice(current.vendorId ? "Vendor updated." : "Vendor created.");
      const refreshed = await refetch();
      selectVendorForEdit(refreshed?.find((vendor) => vendor.vendorId === response.vendor?.vendorId) ?? response.vendor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vendor save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function removeVendor(vendor: WeddingVendor) {
    setBusy(true);
    setError(null);
    setNotice(null);
    setValidationErrors([]);
    try {
      await deleteAdminWeddingVendor(vendor.vendorId);
      if (draft().vendorId === vendor.vendorId) selectVendorForEdit(null);
      setNotice("Vendor deleted.");
      setPendingDelete(null);
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vendor delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function generateCalendarLink(vendor: WeddingVendor) {
    if (calendarBusyVendorId()) return;
    setCalendarBusyVendorId(vendor.vendorId);
    setError(null);
    setNotice(null);
    try {
      const response = await apiFetch<{
        created: { vendor_id: string; management_url: string; expires_at: string }[];
        skipped: { reason?: string }[];
      }>("/admin/wedding/celebrant-management/links/batch", {
        method: "POST",
        bodyJson: { vendor_ids: [vendor.vendorId], expires_in_days: 14, preserve_existing: true },
      });
      const created = response.created[0];
      if (!created) throw new Error(response.skipped[0]?.reason || "The private calendar link could not be generated.");
      setCalendarLinks((current) => ({
        ...current,
        [vendor.vendorId]: { managementUrl: created.management_url, expiresAt: created.expires_at },
      }));
      setNotice(`Private availability calendar link created for ${vendor.vendorName}. Copy it below before leaving this page.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The private calendar link could not be generated.");
    } finally {
      setCalendarBusyVendorId(null);
    }
  }

  return (
    <section class="mt-4 min-w-0 rounded-2xl border border-rose-200/70 bg-white/80 p-3 sm:p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div class="min-w-0">
          <p class="font-mono text-[10px] uppercase tracking-[0.2em] text-rose-800">Wedding vendors</p>
          <h4 class="mt-1 break-words text-base font-semibold text-slate-950">Editable vendor database</h4>
          <p class="mt-1 max-w-3xl break-words text-sm leading-6 text-slate-700">
            Admin-managed vendors are available to the wedding planner and master agent. Outreach updates are stored per user so follow-ups can be timed without changing global vendor facts.
          </p>
        </div>
        <form class="min-w-0 lg:w-[26rem]" onSubmit={(event) => event.preventDefault()}>
          <input
            class="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            value={query()}
            placeholder="Search vendors — spelling mistakes are okay"
            aria-label="Search all wedding vendors"
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
        </form>
      </div>

      <div class="mt-3 flex gap-2 overflow-x-auto pb-2" aria-label="Vendor categories">
        <For each={["", ...categories()]}>{(value) => (
          <button
            type="button"
            aria-pressed={category() === value}
            class={`min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold ${category() === value ? "border-rose-700 bg-rose-700 text-white" : "border-slate-200 bg-white text-slate-700"}`}
            onClick={() => setCategory(value)}
          >
            {value || "All vendors"}
          </button>
        )}</For>
      </div>

      <Show when={notice()}>
        {(message) => <p class="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message()}</p>}
      </Show>
      <Show when={error()}>
        {(message) => <p class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">{message()}</p>}
      </Show>

      <VendorPublicationReviewPanel />

      <div class="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
        <div class="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
          <Show when={!vendors.loading} fallback={<p class="p-3 text-sm text-slate-600">Loading vendors...</p>}>
            <Show when={!vendors.error} fallback={<p class="p-3 text-sm text-red-800">Could not load vendors.</p>}>
              <div class="border-b border-slate-200 bg-slate-100/80 px-3 py-2 text-xs font-semibold text-slate-600" role="status">
                Showing {vendorPage().firstItem}–{vendorPage().lastItem} of {vendorPage().totalItems} matching vendors · Page {vendorPage().page} of {vendorPage().totalPages}
              </div>
              <For each={vendorPage().items} fallback={<p class="p-3 text-sm text-slate-600">No vendors match this search and category.</p>}>
                {(vendor) => (
                  <article class="border-b border-slate-200 bg-white p-3 last:border-b-0">
                    <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div class="min-w-0">
                        <p class="break-words text-sm font-semibold text-slate-950">{vendor.vendorName}</p>
                        <p class="mt-1 break-words text-xs text-slate-600">{vendor.category} · {vendor.serviceArea}</p>
                        <Show when={vendor.address}>
                          {(address) => <p class="mt-1 break-words text-xs text-slate-500">{address()}</p>}
                        </Show>
                        <p class="mt-1 break-words text-xs text-slate-500">
                          {vendor.contactEmail || vendor.contactPhone || "No contact details mounted"}
                        </p>
                        <p class={`mt-2 inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${vendor.claimStatus === "verified" ? "bg-emerald-100 text-emerald-900" : vendor.claimStatus === "disputed" ? "bg-red-100 text-red-900" : "bg-slate-100 text-slate-700"}`}>
                          {adminWeddingVendorClaimLabel(vendor.claimStatus)}
                        </p>
                      </div>
                      <div class="flex shrink-0 flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          disabled={Boolean(calendarBusyVendorId())}
                          onClick={() => void generateCalendarLink(vendor)}
                        >
                          {calendarBusyVendorId() === vendor.vendorId ? "Generating…" : "Generate calendar link"}
                        </button>
                        <button
                          type="button"
                          class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                          onClick={() => selectVendorForEdit(vendor)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          class="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800"
                          disabled={busy()}
                          onClick={() => setPendingDelete(vendor)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <Show when={calendarLinks()[vendor.vendorId]} keyed>
                      {(link) => (
                        <div class="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                          <p class="break-all text-xs text-emerald-950">{link.managementUrl}</p>
                          <div class="mt-2 flex flex-wrap items-center gap-2">
                            <button type="button" class="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900" onClick={() => void navigator.clipboard.writeText(link.managementUrl)}>Copy private link</button>
                            <span class="text-[11px] text-emerald-900">Expires {new Date(link.expiresAt).toLocaleString("en-AU")}</span>
                          </div>
                        </div>
                      )}
                    </Show>
                    <Show when={vendor.photos.length > 0}>
                      <div class="mt-3 grid gap-2 sm:grid-cols-3">
                        <For each={vendor.photos.slice(0, 3)}>
                          {(photo) => (
                            <img
                              class="h-20 w-full rounded-lg border border-slate-200 object-cover"
                              src={photo.photoUrl}
                              alt={photo.altText ?? vendor.vendorName}
                              loading="lazy"
                            />
                          )}
                        </For>
                      </div>
                    </Show>
                  </article>
                )}
              </For>
              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-100/80 p-3">
                <label class="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  Vendors per page
                  <select
                    class="min-h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900"
                    value={pageSize()}
                    onChange={(event) => setPageSize(Number(event.currentTarget.value) as AdminWeddingVendorPageSize)}
                  >
                    <For each={ADMIN_WEDDING_VENDOR_PAGE_SIZES}>{(size) => <option value={size}>{size}</option>}</For>
                  </select>
                </label>
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-45"
                    disabled={!vendorPage().hasPrevious}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    class="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-45"
                    disabled={!vendorPage().hasNext}
                    onClick={() => setPage((value) => Math.min(vendorPage().totalPages, value + 1))}
                  >
                    Next →
                  </button>
                </div>
              </div>
            </Show>
          </Show>
        </div>

        <form class="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3" onSubmit={(event) => void saveVendor(event)}>
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-semibold text-slate-950">{draft().vendorId ? "Edit vendor" : "Add vendor"}</p>
            <button
              type="button"
              class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              onClick={() => selectVendorForEdit(null)}
            >
              New
            </button>
          </div>

          <Show when={validationErrors().length > 0}>
            <ul class="mt-3 space-y-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2">
              <For each={validationErrors()}>
                {(message) => <li class="text-xs leading-5 text-red-900">{message}</li>}
              </For>
            </ul>
          </Show>

          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Vendor name" required value={draft().vendorName} onInput={(event) => updateDraft("vendorName", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="vendor-slug" value={draft().vendorSlug} onInput={(event) => updateDraft("vendorSlug", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Category" required value={draft().category} onInput={(event) => updateDraft("category", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Service area" required value={draft().serviceArea} onInput={(event) => updateDraft("serviceArea", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2" placeholder="Venue address or service address" value={draft().address} onInput={(event) => updateDraft("address", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Website URL" type="url" value={draft().websiteUrl} onInput={(event) => updateDraft("websiteUrl", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Contact email" type="email" value={draft().contactEmail} onInput={(event) => updateDraft("contactEmail", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Contact phone" type="tel" value={draft().contactPhone} onInput={(event) => updateDraft("contactPhone", event.currentTarget.value)} />
            <select aria-label="Vendor status" class="rounded-lg border border-slate-200 px-3 py-2 text-sm" value={draft().status} onChange={(event) => updateDraft("status", event.currentTarget.value as AdminWeddingVendorDraft["status"])}>
              <option value="active">Active</option>
              <option value="hidden">Hidden</option>
              <option value="archived">Archived</option>
            </select>
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Source URL" type="url" value={draft().sourceUrl} onInput={(event) => updateDraft("sourceUrl", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Source label" value={draft().sourceLabel} onInput={(event) => updateDraft("sourceLabel", event.currentTarget.value)} />
            <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Source checked date YYYY-MM-DD" type="date" value={draft().sourceCheckedAt} onInput={(event) => updateDraft("sourceCheckedAt", event.currentTarget.value)} />
          </div>

          <div class="mt-3 grid gap-2">
            <For each={[1, 2, 3] as const}>
              {(slot) => (
                <div class="grid gap-2 sm:grid-cols-[80px_minmax(0,1fr)_minmax(0,1fr)]">
                  <p class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">Photo {slot}</p>
                  <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Photo URL" type="url" value={draft()[`photo${slot}Url` as keyof AdminWeddingVendorDraft] as string} onInput={(event) => updateDraft(`photo${slot}Url` as keyof AdminWeddingVendorDraft, event.currentTarget.value as never)} />
                  <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Alt text" value={draft()[`photo${slot}Alt` as keyof AdminWeddingVendorDraft] as string} onInput={(event) => updateDraft(`photo${slot}Alt` as keyof AdminWeddingVendorDraft, event.currentTarget.value as never)} />
                  <span aria-hidden="true" />
                  <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Photo source URL" type="url" value={draft()[`photo${slot}SourceUrl` as keyof AdminWeddingVendorDraft] as string} onInput={(event) => updateDraft(`photo${slot}SourceUrl` as keyof AdminWeddingVendorDraft, event.currentTarget.value as never)} />
                  <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Retrieved date" type="date" value={draft()[`photo${slot}RetrievedAt` as keyof AdminWeddingVendorDraft] as string} onInput={(event) => updateDraft(`photo${slot}RetrievedAt` as keyof AdminWeddingVendorDraft, event.currentTarget.value as never)} />
                  <span aria-hidden="true" />
                  <input class="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2" placeholder='Licence metadata JSON, e.g. {"use":"editorial"}' value={draft()[`photo${slot}LicenceMetadata` as keyof AdminWeddingVendorDraft] as string} onInput={(event) => updateDraft(`photo${slot}LicenceMetadata` as keyof AdminWeddingVendorDraft, event.currentTarget.value as never)} />
                </div>
              )}
            </For>
          </div>

          <UsageAdminWeddingVendorAttributesEditor
            groups={attributeRows()}
            edits={attributeEdits()}
            disabled={busy()}
            onEdit={(key, edit) => setAttributeEdits((current) => ({ ...current, [key]: edit }))}
          />

          <Show when={editedVendor()}>
            {(vendor) => (
              <UsageAdminWeddingVendorRoomsEditor
                vendor={vendor()}
                disabled={busy()}
                onVendorChanged={() => void refetch()}
              />
            )}
          </Show>

          <textarea class="mt-3 min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Notes" value={draft().notes} onInput={(event) => updateDraft("notes", event.currentTarget.value)} />
          <textarea class="mt-2 min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Caveat labels, one per line" value={draft().caveatLabels} onInput={(event) => updateDraft("caveatLabels", event.currentTarget.value)} />

          <button
            class="mt-3 w-full rounded-xl border border-rose-300 bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
            type="submit"
            disabled={busy()}
          >
            {busy() ? "Saving..." : "Save vendor"}
          </button>
        </form>
      </div>
      <details class="mt-4 rounded-xl border border-slate-200 bg-white p-3">
        <summary class="cursor-pointer text-sm font-semibold text-slate-950">Active vendor attribute coverage</summary>
        <div class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <For each={attributeCoverage()}>
            {(row) => (
              <div class="rounded-lg border border-slate-100 bg-slate-50 p-2">
                <div class="flex items-center justify-between gap-2"><span class="text-xs font-semibold text-slate-900">{row.label}</span><span class="text-xs font-bold text-rose-800">{row.percentage}%</span></div>
                <p class="mt-1 text-[11px] text-slate-600">{row.covered} of {row.total} · {Object.entries(row.authorities).map(([authority, count]) => `${authority.replace(/_/g, " ")} ${count}`).join(", ") || "no sourced values"}</p>
              </div>
            )}
          </For>
        </div>
      </details>
      <UsageAdminWeddingVendorEnrichmentPanel
        vendors={vendors() ?? []}
        disabled={busy()}
        onApplied={() => void refetch()}
      />
      <WeddingConfirmDialog
        open={Boolean(pendingDelete())}
        title={`Delete ${pendingDelete()?.vendorName ?? "this vendor"}?`}
        detail="This removes the vendor for every wedding user. Existing private user messages and audit records are not silently rewritten."
        confirmLabel="Delete vendor"
        destructive
        busy={busy()}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => { const vendor = pendingDelete(); if (vendor) void removeVendor(vendor); }}
      />
    </section>
  );
}
