"""Focused regression tests for the room-evidence import generator.

Run with: python scripts/test_import_sydney_venue_room_evidence.py
"""
from __future__ import annotations

import importlib.util
from pathlib import Path
import unittest


MODULE_PATH = Path(__file__).with_name("import_sydney_venue_room_evidence.py")
SPEC = importlib.util.spec_from_file_location("room_import", MODULE_PATH)
assert SPEC and SPEC.loader
room_import = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(room_import)


class RoomEvidenceImportTests(unittest.TestCase):
    def test_matches_only_existing_vendor_and_keeps_verified_layouts(self) -> None:
        rows = [{
            "Venue ID": "venue-1", "Venue": "Example Venue", "Room or space": "Harbour Room",
            "Room source": "Open room source", "Room shape source": "https://example.test/room",
            "Capacity source": "Open capacity source", "Length (m)": "18", "Width (m)": "12",
            "Area (m²)": "216", "Measurement status": "Measured", "Room shape": "Rectangle",
            "Banquet / seated dining": "90", "Cocktail / standing": "450", "Theatre": "220",
            "Capacity status": "Confirmed", "Layout notes": "Dance floor excluded",
        }, {
            "Venue ID": "not-present", "Venue": "Unknown Venue", "Room or space": "No match",
        }]
        sql, report = room_import.sql_for(rows, {room_import.normal("Example Venue"): ("vendor-1", "Example Venue")}, "source-hash")

        self.assertEqual(report["matched_room_rows"], 1)
        self.assertEqual(report["skipped_room_rows"], 1)
        self.assertIn("ON CONFLICT (vendor_id, room_name)", sql)
        self.assertIn("'Banquet / seated dining', 90, False", sql)
        self.assertIn("'Cocktail / standing', 450, True", sql)
        self.assertIn("'https://example.test/room'", sql)
        self.assertIn("NULL, 'Sydney Wedding Venues", sql)
        self.assertNotIn("'Open capacity source'", sql)
        self.assertNotIn("'Open room source'", sql)

    def test_empty_cells_remain_null_not_zero(self) -> None:
        self.assertIsNone(room_import.number(""))
        self.assertIsNone(room_import.number("0"))
        self.assertIsNone(room_import.capacity(""))
        self.assertIsNone(room_import.capacity("0"))


if __name__ == "__main__":
    unittest.main()
