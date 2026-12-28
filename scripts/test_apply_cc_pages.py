import unittest

from apply_cc_pages import apply

ENTRIES = [{"creator": "GegeSims", "piece": "Rosa", "url": "https://example.test/rosa"}]


def record(title, creator="GegeSims"):
    return {"title": title, "creator": creator, "links": []}


class ApplyCcPages(unittest.TestCase):
    def test_variants_get_the_link_once(self):
        fiche = record("Rosa Hair V2 (NS)")
        self.assertTrue(apply(fiche, ENTRIES))
        self.assertFalse(apply(fiche, ENTRIES))
        self.assertEqual(len(fiche["links"]), 1)

    def test_other_piece_creator_or_accessory_is_left_alone(self):
        for fiche in (record("Rosalia Hair"), record("Rosa Hair", "MB"), record("Rosa V2 Scrunchie Overlay")):
            self.assertFalse(apply(fiche, ENTRIES), fiche["title"])


if __name__ == "__main__":
    unittest.main()
