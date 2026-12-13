-- Operator content is separate from couples' private planning ledgers.
CREATE TABLE IF NOT EXISTS wedding_partner_content (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('sponsor','favour','portal')),
 slug TEXT UNIQUE, revision BIGINT NOT NULL DEFAULT 1, active BOOLEAN NOT NULL DEFAULT FALSE,
 document JSONB NOT NULL, image BYTEA NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS wedding_partner_clicks (
 event_id TEXT PRIMARY KEY, content_id TEXT NOT NULL REFERENCES wedding_partner_content(id),
 clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS wedding_partner_clicks_date ON wedding_partner_clicks(content_id,clicked_at);
CREATE TABLE IF NOT EXISTS wedding_partner_members (
 user_id TEXT PRIMARY KEY, portal_id TEXT NOT NULL REFERENCES wedding_partner_content(id),
 joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
