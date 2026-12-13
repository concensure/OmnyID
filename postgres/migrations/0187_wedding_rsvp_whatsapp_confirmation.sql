-- Transport draft only. Confirmed attendance remains canonical AFP data.
ALTER TABLE wedding_rsvp_whatsapp_bindings
  ADD COLUMN IF NOT EXISTS pending_choice TEXT CHECK (pending_choice IN ('YES','NO','MAYBE')),
  ADD COLUMN IF NOT EXISTS pending_revision BIGINT CHECK (pending_revision >= 0),
  ADD COLUMN IF NOT EXISTS last_provider_timestamp BIGINT NOT NULL DEFAULT 0;
