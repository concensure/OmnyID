import type { WeddingSeatingPersonNode } from "./weddingSeatingOptimizationState";

export const SEATING_RSVP_COLORS = {
  Attending: "#166534", Maybe: "#854d0e", Pending: "#1e40af", "Not attending": "#475569",
};
const PAIR_COLORS = ["#991b1b", "#be123c", "#b91c1c", "#9f1239", "#7f1d1d", "#c2410c"];
export function seatingKeepApartPairs(people: readonly WeddingSeatingPersonNode[]) {
  const ids = new Set(people.map((person) => person.id));
  const pairs = new Map<string, { ids: string[]; label: string; color: string }>();
  for (const person of people) for (const other of person.conflictPersonIds ?? []) {
    if (!ids.has(other) || other === person.id) continue;
    const pair = [person.id, other].sort();
    pairs.set(JSON.stringify(pair), { ids: pair, label: "", color: "" });
  }
  return [...pairs.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, pair], index) => ({
    ...pair, label: `Keep apart ${index + 1}`, color: PAIR_COLORS[index % PAIR_COLORS.length]!,
  }));
}
export function seatingGuestAppearance(person: WeddingSeatingPersonNode, people: readonly WeddingSeatingPersonNode[]) {
  const pairs = seatingKeepApartPairs(people).filter((pair) => pair.ids.includes(person.id));
  return { status: person.rsvpStatus ?? "Pending", pairs,
    color: pairs[0]?.color ?? SEATING_RSVP_COLORS[person.rsvpStatus ?? "Pending"],
    label: [person.rsvpStatus ?? "Pending", ...pairs.map((pair) => pair.label)].join(" · "),
  };
}
