-- A venue can have several physical spaces and each space can have several
-- verified capacities. Keep the published arrangement label intact: a generic
-- "seated capacity" loses whether a dance floor, classroom rows or a boardroom
-- setup was the source of the number.
ALTER TABLE wedding_vendor_rooms
    ADD COLUMN IF NOT EXISTS length_m NUMERIC(7,2) CHECK (length_m IS NULL OR length_m > 0),
    ADD COLUMN IF NOT EXISTS width_m NUMERIC(7,2) CHECK (width_m IS NULL OR width_m > 0),
    ADD COLUMN IF NOT EXISTS height_m NUMERIC(7,2) CHECK (height_m IS NULL OR height_m > 0),
    ADD COLUMN IF NOT EXISTS area_sqm NUMERIC(9,2) CHECK (area_sqm IS NULL OR area_sqm > 0),
    ADD COLUMN IF NOT EXISTS room_shape TEXT CHECK (room_shape IS NULL OR length(room_shape) <= 120),
    ADD COLUMN IF NOT EXISTS measurement_status TEXT CHECK (measurement_status IS NULL OR length(measurement_status) <= 120);

CREATE TABLE IF NOT EXISTS wedding_vendor_room_layouts (
    room_id TEXT NOT NULL REFERENCES wedding_vendor_rooms(room_id) ON DELETE CASCADE,
    arrangement_name TEXT NOT NULL CHECK (length(arrangement_name) BETWEEN 1 AND 160),
    capacity INTEGER NOT NULL CHECK (capacity > 0 AND capacity <= 100000),
    is_standing BOOLEAN NOT NULL DEFAULT FALSE,
    source_url TEXT CHECK (source_url IS NULL OR length(source_url) <= 2000),
    source_label TEXT CHECK (source_label IS NULL OR length(source_label) <= 300),
    layout_notes TEXT CHECK (layout_notes IS NULL OR length(layout_notes) <= 4000),
    capacity_status TEXT CHECK (capacity_status IS NULL OR length(capacity_status) <= 120),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (room_id, arrangement_name)
);

CREATE INDEX IF NOT EXISTS idx_wedding_vendor_room_layouts_capacity
    ON wedding_vendor_room_layouts (room_id, is_standing, capacity);
