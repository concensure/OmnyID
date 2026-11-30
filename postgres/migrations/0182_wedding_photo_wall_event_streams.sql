-- Operational sequencing and idempotency guard for the canonical AFP-backed
-- Photo Wall stream. These rows contain no captions, media or event payloads;
-- the tenant AFP message remains the canonical event record.
CREATE TABLE IF NOT EXISTS wedding_photo_wall_event_streams (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    current_revision BIGINT NOT NULL CHECK (current_revision >= 0),
    next_sequence BIGINT NOT NULL CHECK (next_sequence > 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wedding_plan_id, response_workspace_id)
);

CREATE TABLE IF NOT EXISTS wedding_photo_wall_event_receipts (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL CHECK (length(wedding_plan_id) BETWEEN 1 AND 200),
    response_workspace_id TEXT NOT NULL CHECK (length(response_workspace_id) BETWEEN 1 AND 200),
    sequence BIGINT NOT NULL CHECK (sequence > 0),
    idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 1 AND 200),
    afp_message_id TEXT NOT NULL CHECK (length(afp_message_id) BETWEEN 1 AND 200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wedding_plan_id, response_workspace_id, sequence),
    UNIQUE (owner_user_id, wedding_plan_id, response_workspace_id, idempotency_key),
    UNIQUE (afp_message_id)
);
