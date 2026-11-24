-- Public projection index for AFP-backed Wedding RSVP invitation sites.
-- Draft and publication commands are also appended to the canonical owner's
-- tenant AFP ledger. This table exists only to resolve an opaque public ID
-- without enumerating tenant schemas.
CREATE TABLE IF NOT EXISTS wedding_rsvp_invitation_sites (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL,
    response_workspace_id TEXT NOT NULL,
    site_id TEXT NOT NULL,
    public_id TEXT NOT NULL UNIQUE CHECK (length(public_id) BETWEEN 24 AND 128),
    draft_revision BIGINT NOT NULL CHECK (draft_revision >= 1),
    draft_site JSONB NOT NULL,
    publication_status TEXT NOT NULL DEFAULT 'unpublished'
        CHECK (publication_status IN ('unpublished', 'published', 'archived')),
    published_revision BIGINT,
    published_projection JSONB,
    publication_receipt_id TEXT,
    published_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wedding_plan_id, response_workspace_id),
    UNIQUE (owner_user_id, site_id),
    CHECK (
        (publication_status <> 'published')
        OR (published_revision IS NOT NULL AND published_projection IS NOT NULL
            AND publication_receipt_id IS NOT NULL AND published_at IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_invitation_site_public
    ON wedding_rsvp_invitation_sites (public_id)
    WHERE publication_status = 'published';

CREATE TABLE IF NOT EXISTS wedding_rsvp_invitation_site_commands (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    idempotency_key TEXT NOT NULL,
    command_kind TEXT NOT NULL
        CHECK (command_kind IN ('save_draft', 'publish', 'unpublish')),
    request_fingerprint TEXT NOT NULL CHECK (length(request_fingerprint) = 64),
    response JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_invitation_site_scope
    ON wedding_rsvp_invitation_sites
    (owner_user_id, response_workspace_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS wedding_rsvp_invitation_site_assets (
    asset_id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wedding_plan_id TEXT NOT NULL,
    response_workspace_id TEXT NOT NULL,
    object_key TEXT NOT NULL UNIQUE,
    alt_text TEXT,
    width INTEGER NOT NULL CHECK (width BETWEEN 1 AND 8000),
    height INTEGER NOT NULL CHECK (height BETWEEN 1 AND 8000),
    bytes BIGINT NOT NULL CHECK (bytes > 0 AND bytes <= 15728640),
    status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'removed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wedding_rsvp_site_assets_scope
    ON wedding_rsvp_invitation_site_assets
    (owner_user_id, wedding_plan_id, response_workspace_id, created_at DESC)
    WHERE status = 'live';
