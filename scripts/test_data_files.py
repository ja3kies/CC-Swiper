import json
import unittest
from pathlib import Path

from apply_cc_pages import apply, matches_title

HERE = Path(__file__).resolve().parent


class DataFiles(unittest.TestCase):
    def test_json_sources_are_valid(self):
        for name in ("creator-profiles.json", "cc-pages.json"):
            json.loads((HERE / name).read_text(encoding="utf-8"))

    def test_prefix_mapping_matches_set_variants_only(self):
        entry = {"creator": "c", "piece": "OFFDUTY", "url": "https://example.test/cc", "prefix": True}
        self.assertTrue(matches_title("OFFDUTY Rio Top", entry))
        self.assertTrue(matches_title("offduty", entry))
        self.assertFalse(matches_title("OFFDUTYX Top", entry))
        self.assertFalse(matches_title("OTHER OFFDUTY Top", entry))

    def test_exact_mapping_accepts_known_variants(self):
        entry = {"creator": "c", "piece": "Bianca", "url": "https://example.test/cc"}
        self.assertTrue(matches_title("Bianca Hair", entry))
        self.assertTrue(matches_title("Bianca V2", entry))
        self.assertFalse(matches_title("Bianca Hair Cuffs", entry))

    def test_apply_is_idempotent_and_creator_scoped(self):
        entries = [{"creator": "c", "piece": "OFFDUTY", "url": "https://example.test/cc", "prefix": True}]
        record = {"creator": "c", "title": "OFFDUTY Rio Top", "links": []}
        self.assertTrue(apply(record, entries))
        self.assertFalse(apply(record, entries))
        self.assertEqual(len(record["links"]), 1)
        wrong_creator = {"creator": "d", "title": "OFFDUTY Rio Top", "links": []}
        self.assertFalse(apply(wrong_creator, entries))


if __name__ == "__main__":
    unittest.main()
