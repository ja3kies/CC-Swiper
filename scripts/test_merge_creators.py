import json
import unittest
from pathlib import Path

from enrich_creator_profiles import load_aliases
from merge_creators import apply

HERE = Path(__file__).resolve().parent


class MergeCreators(unittest.TestCase):
    def test_alias_of_catalogue_name_renames_record(self):
        aliases = {"TAUE": {"creator": "TAUVE", "evidence": "x"}}
        record = {"creator": "TAUE"}
        self.assertTrue(apply(record, aliases))
        self.assertEqual(record["creator"], "TAUVE")
        self.assertFalse(apply(record, aliases))
        other = {"creator": "Autre"}
        self.assertFalse(apply(other, aliases))
        self.assertEqual(other["creator"], "Autre")

    def test_no_absorbed_name_left_in_catalogue(self):
        aliases = load_aliases()
        names = set()
        for path in sorted((HERE.parent / "assets").glob("catalogue-[0-9][0-9].ndjson")):
            for line in path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    names.add(json.loads(line).get("creator"))
        for key in aliases:
            self.assertNotIn(key, names, key)


if __name__ == "__main__":
    unittest.main()
