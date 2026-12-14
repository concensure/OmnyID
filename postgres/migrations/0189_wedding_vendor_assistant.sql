ALTER TABLE wedding_vendor_owner_profile ADD COLUMN IF NOT EXISTS service_details JSONB NOT NULL DEFAULT '{}';
ALTER TABLE wedding_vendor_owner_profile ADD COLUMN IF NOT EXISTS published_service_details JSONB NOT NULL DEFAULT '{}';
-- Public chat is isolated by vendor and an unguessable visitor capability. Only
-- explicitly shared chats become vendor enquiries; accounts bind on consent.
CREATE TABLE IF NOT EXISTS wedding_vendor_assistant_sessions (
 session_id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES wedding_vendors(vendor_id),
 token_digest TEXT NOT NULL, owner_user_id TEXT REFERENCES users(id),
 shared_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW()+INTERVAL '30 days',
 UNIQUE(session_id,vendor_id)
);
CREATE TABLE IF NOT EXISTS wedding_vendor_assistant_messages (
 message_id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES wedding_vendor_assistant_sessions(session_id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('visitor','assistant','vendor')), body TEXT NOT NULL CHECK(octet_length(body)<=16000),
 attachment_id TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS wvas_vendor ON wedding_vendor_assistant_sessions(vendor_id,shared_at) WHERE shared_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS wvam_session ON wedding_vendor_assistant_messages(session_id,created_at);
CREATE TABLE IF NOT EXISTS wedding_vendor_package_files (
 file_id TEXT PRIMARY KEY,vendor_id TEXT NOT NULL REFERENCES wedding_vendors(vendor_id),
 filename TEXT NOT NULL, content BYTEA NOT NULL CHECK(octet_length(content)<=5000000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE vendor_subscriptions ADD COLUMN IF NOT EXISTS last_stripe_event_at BIGINT NOT NULL DEFAULT 0;

ALTER TABLE wedding_vendor_sales_journeys DROP CONSTRAINT IF EXISTS wedding_vendor_sales_journeys_current_stage_check;
ALTER TABLE wedding_vendor_sales_journeys ADD CONSTRAINT wedding_vendor_sales_journeys_current_stage_check CHECK(current_stage IN ('enquiry_received','qualification','availability_check','tailored_quote','tour_booking','tour_completed','follow_up','hold','contract','deposit','booked','declined','lost','awaiting_reply','call_booked'));

CREATE TABLE IF NOT EXISTS wedding_vendor_checkout_intents (
 vendor_id TEXT PRIMARY KEY REFERENCES wedding_vendors(vendor_id),
 owner_user_id TEXT NOT NULL REFERENCES users(id),
 request_id TEXT NOT NULL,
 stripe_session_id TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS wvas_expiry ON wedding_vendor_assistant_sessions(expires_at);
