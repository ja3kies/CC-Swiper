import json
import unittest
from pathlib import Path

from apply_creator_prefixes import apply, load_prefixes

HERE = Path(__file__).resolve().parent


class CreatorPrefixes(unittest.TestCase):
    def test_prefix_file_is_valid(self):
        data = json.loads((HERE / "creator-prefixes.json").read_text(encoding="utf-8"))
        prefixes = data.get("prefixes") or {}
        self.assertTrue(prefixes)
        for prefix, entry in prefixes.items():
            self.assertTrue(str(prefix).strip())
            self.assertTrue(str(entry.get("creator") or "").strip(), prefix)
            self.assertTrue(str(entry.get("evidence") or "").strip(), prefix)

    def test_prefix_matches_case_insensitive_and_accepts_leading_space(self):
        rules = {"serenity_": {"creator": "Serenity-cc", "only_without_cc_page": True, "evidence": "x"}}
        self.assertIn("serenity_", load_prefixes())
        record = {"creator": "Non identifié", "filename": "Serenity_Test.package", "status": "unknown", "links": []}
        self.assertTrue(apply(record, rules))
        self.assertEqual(record["creator"], "Serenity-cc")
        self.assertEqual(record["status"], "lead")
        self.assertFalse(apply(record, rules))

    def test_only_without_cc_page_and_known_creator_kept(self):
        rules = {"serenity_": {"creator": "Serenity-cc", "only_without_cc_page": True, "evidence": "x"}}
        paged = {"creator": "Non identifié", "filename": "serenity_Test.package", "links": [{"kind": "cc-page", "url": "https://example.test/"}]}
        self.assertFalse(apply(paged, rules))
        known = {"creator": "Autre", "filename": "serenity_Test.package", "links": []}
        self.assertFalse(apply(known, rules))
        self.assertEqual(known["creator"], "Autre")


if __name__ == "__main__":
    unittest.main()
