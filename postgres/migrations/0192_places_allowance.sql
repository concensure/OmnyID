CREATE TABLE IF NOT EXISTS google_places_allowance (
  billing_month text PRIMARY KEY,
  request_limit bigint NOT NULL DEFAULT 0 CHECK (request_limit BETWEEN 0 AND 900),
  requests_reserved bigint NOT NULL DEFAULT 0 CHECK (requests_reserved >= 0),
  email_claimed_at timestamptz,
  email_sent_at timestamptz
);
-- Initial allowance stays zero until prior billing-account usage is reconciled.
-- A combined cap <=900 is deliberately below the smallest applicable SKU cap.
