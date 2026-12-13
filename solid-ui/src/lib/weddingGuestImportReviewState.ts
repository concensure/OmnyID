export const GUEST_IMPORT_FIELDS = ["name", "firstName", "lastName", "household", "rsvp", "meal", "dietary", "accessibility", "plusOne", "age"] as const;
export type GuestImportField = typeof GUEST_IMPORT_FIELDS[number];
export type GuestImportMapping = Record<GuestImportField, number>;
export type GuestImportRow = { ageBand: "adult" | "child_under_12" | "teen" | "infant" | "unknown"; id: number; displayName: string; householdLabel: string; rsvpStatus: string; mealPreference: string; dietaryNote: string; accessibilityNote: string; plusOneName: string; selected: boolean; warning: string };
const normalized = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** RFC-style quoted CSV, TSV and one-name-per-line lists. Never evaluates formulas. */
export function parseGuestImport(text: string): string[][] {
  if (text.length > 2_000_000) throw new Error("Use a guest list smaller than 2 MB.");
  const delimiter = text.split(/\r?\n/, 1)[0]?.includes("\t") ? "\t" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (!quoted && (c === delimiter || c === "\n")) {
      row.push(cell.trim()); cell = "";
      if (c === "\n") { if (row.some(Boolean)) rows.push(row); row = []; }
    } else if (c !== "\r") cell += c;
    if (rows.length > 1000 || cell.length > 10000) throw new Error("Import up to 1,000 guests at a time, with cells under 10,000 characters.");
  }
  if (quoted) throw new Error("A quoted cell is unfinished. Check the last quotation mark.");
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}
export function suggestGuestImportMapping(headers: readonly string[]): GuestImportMapping {
  const aliases: Record<GuestImportField, RegExp> = {
    age: /^(age|age tier|age band)$/,
    name: /^(guest name|full name|name|guest)$/, firstName: /^(first name|given name|first)$/, lastName: /^(last name|surname|family name|last)$/,
    household: /^(household|household name|party|party name|family)$/, rsvp: /^(rsvp|rsvp status|status|attendance|attending)$/,
    meal: /^(meal|meal choice|meal preference|entree|menu choice)$/, dietary: /^(dietary|dietary requirements|dietary notes|allergies)$/,
    accessibility: /^(accessibility|accessibility needs|access needs|accessibility notes)$/, plusOne: /^(plus one|plus one name|partner|partner name)$/,
  };
  return Object.fromEntries(GUEST_IMPORT_FIELDS.map(field => [field, headers.findIndex(h => aliases[field].test(normalized(h)))])) as GuestImportMapping;
}
export function reviewGuestImport(rows: readonly string[][], mapping: GuestImportMapping, existingNames: readonly string[]): GuestImportRow[] {
  const seen = new Set(existingNames.map(normalized));
  const reviewed = rows.map((row, id) => {
    const get = (field: GuestImportField) => (row[mapping[field]] ?? "").trim().slice(0, 250);
    const displayName = get("name") || [get("firstName"), get("lastName")].filter(Boolean).join(" ");
    const status = normalized(get("rsvp"));
    const rsvpStatus = /^(maybe|tentative)$/.test(status) ? "Maybe" : /^(yes|attending|accepted|confirmed|will attend)$/.test(status) ? "Attending" : /^(no|declined|not attending|cannot attend)$/.test(status) ? "Not attending" : "Pending";
    const duplicate = seen.has(normalized(displayName)); if (displayName) seen.add(normalized(displayName));
    const warning = !displayName ? "Missing name" : duplicate ? "Name already present: review before adding a distinct person" : status && rsvpStatus === "Pending" && !/^(pending|awaiting|unanswered|no response|invited)$/.test(status) ? `Unrecognised RSVP “${get("rsvp")}”: confirm status` : "";
    const age = normalized(get("age"));
    const ageBand: GuestImportRow["ageBand"] = age === "adult" ? "adult" : /^(child|child under 12)$/.test(age) ? "child_under_12" : age === "teen" ? "teen" : /^(infant|baby)$/.test(age) ? "infant" : "unknown";
    return { ageBand, id, displayName, householdLabel: get("household"), rsvpStatus, mealPreference: get("meal"), dietaryNote: get("dietary"), accessibilityNote: get("accessibility"), plusOneName: get("plusOne"), selected: Boolean(displayName) && !duplicate, warning };
  });
  const listedNames = new Set([...existingNames, ...reviewed.map(row => row.displayName)].map(normalized));
  const companionNames = new Set<string>();
  return reviewed.map(row => {
    const name = normalized(row.plusOneName);
    if (!name) return row;
    const duplicate = listedNames.has(name) || companionNames.has(name);
    companionNames.add(name);
    return duplicate ? { ...row, plusOneName: "", warning: [row.warning, `Plus-one ${row.plusOneName} is already listed; review their separate guest row and household.`].filter(Boolean).join(" ") } : row;
  });
}
