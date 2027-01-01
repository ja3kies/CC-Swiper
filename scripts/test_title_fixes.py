import json
import unittest
from pathlib import Path

from apply_title_fixes import apply, load_fixes

HERE = Path(__file__).resolve().parent


class TitleFixes(unittest.TestCase):
    def test_fix_file_is_valid(self):
        fixes = load_fixes()
        self.assertTrue(fixes)
        for record_id, entry in fixes.items():
            self.assertTrue(record_id.strip())
            self.assertTrue(entry["title"].strip(), record_id)
            self.assertTrue(entry["evidence"].strip(), record_id)

    def test_apply_sets_title_once(self):
        rules = {"abc": {"title": "DogangJe AJ High Dark Mocha F", "evidence": "x"}}
        record = {"id": "abc", "title": "Texte corrompu"}
        self.assertTrue(apply(record, rules))
        self.assertEqual(record["title"], "DogangJe AJ High Dark Mocha F")
        self.assertFalse(apply(record, rules))
        other = {"id": "zzz", "title": "Autre"}
        self.assertFalse(apply(other, rules))
        self.assertEqual(other["title"], "Autre")


if __name__ == "__main__":
    unittest.main()
