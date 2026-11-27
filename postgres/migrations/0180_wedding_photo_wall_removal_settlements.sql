-- Idempotent operational settlement for a Photo Wall preview removed from the
-- canonical AFP stream. The operation row prevents retrying a post-AFP cleanup
-- from decrementing capacity twice.
CREATE TABLE IF NOT EXISTS wedding_photo_wall_removal_settlements (
    owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wall_id TEXT NOT NULL CHECK (length(wall_id) BETWEEN 1 AND 200),
    operation_id TEXT NOT NULL CHECK (length(operation_id) BETWEEN 1 AND 200),
    removed_bytes BIGINT NOT NULL CHECK (removed_bytes > 0),
    removed_slots INTEGER NOT NULL CHECK (removed_slots = 1),
    settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (owner_user_id, operation_id)
);
