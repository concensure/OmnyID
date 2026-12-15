// @locs-version: 2.0
import type { AfpMessage, SendAfpMessageInput } from "@/lib/api";

export type WeddingRsvpCoupleKey = {
  responseWorkspaceId: string;
  keyId: string;
  publicKeyHex: string;
  createdAt: string;
};

export type WeddingRsvpKeyRecoveryRecord = WeddingRsvpCoupleKey & {
  kind: "wedding_rsvp_key_recovery";
  contractVersion: 1;
  status: "ready";
  kdf: "PBKDF2-SHA-256";
  iterations: number;
  salt: string;
  iv: string;
  wrappedPrivateKey: string;
  verificationDigest: string;
};

type StoredWeddingRsvpCoupleKey = WeddingRsvpCoupleKey & { privateKey: CryptoKey };
/** Open only an authenticated response belonging to this exact invitation. Never persist plaintext. */
export async function decryptWeddingRsvpResponse(workspace: string, response: Record<string, unknown>): Promise<Record<string, unknown>> {
  const encoded = response.encrypted_response_envelope;
  if (typeof encoded !== "string" || !encoded.startsWith("encrypted:v1:") || encoded.length > 100000) throw new Error("This response has no supported encrypted answer.");
  const raw = encoded.slice(13).replaceAll("-", "+").replaceAll("_", "/");
  const envelope = JSON.parse(new TextDecoder().decode(base64ToBytes(raw)));
  if (envelope.scheme !== "omnyid-envelope-v1" || envelope.algorithm !== "xchacha20poly1305-ietf" || envelope.mode) throw new Error("Unsupported RSVP encryption.");
  const aadBytes = base64ToBytes(envelope.aad);
  const aad = JSON.parse(new TextDecoder().decode(aadBytes));
  const fields = ["capability_id", "invitation_id", "person_id", "event_id"] as const;
  if (aad.contract_version !== 1 || fields.some(field => typeof response[field] !== "string" || aad[field] !== response[field])) throw new Error("The encrypted answer does not match this invitation.");
  const database = await openDatabase();
  let keys: StoredWeddingRsvpCoupleKey[];
  try { keys = (await requestValue(database.transaction(KEY_STORE, "readonly").objectStore(KEY_STORE).getAll()) as StoredWeddingRsvpCoupleKey[]).filter(key => key.responseWorkspaceId === workspace); }
  finally { database.close(); }
  const peer = await requireCrypto().importKey("raw", arrayBuffer(base64ToBytes(envelope.ephemeral_public_key)), { name: "X25519" }, false, []);
  const sodium = (await import("libsodium-wrappers")).default; await sodium.ready;
  for (const key of keys) {
    const shared = new Uint8Array(await requireCrypto().deriveBits({ name: "X25519", public: peer }, key.privateKey, 256));
    let plain: Uint8Array | undefined;
    try {
      plain = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(null, base64ToBytes(envelope.ciphertext), aadBytes, base64ToBytes(envelope.nonce), shared);
      const value = JSON.parse(new TextDecoder().decode(plain));
      if (value.contract_version !== 1 || fields.some(field => value[field] !== response[field])) throw new Error("Invalid response scope.");
      return value;
    } catch { /* Try retained key versions belonging to this workspace only. */ }
    finally { shared.fill(0); plain?.fill(0); }
  }
  throw new Error("Restore this wedding’s RSVP key under Recovery before publishing, then try again.");
}
const DATABASE = "omnyid-wedding-rsvp-keys-v2";
const KEY_STORE = "key-versions";
const ACTIVE_STORE = "active-keys";
const ITERATIONS = 310_000;

function requireCrypto(): SubtleCrypto {
  if (!globalThis.crypto?.subtle) throw new Error("Secure RSVP encryption is not available in this browser.");
  return globalThis.crypto.subtle;
}
function bytesToHex(bytes: Uint8Array): string { return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""); }
function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}
function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
function hexToBytes(value: string): Uint8Array {
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error("The RSVP recovery public key is invalid.");
  return Uint8Array.from(value.match(/.{2}/g) ?? [], (pair) => Number.parseInt(pair, 16));
}
function arrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
async function keyIdFor(publicKey: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await requireCrypto().digest("SHA-256", arrayBuffer(publicKey)));
  return `wedding-rsvp-${bytesToHex(digest.slice(0, 12))}`;
}
async function verificationDigest(workspace: string, keyId: string, publicKeyHex: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${workspace}\n${keyId}\n${publicKeyHex}`);
  return bytesToHex(new Uint8Array(await requireCrypto().digest("SHA-256", bytes)));
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(KEY_STORE)) database.createObjectStore(KEY_STORE, { keyPath: ["responseWorkspaceId", "keyId"] });
      if (!database.objectStoreNames.contains(ACTIVE_STORE)) database.createObjectStore(ACTIVE_STORE, { keyPath: "responseWorkspaceId" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("RSVP key storage could not be opened."));
  });
}
async function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("RSVP key storage failed."));
  });
}
async function readStored(workspace: string, keyId?: string): Promise<StoredWeddingRsvpCoupleKey | null> {
  const database = await openDatabase();
  try {
    let selected = keyId;
    if (!selected) {
      const active = await requestValue(database.transaction(ACTIVE_STORE, "readonly").objectStore(ACTIVE_STORE).get(workspace)) as { keyId?: string } | undefined;
      selected = active?.keyId;
    }
    if (!selected) return null;
    return (await requestValue(database.transaction(KEY_STORE, "readonly").objectStore(KEY_STORE).get([workspace, selected])) as StoredWeddingRsvpCoupleKey | undefined) ?? null;
  } finally { database.close(); }
}
async function writeStored(record: StoredWeddingRsvpCoupleKey, active = true): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction([KEY_STORE, ACTIVE_STORE], "readwrite");
      transaction.objectStore(KEY_STORE).put(record);
      if (active) transaction.objectStore(ACTIVE_STORE).put({ responseWorkspaceId: record.responseWorkspaceId, keyId: record.keyId });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("RSVP key could not be saved."));
      transaction.onabort = () => reject(transaction.error ?? new Error("RSVP key save was cancelled."));
    });
  } finally { database.close(); }
}
function publicRecord(record: StoredWeddingRsvpCoupleKey): WeddingRsvpCoupleKey {
  const { privateKey: _privateKey, ...safe } = record;
  return safe;
}
async function generatedKey(workspace: string): Promise<{ stored: StoredWeddingRsvpCoupleKey; pkcs8: ArrayBuffer }> {
  const subtle = requireCrypto();
  const generated = await subtle.generateKey({ name: "X25519" }, true, ["deriveBits"]) as CryptoKeyPair;
  const publicBytes = new Uint8Array(await subtle.exportKey("raw", generated.publicKey));
  const pkcs8 = await subtle.exportKey("pkcs8", generated.privateKey);
  const privateKey = await subtle.importKey("pkcs8", pkcs8, { name: "X25519" }, false, ["deriveBits"]);
  return { stored: { responseWorkspaceId: workspace, keyId: await keyIdFor(publicBytes), publicKeyHex: bytesToHex(publicBytes), privateKey, createdAt: new Date().toISOString() }, pkcs8 };
}
async function wrappingKey(password: string, salt: Uint8Array, usages: KeyUsage[]): Promise<CryptoKey> {
  const passwordKey = await requireCrypto().importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return requireCrypto().deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: arrayBuffer(salt), iterations: ITERATIONS }, passwordKey, { name: "AES-GCM", length: 256 }, false, usages);
}

export async function loadWeddingRsvpCoupleKey(responseWorkspaceId: string, keyId?: string): Promise<WeddingRsvpCoupleKey | null> {
  const workspace = responseWorkspaceId.trim();
  if (!workspace) return null;
  const stored = await readStored(workspace, keyId);
  return stored ? publicRecord(stored) : null;
}
export async function ensureWeddingRsvpCoupleKey(responseWorkspaceId: string): Promise<WeddingRsvpCoupleKey> {
  const workspace = responseWorkspaceId.trim();
  if (!workspace) throw new Error("Choose a Wedding workspace before configuring secure RSVP answers.");
  const existing = await readStored(workspace);
  if (existing) return publicRecord(existing);
  const generated = await generatedKey(workspace);
  await writeStored(generated.stored);
  new Uint8Array(generated.pkcs8).fill(0);
  return publicRecord(generated.stored);
}
export async function createRecoverableWeddingRsvpCoupleKey(responseWorkspaceId: string, password: string): Promise<{ key: WeddingRsvpCoupleKey; recovery: WeddingRsvpKeyRecoveryRecord }> {
  const workspace = responseWorkspaceId.trim();
  if (!workspace) throw new Error("Choose a Wedding workspace first.");
  if (password.length < 12) throw new Error("Choose a recovery password with at least 12 characters.");
  const generated = await generatedKey(workspace);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await wrappingKey(password, salt, ["encrypt"]);
  const wrapped = new Uint8Array(await requireCrypto().encrypt({ name: "AES-GCM", iv: arrayBuffer(iv) }, key, generated.pkcs8));
  const recovery: WeddingRsvpKeyRecoveryRecord = {
    ...publicRecord(generated.stored), kind: "wedding_rsvp_key_recovery", contractVersion: 1, status: "ready",
    kdf: "PBKDF2-SHA-256", iterations: ITERATIONS, salt: bytesToBase64(salt), iv: bytesToBase64(iv),
    wrappedPrivateKey: bytesToBase64(wrapped), verificationDigest: await verificationDigest(workspace, generated.stored.keyId, generated.stored.publicKeyHex),
  };
  await writeStored(generated.stored);
  new Uint8Array(generated.pkcs8).fill(0);
  return { key: publicRecord(generated.stored), recovery };
}
export async function restoreWeddingRsvpCoupleKey(recovery: WeddingRsvpKeyRecoveryRecord, password: string): Promise<WeddingRsvpCoupleKey> {
  if (recovery.contractVersion !== 1 || recovery.status !== "ready" || recovery.iterations !== ITERATIONS || password.length < 12) throw new Error("The RSVP recovery record is not supported.");
  const expected = await verificationDigest(recovery.responseWorkspaceId, recovery.keyId, recovery.publicKeyHex);
  if (expected !== recovery.verificationDigest) throw new Error("The RSVP recovery record did not pass its integrity check.");
  const salt = base64ToBytes(recovery.salt); const iv = base64ToBytes(recovery.iv); const ciphertext = base64ToBytes(recovery.wrappedPrivateKey);
  const key = await wrappingKey(password, salt, ["decrypt"]);
  let pkcs8: ArrayBuffer;
  try { pkcs8 = await requireCrypto().decrypt({ name: "AES-GCM", iv: arrayBuffer(iv) }, key, arrayBuffer(ciphertext)); }
  catch { throw new Error("That recovery password did not unlock the RSVP key."); }
  const privateKey = await requireCrypto().importKey("pkcs8", pkcs8, { name: "X25519" }, false, ["deriveBits"]);
  if (await keyIdFor(hexToBytes(recovery.publicKeyHex)) !== recovery.keyId) throw new Error("The recovered RSVP key does not match this invitation setup.");
  const stored = { responseWorkspaceId: recovery.responseWorkspaceId, keyId: recovery.keyId, publicKeyHex: recovery.publicKeyHex, createdAt: recovery.createdAt, privateKey };
  await writeStored(stored);
  new Uint8Array(pkcs8).fill(0);
  return publicRecord(stored);
}
export function weddingRsvpKeyRecoveryToAfpSendInput(recovery: WeddingRsvpKeyRecoveryRecord, weddingPlanId: string): SendAfpMessageInput {
  return {
    id: `${recovery.keyId}:recovery`, thread_id: `wedding_rsvp_key_recovery:${recovery.responseWorkspaceId}`,
    from: "user://wedding-couple", to: ["agent://wedding-planning", "agent://knowledge-graph"], type: "ledger",
    kind: recovery.kind, subtype: recovery.status, timestamp: recovery.createdAt,
    content: { kind: recovery.kind, contract_version: 1, key_id: recovery.keyId, response_workspace_id: recovery.responseWorkspaceId, public_key_hex: recovery.publicKeyHex, status: recovery.status, kdf: recovery.kdf, iterations: recovery.iterations, salt: recovery.salt, iv: recovery.iv, wrapped_private_key: recovery.wrappedPrivateKey, verification_digest: recovery.verificationDigest, created_at: recovery.createdAt },
    metadata: { template: "wedding_planning", weddingPlanId, responseWorkspaceId: recovery.responseWorkspaceId, e2ee_required: true, private_fields: ["wrapped_private_key"], model_calls: 0 },
    references: [{ type: "wedding_plan", target: weddingPlanId, label: "Wedding plan" }, { type: "response_workspace", target: recovery.responseWorkspaceId, label: "Wedding workspace" }],
    supertags: ["template:wedding_planning", "event:wedding", "wedding_rsvp:key_recovery", "privacy:couple_only"], store_in_relational: true,
  };
}
export function weddingRsvpKeyRecoveryFromAfpMessages(messages: readonly AfpMessage[] | null | undefined, workspace: string, keyId?: string): WeddingRsvpKeyRecoveryRecord | null {
  return (messages ?? []).flatMap((message) => {
    const content = message.content ?? {};
    if ((message.kind ?? content.kind) !== "wedding_rsvp_key_recovery" || content.status !== "ready" || content.response_workspace_id !== workspace) return [];
    if (keyId && content.key_id !== keyId) return [];
    const recovery: WeddingRsvpKeyRecoveryRecord = { kind: "wedding_rsvp_key_recovery", contractVersion: 1, status: "ready", responseWorkspaceId: String(content.response_workspace_id), keyId: String(content.key_id), publicKeyHex: String(content.public_key_hex), createdAt: String(content.created_at), kdf: "PBKDF2-SHA-256", iterations: Number(content.iterations), salt: String(content.salt), iv: String(content.iv), wrappedPrivateKey: String(content.wrapped_private_key), verificationDigest: String(content.verification_digest) };
    return [recovery];
  }).sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))[0] ?? null;
}
export function normalizeWeddingRsvpKeyRecovery(content: Record<string, unknown> | null | undefined): WeddingRsvpKeyRecoveryRecord | null {
  if (!content || content.kind !== "wedding_rsvp_key_recovery" || content.status !== "ready" || Number(content.contract_version) !== 1) return null;
  const record: WeddingRsvpKeyRecoveryRecord = {
    kind: "wedding_rsvp_key_recovery", contractVersion: 1, status: "ready",
    responseWorkspaceId: String(content.response_workspace_id ?? ""), keyId: String(content.key_id ?? ""),
    publicKeyHex: String(content.public_key_hex ?? ""), createdAt: String(content.created_at ?? ""),
    kdf: "PBKDF2-SHA-256", iterations: Number(content.iterations), salt: String(content.salt ?? ""),
    iv: String(content.iv ?? ""), wrappedPrivateKey: String(content.wrapped_private_key ?? ""),
    verificationDigest: String(content.verification_digest ?? ""),
  };
  return record.responseWorkspaceId && record.keyId && record.publicKeyHex ? record : null;
}
