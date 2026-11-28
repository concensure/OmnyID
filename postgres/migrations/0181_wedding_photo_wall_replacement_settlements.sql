-- Idempotent operational settlement for a replacement whose new preview is
-- smaller than the retired preview. Positive deltas use the reservation journal;
-- this table prevents retries from releasing a negative delta twice.
ALTER TABLE wedding_photo_wall_reservations
    DROP CONSTRAINT IF EXISTS wedding_photo_wall_reservations_reserved_slots_check;
ALTER TABLE wedding_photo_wall_reservations
    ADD CONSTRAINT wedding_photo_wall_reservations_reserved_slots_check
    CHECK (reserved_slots BETWEEN 0 AND 100);

CREATE TABLE IF NOT EXISTS wedding_photo_wall_replacement_settlements (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wall_id TEXT NOT NULL CHECK (length(wall_id) BETWEEN 1 AND 200),
    operation_id TEXT NOT NULL CHECK (length(operation_id) BETWEEN 1 AND 200),
    released_bytes BIGINT NOT NULL CHECK (released_bytes > 0),
    settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, operation_id)
);
