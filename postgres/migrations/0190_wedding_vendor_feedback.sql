-- Extend existing vendor/session authorities; no public testimonial publication by default.
CREATE TABLE IF NOT EXISTS wedding_vendor_feedback_settings (
 vendor_id TEXT PRIMARY KEY REFERENCES wedding_vendors(vendor_id), review_url TEXT NOT NULL DEFAULT '',
 delay_days INTEGER NOT NULL DEFAULT 3 CHECK(delay_days BETWEEN 2 AND 30), enabled BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS wedding_vendor_feedback (
 id TEXT PRIMARY KEY, vendor_id TEXT NOT NULL REFERENCES wedding_vendors(vendor_id),
 session_id TEXT NOT NULL REFERENCES wedding_vendor_assistant_sessions(session_id),
 revision BIGINT NOT NULL DEFAULT 1, event_date DATE NOT NULL, token_digest TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
 request_opt_in BOOLEAN NOT NULL DEFAULT FALSE, allow_testimonial BOOLEAN NOT NULL DEFAULT FALSE,
 allow_names BOOLEAN NOT NULL DEFAULT FALSE, allow_photos BOOLEAN NOT NULL DEFAULT FALSE,
 channels JSONB NOT NULL DEFAULT '[]', display_name TEXT NOT NULL DEFAULT '',
 consent_version TEXT NOT NULL DEFAULT 'vendor-feedback-1', consent_at TIMESTAMPTZ,
 feedback TEXT NOT NULL DEFAULT '', rating INTEGER CHECK(rating BETWEEN 1 AND 5),
 testimonial TEXT NOT NULL DEFAULT '', testimonial_approved BOOLEAN NOT NULL DEFAULT FALSE,
 submitted_at TIMESTAMPTZ, request_state TEXT NOT NULL DEFAULT 'pending' CHECK(request_state IN ('pending','sending','sent','failed')),
 requested_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(vendor_id,session_id)
);
CREATE INDEX IF NOT EXISTS wedding_feedback_due ON wedding_vendor_feedback(event_date) WHERE active AND request_opt_in AND request_state='pending';
CREATE TABLE IF NOT EXISTS wedding_vendor_review_notes (
 id TEXT PRIMARY KEY,vendor_id TEXT NOT NULL REFERENCES wedding_vendors(vendor_id),
 review_url TEXT NOT NULL, review_text TEXT NOT NULL, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
 reviewed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 source TEXT NOT NULL DEFAULT 'vendor_recorded' CHECK(source='vendor_recorded')
);

CREATE TABLE IF NOT EXISTS wedding_vendor_feedback_consents (
 id TEXT PRIMARY KEY, feedback_id TEXT NOT NULL REFERENCES wedding_vendor_feedback(id),
 choices JSONB NOT NULL, actor_kind TEXT NOT NULL CHECK(actor_kind IN ('account','intake_link')),
 captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
