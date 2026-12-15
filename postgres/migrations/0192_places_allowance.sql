CREATE TABLE IF NOT EXISTS google_places_allowance (
  billing_month text PRIMARY KEY,
  request_limit bigint NOT NULL DEFAULT 0 CHECK (request_limit BETWEEN 0 AND 900),
  requests_reserved bigint NOT NULL DEFAULT 0 CHECK (requests_reserved >= 0),
  email_claimed_at timestamptz,
  email_sent_at timestamptz
);
-- Initial allowance stays zero until prior billing-account usage is reconciled.
-- A combined cap <=900 is deliberately below the smallest applicable SKU cap.

CREATE TABLE IF NOT EXISTS wedding_photo_wall_links (
 owner_user_id text NOT NULL,
 wedding_plan_id text NOT NULL,
 response_workspace_id text NOT NULL,
 token_hash text NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL,
 enabled boolean NOT NULL DEFAULT false,
 PRIMARY KEY(owner_user_id,wedding_plan_id,response_workspace_id)
);
