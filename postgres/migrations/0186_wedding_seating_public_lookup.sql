-- Publication is opt-in. No guest directory is copied into the public table.
CREATE TABLE IF NOT EXISTS wedding_seating_public_lookup (
    owner_user_id TEXT NOT NULL,
    wedding_plan_id TEXT NOT NULL,
    response_workspace_id TEXT NOT NULL,
    public_id TEXT NOT NULL UNIQUE,
    revision BIGINT NOT NULL DEFAULT 1,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    settings JSONB NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wedding_plan_id, response_workspace_id)
);
