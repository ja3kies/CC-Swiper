import json
import unittest
from pathlib import Path

from apply_cc_pages import apply, same_creator
from enrich_creator_profiles import load_aliases, resolve_profiles

HERE = Path(__file__).resolve().parent


class CreatorAliases(unittest.TestCase):
    def test_alias_file_is_valid(self):
        data = json.loads((HERE / "creator-aliases.json").read_text(encoding="utf-8"))
        aliases = data.get("aliases") or {}
        self.assertTrue(aliases)
        for key, entry in aliases.items():
            self.assertTrue(key.strip())
            self.assertTrue(str(entry.get("creator") or "").strip(), key)
            self.assertNotEqual(key, entry["creator"], key)
            self.assertTrue(str(entry.get("evidence") or "").strip(), key)
        # Les clés et les cibles ne se croisent pas (pas de chaîne d'alias).
        for key, entry in aliases.items():
            self.assertNotIn(entry["creator"], aliases)

    def test_resolve_profiles_merges_alias_and_ignores_empty(self):
        profiles = {
            "magic-bot": [{"url": "https://www.tumblr.com/magic-bot", "kind": "creator-profile", "label": "Profil"}],
            "MB": [{"url": "https://www.tumblr.com/magic-bot", "kind": "creator-profile", "label": "Profil"}],
            "Autre": [{"url": "https://autre.test/", "kind": "creator-profile", "label": "Profil"}],
        }
        merged = resolve_profiles(profiles, {"magic-bot": {"creator": "MB"}})
        self.assertEqual([link["url"] for link in merged["MB"]], ["https://www.tumblr.com/magic-bot"])
        self.assertNotIn("magic-bot", merged)
        self.assertIn("Autre", merged)

    def test_all_alias_targets_exist_in_catalogue(self):
        aliases = load_aliases()
        names = set()
        for path in sorted((HERE.parent / "assets").glob("catalogue-[0-9][0-9].ndjson")):
            for line in path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    names.add(json.loads(line).get("creator"))
        for key, entry in aliases.items():
            self.assertIn(entry["creator"], names, key)

    def test_same_creator_accepts_alias_on_either_side(self):
        aliases = {"FenixFoxSims": {"creator": "FenixFox"}}
        self.assertTrue(same_creator("FenixFox", "FenixFoxSims", aliases))
        self.assertTrue(same_creator("FenixFoxSims", "FenixFox", aliases))
        self.assertFalse(same_creator("FenixFox", "Autre", aliases))

    def test_apply_cc_pages_accepts_alias_creator(self):
        entries = [{"creator": "MB", "piece": "Rosa", "url": "https://example.test/rosa"}]
        record = {"creator": "magic-bot", "title": "Rosa Hair", "links": []}
        self.assertFalse(apply(record, entries))
        self.assertTrue(apply(record, entries, {"magic-bot": {"creator": "MB"}}))
        self.assertEqual(record["links"][0]["url"], "https://example.test/rosa")


if __name__ == "__main__":
    unittest.main()
