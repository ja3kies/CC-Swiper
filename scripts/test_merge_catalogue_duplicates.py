import json
import unittest
from pathlib import Path

from merge_catalogue_duplicates import load_merges, merge_into

HERE = Path(__file__).resolve().parent


class CatalogueDuplicates(unittest.TestCase):
    def test_duplicate_config_is_valid_and_applied(self):
        merges = load_merges()
        self.assertTrue(merges)
        ids = set()
        for path in sorted((HERE.parent / "assets").glob("catalogue-[0-9][0-9].ndjson")):
            for line in path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    ids.add(json.loads(line)["id"])
        for remove_id, entry in merges.items():
            self.assertNotIn(remove_id, ids, remove_id)
            self.assertIn(entry["keep"], ids, remove_id)

    def test_merge_into_copies_preview_and_useful_links(self):
        keep = {"id": "k", "links": [{"kind": "cc-page", "url": "https://a.test/"}]}
        removed = {
            "id": "r",
            "previewUrl": "https://img.test/a.png",
            "previewAlt": "Aperçu",
            "previewCredit": "crypticsim",
            "links": [
                {"kind": "cc-page", "url": "https://b.test/"},
                {"kind": "creator-profile", "url": "https://p.test/"},
                {"kind": "creator-profile", "url": "https://p.test/"},
            ],
        }
        self.assertTrue(merge_into(keep, removed))
        self.assertEqual(keep["previewUrl"], "https://img.test/a.png")
        self.assertEqual(keep["previewAlt"], "Aperçu")
        self.assertEqual(keep["previewCredit"], "crypticsim")
        self.assertEqual([link["url"] for link in keep["links"]], ["https://a.test/", "https://p.test/"])
        self.assertFalse(merge_into(keep, removed))


if __name__ == "__main__":
    unittest.main()
