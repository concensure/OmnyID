# WED-425 PW-09 Stage-B encrypted-sharing security review

Date: 30 November 2026

## Status

**Pending independent cryptography/security approval.** This record prepares the
Stage-B decision; it is not an approval, protocol implementation, release
authorisation, or permission to enable public sharing. Until it is approved and
implemented, the Wall remains Stage A: private, server-readable storage with an
actionless unavailable-sharing control.

## Proposed product boundary to review

- A grant is a read-only, selected-photo snapshot. It defaults to preview
  renditions; zoom or an explicitly retained original needs an explicit selection.
- A recipient has no owner session and no edit capability. A complete bearer link
  may be forwarded. The product must say that recipients can retain copies they
  have already viewed or downloaded.
- Additions stay private until the owner explicitly updates the shared snapshot.
  Revocation, expiry and removal stop future manifest/object retrieval, not copies
  or keys already obtained.
- The candidate route is `/wedding/memories/s/<opaque-capability>#k=<secret>`.
  The fragment secret must never be sent to OmnyID, third parties, logs, analytics,
  referrers, exception reports or API telemetry.

## Required reviewer decisions

The reviewer must approve or reject each item below. A bare approval of a library
is insufficient because the security boundary includes the protocol, delivery path,
browser controls and operational lifecycle.

| Area | Decision/evidence required before implementation |
| --- | --- |
| Audited primitives | Identify the existing audited platform/browser primitives and exact versions. Select authenticated encryption, key derivation, nonce lifecycle and associated-data binding. Do not add custom cryptography. |
| Key hierarchy | Define independent per-media (or equivalently scoped) content keys; a random share key independent of account/root keys; encrypted recipient manifest and selected key envelopes. Account/root keys must never enter a URL, API response or grant. |
| Context binding | Bind encryption/wrapping to workspace, wall, grant, asset, variant and revision so a valid ciphertext/envelope cannot be replayed across scopes. Specify canonical byte encodings and versioning. |
| Browser boundary | Specify client-side creation, encryption and decryption; prove the server stores/delivers ciphertext and encrypted envelopes only in Stage B. State any unavoidable server-readable migration/processing exception and reject it from the E2EE claim. |
| Grant authority | Define unguessable opaque capabilities, selected-object/variant allowlists, expected grant revision, expiry and revocation checks on every manifest and media request. Object IDs alone must never authorise retrieval. |
| URL delivery | Keep the decryption key only in a fragment; capability stays opaque and non-enumerable. No API may accept, reflect or log the fragment secret. Avoid long-lived signed object URLs that bypass revocation; document any maximum residual window. |
| Recipient isolation | Use a dedicated route with no analytics, session replay, ad pixels or third-party scripts. Approve restrictive route-specific CSP, `Referrer-Policy: no-referrer`, error-report redaction, no-store caching and service-worker/cache exclusion for ciphertext and decrypted media. |
| Metadata minimisation | Manifest contains only selected photo/variant references and chosen display metadata. It excludes account IDs, guest contacts, suppliers, budgets, source URLs, owner projection fields and unrelated wall data. |
| Lifecycle semantics | Specify snapshot update, expiry, revoke, rotate and photo-deletion flows. Confirm that revocation stops fresh access only and never claims to retract prior recipient copies. |
| Storage/accounting | Document encrypted-manifest/envelope overhead, object reference/deletion policy, quota accounting and a migration path that preserves the existing Stage-A data without relabelling it as E2EE. |

## Minimum verification required for a reviewed implementation

1. Known-answer and negative tests for every selected primitive/protocol encoding,
   including nonce reuse prevention, altered ciphertext/envelope rejection and
   associated-data scope mismatch.
2. Client/server integration tests proving a recipient can decrypt only a selected
   variant and cannot enumerate another grant, asset, object ID, revision, owner or
   workspace.
3. Captured-request, application-log, metrics and exception-report tests proving
   the fragment secret and plaintext photo bytes do not appear outside the client.
4. Object/database inspection demonstrating that Stage-B media, manifests and key
   envelopes have no plaintext photo content or root/account key material.
5. Expiry, revocation, rotation, explicit-update and photo-removal tests that deny
   fresh manifest and media requests. If signed URLs are used, measure and publish
   their maximum residual lifetime.
6. Recipient-route CSP, `no-referrer`, cache-control and service-worker tests, plus
   a check that link previews disclose no photo, caption or personal metadata.
7. Cross-tenant/cross-grant authorisation tests and a regression that an owner-only
   Stage-A wall has no reachable share route even with the public-sharing variable
   set.
8. Independent review of the final threat model, protocol implementation and test
   evidence before the Stage-B feature flag changes from hard-disabled.

## Reviewer attestation

Fill this section only after an independent qualified reviewer has examined the
implemented proposal and its evidence.

- Reviewer name, role and independence: **pending**
- Review date: **pending**
- Threat model and protocol version reviewed: **pending**
- Primitive/library/version approval: **pending**
- Browser/CSP/referrer/cache approval: **pending**
- Grant, expiry, revocation and residual-URL-window approval: **pending**
- Test evidence reviewed: **pending**
- Decision (approve/reject, conditions): **pending**

## Gate result

The Stage-B gate remains open. `OMNYID_WEDDING_PHOTO_WALL_PUBLIC_SHARING_ENABLED`
must remain ineffective until the reviewer attestation is complete, the approved
protocol is implemented, and the listed verification passes. This record does not
alter Oracle configuration, storage, AFP events, Caddy policy or public routes.
