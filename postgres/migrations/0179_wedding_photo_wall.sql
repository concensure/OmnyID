-- Operational quota state for AFP-backed Wedding Photo Walls. AFP remains the
-- canonical wall/arrangement history; these rows make capacity admission and
-- crash cleanup atomic without duplicating binary media or captions.
CREATE TABLE IF NOT EXISTS wedding_photo_wall_usage (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wall_id TEXT NOT NULL CHECK (length(wall_id) BETWEEN 1 AND 200),
    photo_count INTEGER NOT NULL DEFAULT 0 CHECK (photo_count BETWEEN 0 AND 100),
    charged_bytes BIGINT NOT NULL DEFAULT 0 CHECK (charged_bytes >= 0),
    revision BIGINT NOT NULL DEFAULT 0 CHECK (revision >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, wall_id)
);

CREATE TABLE IF NOT EXISTS wedding_photo_wall_reservations (
    reservation_id TEXT PRIMARY KEY CHECK (length(reservation_id) BETWEEN 1 AND 200),
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wall_id TEXT NOT NULL CHECK (length(wall_id) BETWEEN 1 AND 200),
    operation_id TEXT NOT NULL CHECK (length(operation_id) BETWEEN 16 AND 200),
    reserved_bytes BIGINT NOT NULL CHECK (reserved_bytes > 0),
    reserved_slots INTEGER NOT NULL CHECK (reserved_slots BETWEEN 1 AND 100),
    state TEXT NOT NULL DEFAULT 'active'
        CHECK (state IN ('active', 'committed', 'released', 'expired')),
    expires_at TIMESTAMPTZ NOT NULL,
    committed_bytes BIGINT,
    committed_slots INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finalised_at TIMESTAMPTZ,
    UNIQUE (owner_user_id, operation_id),
    CHECK (
        (state = 'committed' AND committed_bytes IS NOT NULL AND committed_slots IS NOT NULL)
        OR (state <> 'committed' AND committed_bytes IS NULL AND committed_slots IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_wedding_photo_wall_reservation_active
    ON wedding_photo_wall_reservations (owner_user_id, wall_id, expires_at)
    WHERE state = 'active';
