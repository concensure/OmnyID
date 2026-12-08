-- Non-authoritative, content-free transport controls for the disabled Wedding
-- RSVP WhatsApp channel. The canonical attendance response remains the AFP
-- wedding_rsvp_response event; these rows cannot represent an RSVP answer or
-- guest state, and no route or worker writes them in this migration.

CREATE TABLE IF NOT EXISTS wedding_rsvp_whatsapp_bindings (
    binding_id TEXT PRIMARY KEY CHECK (length(binding_id) BETWEEN 16 AND 200),
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    invitation_id TEXT NOT NULL CHECK (length(invitation_id) BETWEEN 1 AND 200),
    person_id TEXT NOT NULL CHECK (length(person_id) BETWEEN 1 AND 200),
    event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 200),
    binding_nonce_digest TEXT NOT NULL UNIQUE CHECK (binding_nonce_digest ~ '^[a-f0-9]{64}$'),
    sender_identity_digest TEXT CHECK (sender_identity_digest ~ '^[a-f0-9]{64}$'),
    encrypted_recipient_e164 TEXT NOT NULL
        CHECK (length(encrypted_recipient_e164) BETWEEN 16 AND 32768)
        CHECK (encrypted_recipient_e164 LIKE 'encrypted:v1:%'),
    consent_version TEXT NOT NULL CHECK (length(consent_version) BETWEEN 1 AND 128),
    consent_recorded_at TIMESTAMPTZ NOT NULL,
    approved_template_id TEXT NOT NULL CHECK (length(approved_template_id) BETWEEN 1 AND 128),
    approved_template_version TEXT NOT NULL CHECK (length(approved_template_version) BETWEEN 1 AND 128),
    state TEXT NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'bound', 'confirmed', 'revoked', 'expired')),
    response_revision BIGINT CHECK (response_revision >= 0),
    bound_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    delete_after_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (expires_at > created_at),
    CHECK (delete_after_at >= expires_at),
    CHECK (
        (state IN ('pending', 'revoked', 'expired'))
        OR (sender_identity_digest IS NOT NULL AND bound_at IS NOT NULL)
    ),
    CHECK ((state <> 'confirmed') OR (confirmed_at IS NOT NULL AND response_revision IS NOT NULL)),
    CHECK ((state <> 'revoked') OR revoked_at IS NOT NULL)
);

-- A scope may have one live inbound identity binding at a time. Revoked or
-- expired bindings are retained only until their bounded deletion deadline.
CREATE UNIQUE INDEX IF NOT EXISTS uq_wedding_rsvp_whatsapp_active_binding_scope
    ON wedding_rsvp_whatsapp_bindings
    (owner_user_id, wedding_plan_id, response_workspace_id, invitation_id, person_id, event_id)
    WHERE state IN ('pending', 'bound', 'confirmed');
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_binding_expiry
    ON wedding_rsvp_whatsapp_bindings (delete_after_at)
    WHERE state <> 'confirmed';
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_binding_owner
    ON wedding_rsvp_whatsapp_bindings (owner_user_id, response_workspace_id, created_at DESC);

-- A receipt stores provider/body fingerprints and a bounded processing state,
-- never a provider id, WhatsApp identity, phone number or message content.
CREATE TABLE IF NOT EXISTS wedding_rsvp_whatsapp_webhook_receipts (
    receipt_id TEXT PRIMARY KEY CHECK (length(receipt_id) BETWEEN 16 AND 200),
    binding_id TEXT NOT NULL REFERENCES wedding_rsvp_whatsapp_bindings(binding_id) ON DELETE CASCADE,
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    invitation_id TEXT NOT NULL CHECK (length(invitation_id) BETWEEN 1 AND 200),
    person_id TEXT NOT NULL CHECK (length(person_id) BETWEEN 1 AND 200),
    event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 200),
    phone_number_id_digest TEXT NOT NULL CHECK (phone_number_id_digest ~ '^[a-f0-9]{64}$'),
    provider_message_fingerprint TEXT NOT NULL UNIQUE
        CHECK (provider_message_fingerprint ~ '^[a-f0-9]{64}$'),
    body_digest TEXT NOT NULL CHECK (body_digest ~ '^[a-f0-9]{64}$'),
    processing_state TEXT NOT NULL DEFAULT 'received'
        CHECK (processing_state IN ('received', 'processing', 'processed', 'retryable', 'rejected')),
    failure_code TEXT CHECK (length(failure_code) BETWEEN 1 AND 128),
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    retry_after_at TIMESTAMPTZ,
    delete_after_at TIMESTAMPTZ NOT NULL,
    CHECK (delete_after_at >= received_at),
    CHECK ((processing_state <> 'processed') OR processed_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_receipt_retry
    ON wedding_rsvp_whatsapp_webhook_receipts (retry_after_at, received_at)
    WHERE processing_state = 'retryable';
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_receipt_scope
    ON wedding_rsvp_whatsapp_webhook_receipts
    (owner_user_id, response_workspace_id, invitation_id, received_at DESC);

-- The outbox is a delivery queue only. It has no response payload, no raw
-- recipient and no authority to append or amend an AFP RSVP response.
CREATE TABLE IF NOT EXISTS wedding_rsvp_whatsapp_outbox (
    outbox_id TEXT PRIMARY KEY CHECK (length(outbox_id) BETWEEN 16 AND 200),
    binding_id TEXT NOT NULL REFERENCES wedding_rsvp_whatsapp_bindings(binding_id) ON DELETE CASCADE,
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    invitation_id TEXT NOT NULL CHECK (length(invitation_id) BETWEEN 1 AND 200),
    person_id TEXT NOT NULL CHECK (length(person_id) BETWEEN 1 AND 200),
    event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 200),
    idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 16 AND 200),
    approved_template_id TEXT NOT NULL CHECK (length(approved_template_id) BETWEEN 1 AND 128),
    approved_template_version TEXT NOT NULL CHECK (length(approved_template_version) BETWEEN 1 AND 128),
    delivery_state TEXT NOT NULL DEFAULT 'queued'
        CHECK (delivery_state IN ('queued', 'processing', 'accepted', 'delivered', 'failed', 'paused', 'revoked')),
    provider_message_fingerprint TEXT UNIQUE
        CHECK (provider_message_fingerprint IS NULL OR provider_message_fingerprint ~ '^[a-f0-9]{64}$'),
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 20),
    last_failure_code TEXT CHECK (length(last_failure_code) BETWEEN 1 AND 128),
    not_before_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    locked_at TIMESTAMPTZ,
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    delete_after_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (owner_user_id, idempotency_key),
    CHECK (delete_after_at >= created_at),
    CHECK ((delivery_state <> 'accepted') OR accepted_at IS NOT NULL),
    CHECK ((delivery_state <> 'revoked') OR revoked_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_outbox_dispatch
    ON wedding_rsvp_whatsapp_outbox (not_before_at, created_at)
    WHERE delivery_state = 'queued';
CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_whatsapp_outbox_scope
    ON wedding_rsvp_whatsapp_outbox
    (owner_user_id, response_workspace_id, invitation_id, created_at DESC);

-- Counters are only meter inputs. They cannot expose response data or alter
-- entitlement; a later approved resolver supplies limits and charging policy.
CREATE TABLE IF NOT EXISTS wedding_rsvp_whatsapp_usage_counters (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    usage_day DATE NOT NULL,
    outbound_accepted_count BIGINT NOT NULL DEFAULT 0 CHECK (outbound_accepted_count >= 0),
    inbound_processed_count BIGINT NOT NULL DEFAULT 0 CHECK (inbound_processed_count >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wedding_plan_id, response_workspace_id, usage_day)
);
