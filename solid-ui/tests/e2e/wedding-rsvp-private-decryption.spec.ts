import { test, expect } from "@playwright/test";

test("private RSVP decrypts only in its workspace and invitation, including recovered keys", async ({ page }) => {
  await page.goto("/workspace/");
  const result = await page.evaluate(async () => {
    const keys = await import("/workspace/src/lib/weddingRsvpCoupleKeys.ts");
    const crypto = await import("/workspace/src/lib/vendorAgentKeys.ts");
    const workspace = "response_workspace:crypto-test";
    const { key, recovery } = await keys.createRecoverableWeddingRsvpCoupleKey(workspace, "test-only-recovery-password-123");
    const scope = { contract_version: 1, capability_id: "cap", invitation_id: "invite", person_id: "guest", event_id: "ceremony" };
    const envelope = await crypto.encryptVendorAgentEnvelope(key.publicKeyHex, { ...scope, private_answers: { dietary_requirements: { category: "allergy", detail: "Fictional test allergy" } } }, scope);
    const encode = (value: unknown) => "encrypted:v1:" + btoa(JSON.stringify(value)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    const response = { ...scope, encrypted_response_envelope: encode(envelope) };
    const opened = await keys.decryptWeddingRsvpResponse(workspace, response);
    const reject = async (fn: () => Promise<unknown>) => { try { await fn(); return false; } catch { return true; } };
    const wrongWorkspace = await reject(() => keys.decryptWeddingRsvpResponse("response_workspace:outsider", response));
    const wrongInvitation = await reject(() => keys.decryptWeddingRsvpResponse(workspace, { ...response, invitation_id: "other" }));
    const corrupted = await reject(() => keys.decryptWeddingRsvpResponse(workspace, { ...response, encrypted_response_envelope: encode({ ...envelope, ciphertext: "AAAAAAAAAAAAAAAAAAAAAA==" }) }));
    await new Promise<void>((resolve, reject) => { const request = indexedDB.deleteDatabase("omnyid-wedding-rsvp-keys-v2"); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); });
    const missingKey = await reject(() => keys.decryptWeddingRsvpResponse(workspace, response));
    await keys.restoreWeddingRsvpCoupleKey(recovery, "test-only-recovery-password-123");
    const restored = await keys.decryptWeddingRsvpResponse(workspace, response);
    return { opened: JSON.stringify(opened).includes("Fictional test allergy"), wrongWorkspace, wrongInvitation, corrupted, missingKey, restored: JSON.stringify(restored) === JSON.stringify(opened) };
  });
  expect(result).toEqual({ opened: true, wrongWorkspace: true, wrongInvitation: true, corrupted: true, missingKey: true, restored: true });
});
