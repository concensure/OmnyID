import type { Contact } from "@/lib/contactsLocalState";

export type WeddingSharedContactFieldSelection = {
  mobile: boolean; workPhone: boolean; homePhone: boolean; email: boolean; address: boolean; notes: boolean; relationship: boolean; roles: boolean;
};

export type WeddingSharedContactDraft = {
  weddingContactId: string;
  contact: { name: string; mobile?: string; workPhone?: string; homePhone?: string; email?: string; address?: string; notes?: string; relationshipKind?: string; roles?: string[] };
  includedFieldLabels: string[];
  privateFieldLabels: string[];
};

// A name is the only preselected field: no private detail is silently copied.
export const DEFAULT_WEDDING_SHARED_CONTACT_FIELDS: WeddingSharedContactFieldSelection = {
  mobile: false, workPhone: false, homePhone: false, email: false, address: false, notes: false, relationship: false, roles: false,
};

function clean(value: string | null | undefined): string | undefined { const normalized = value?.trim(); return normalized || undefined; }
function selected(value: string | null | undefined, allowed: boolean): string | undefined { return allowed ? clean(value) : undefined; }

export function buildWeddingSharedContactDraft(contact: Contact, fields: WeddingSharedContactFieldSelection): WeddingSharedContactDraft | null {
  const name = clean(contact.name); if (!name) return null;
  const contactValues = {
    mobile: selected(contact.mobile ?? contact.phone, fields.mobile),
    workPhone: selected(contact.workPhone, fields.workPhone),
    homePhone: selected(contact.homePhone, fields.homePhone),
    email: selected(contact.email, fields.email),
    address: selected(contact.address, fields.address),
    notes: selected(contact.notes, fields.notes),
    relationshipKind: selected(contact.relationshipKind, fields.relationship),
  };
  const roles = fields.roles ? [...new Set((contact.roles ?? []).map((role) => role.trim()).filter(Boolean))] : [];
  const candidates: Array<[string, string | undefined]> = [
    ["Mobile", contactValues.mobile], ["Work phone", contactValues.workPhone], ["Home phone", contactValues.homePhone],
    ["Email", contactValues.email], ["Address", contactValues.address], ["Notes", contactValues.notes], ["Relationship", contactValues.relationshipKind],
  ];
  const allPrivate: Array<[string, string | undefined]> = [
    ["Mobile", clean(contact.mobile ?? contact.phone)], ["Work phone", clean(contact.workPhone)], ["Home phone", clean(contact.homePhone)],
    ["Email", clean(contact.email)], ["Address", clean(contact.address)], ["Notes", clean(contact.notes)],
  ];
  const includedFieldLabels = ["Name", ...candidates.filter(([, value]) => Boolean(value)).map(([label]) => label), ...(roles.length ? ["Wedding roles"] : [])];
  const privateFieldLabels = [...allPrivate.filter(([label, value]) => Boolean(value) && !includedFieldLabels.includes(label)).map(([label]) => label), ...((contact.roles?.length ?? 0) && !roles.length ? ["Wedding roles"] : [])];
  return { weddingContactId: `wedding_contact_${crypto.randomUUID()}`, contact: { name, ...contactValues, ...(roles.length ? { roles } : {}) }, includedFieldLabels, privateFieldLabels };
}

export function buildWeddingSharedContactDrafts(contacts: Contact[], selectedContactIds: string[], fields: WeddingSharedContactFieldSelection): WeddingSharedContactDraft[] {
  const selectedIds = new Set(selectedContactIds);
  return contacts.filter((contact) => selectedIds.has(contact.id)).map((contact) => buildWeddingSharedContactDraft(contact, fields)).filter((draft): draft is WeddingSharedContactDraft => draft !== null);
}
