import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import type { WeddingSeatingPersonNode } from "@/lib/weddingSeatingOptimizationState";

export function WeddingSeatingGuestTray(props: {
  people: readonly WeddingSeatingPersonNode[];
  unassigned: readonly WeddingSeatingPersonNode[];
  selectedPersonIds: readonly string[];
  fullscreen: boolean;
  onSelect: (ids: string[]) => void;
  onHouseholdDrag: (event: DragEvent, ids: string[]) => void;
  onNotice: (message: string) => void;
  guestButton: (person: WeddingSeatingPersonNode) => JSX.Element;
}) {
  const [expanded, setExpanded] = createSignal(false);
  const [guestSearch, setGuestSearch] = createSignal("");
  const [rsvpFilter, setRsvpFilter] = createSignal("all");
  const [showSeatedGuests, setShowSeatedGuests] = createSignal(false);
  const [guestGroupFilter, setGuestGroupFilter] = createSignal<string>("all");
  const householdGroups = createMemo(() => {
    const groups = new Map<string, WeddingSeatingPersonNode[]>();
    for (const person of props.people) {
      const householdId = person.householdId?.trim();
      if (!householdId) continue;
      groups.set(householdId, [...(groups.get(householdId) ?? []), person]);
    }
    return Array.from(groups.values()).filter((members) => members.length > 1);
  });
  const socialGroups = createMemo(() => {
    const groups = new Map<string, WeddingSeatingPersonNode[]>();
    for (const person of props.people) for (const group of person.socialGroups ?? []) {
      const clean = group.trim();
      if (clean) groups.set(clean, [...(groups.get(clean) ?? []), person]);
    }
    return Array.from(groups.entries()).filter(([, members]) => members.length > 1).slice(0, 12);
  });

  const visibleUnassigned = createMemo(() => {
    const query = guestSearch().trim().toLowerCase();
    const group = guestGroupFilter();
    return (showSeatedGuests() ? props.people : props.unassigned).filter((person) => {
      const searchable = [person.label, person.relationshipLabel, person.weddingPartyRole, ...(person.socialGroups ?? [])]
        .filter(Boolean).join(" ").toLowerCase();
      return (rsvpFilter() === "all" || (person.rsvpStatus ?? "Pending") === rsvpFilter()) && (!query || searchable.includes(query)) && (group === "all" || (person.socialGroups ?? []).includes(group));
    });
  });
  return <><button type="button" class="mb-2 min-h-11 rounded-lg border bg-white px-3 text-xs font-semibold lg:hidden" onClick={() => setExpanded(true)}>Expand guest tray</button><aside aria-label="Seating guests" class={`${expanded() ? "fixed inset-x-2 bottom-2 z-[6500] max-h-[70dvh] bg-white shadow-2xl" : props.fullscreen ? "max-h-[calc(100dvh-18rem)]" : "max-h-[34rem]"} overflow-auto rounded-xl border border-wedding-border bg-wedding-page p-3`}>
        <Show when={expanded()}><button type="button" class="mb-2 min-h-11 w-full rounded border bg-white px-3 text-xs font-semibold" onClick={() => setExpanded(false)}>Close guest tray</button></Show>
        <div class="flex items-center justify-between gap-2">
          <div><p class="text-xs font-semibold">To seat</p><p class="mt-1 text-[11px] text-wedding-ink/70">Drop on a table for any free chair, or directly on a chair.</p></div>
          <span class="text-[11px] text-wedding-ink/70">{props.selectedPersonIds.length} selected</span>
        </div>
        <div class="mt-2 grid gap-2">
          <label class="block text-xs">RSVP status<select aria-label="Filter guests by RSVP" class="min-h-11 w-full rounded border bg-white" value={rsvpFilter()} onChange={(event) => setRsvpFilter(event.currentTarget.value)}><option value="all">All RSVP statuses</option><For each={["Attending", "Maybe", "Pending", "Not attending"]}>{(status) => <option>{status}</option>}</For></select></label>
          <label class="flex min-h-11 items-center gap-2 text-xs"><input type="checkbox" checked={showSeatedGuests()} onChange={(event) => setShowSeatedGuests(event.currentTarget.checked)} />Include seated guests</label>
          <input type="search" value={guestSearch()} onInput={(event) => setGuestSearch(event.currentTarget.value)} placeholder="Find a guest, role or group" aria-label="Find an unseated guest" class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-sm" />
          <Show when={socialGroups().length > 0}><select aria-label="Filter unseated guests by group" value={guestGroupFilter()} onChange={(event) => setGuestGroupFilter(event.currentTarget.value)} class="min-h-10 rounded-lg border border-wedding-border bg-white px-3 text-xs font-semibold"><option value="all">All saved groups</option><For each={socialGroups()}>{([label, members]) => <option value={label}>{label} ({members.length})</option>}</For></select></Show>
        </div>
        <div class="mt-2 grid gap-2"><For each={visibleUnassigned()}>{(person) => props.guestButton(person)}</For></div>
        <Show when={props.unassigned.length > 0 && visibleUnassigned().length === 0}><p class="mt-2 text-xs text-wedding-ink/65">No unseated guests match this filter.</p></Show>
        <Show when={props.unassigned.length === 0}><p class="mt-2 text-xs text-wedding-ink/65">Every guest is assigned. Drag a seated name to move them.</p></Show>
        <Show when={householdGroups().length > 0}>
          <div class="mt-3 border-t border-wedding-border pt-3">
            <p class="text-[11px] font-semibold text-wedding-ink/75">Select an explicitly saved household</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <For each={householdGroups()}>
                {(members) => (
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => props.onHouseholdDrag(event, members.map((person) => person.id))}
                    aria-pressed={members.every((person) => props.selectedPersonIds.includes(person.id))}
                    class={`min-h-10 rounded-lg border-2 px-3 text-left text-xs font-semibold ${members.every((person) => props.selectedPersonIds.includes(person.id)) ? "border-wedding-primary bg-wedding-primary text-white" : "border-wedding-border bg-white"}`}
                    onClick={() => {
                      props.onSelect(members.map((person) => person.id));
                      props.onNotice(`${members.length} members of ${members[0]!.label}'s saved household selected. Choose a table to preview its available chairs.`);
                    }}
                  >
                    {members[0]!.label}'s household ({members.length})
                  </button>
                )}
              </For>
            </div>
          </div>
        </Show>
      </aside></>;
}
