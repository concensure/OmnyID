-- Optional verified recipient restriction extends existing revocable grants.
ALTER TABLE wedding_rsvp_capability_grants ADD COLUMN IF NOT EXISTS recipient_email TEXT;
ALTER TABLE wedding_vendor_feedback_settings ADD COLUMN IF NOT EXISTS consent_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE wedding_vendor_feedback_settings ADD COLUMN IF NOT EXISTS private_feedback_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE wedding_vendor_feedback_settings ADD COLUMN IF NOT EXISTS testimonials_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE wedding_vendor_feedback_settings ADD COLUMN IF NOT EXISTS review_tracking_enabled BOOLEAN NOT NULL DEFAULT TRUE;
