import unittest

import refresh_from_pages as r


def record(i, title, url, creator="simsmaker"):
    return {"id": i, "title": title, "creator": creator, "links": [
        {"kind": "cc-page", "url": url}, {"kind": "creator-profile", "url": "https://demo.tumblr.com/"}]}


class Refresh(unittest.TestCase):
    def test_applies_respellings_and_lists_the_rest(self):
        records = [record("1", "AdelaHair", "a"), record("2", "Luna Hair", "b"),
                   record("3", "Set Top", "lot"), record("4", "Set Skirt", "lot")]
        pages = {"a": r.clean_title("[X] Adela Hair | Patreon"), "b": "Winter news", "lot": "Big set"}
        result, review = r.refresh(records, {}, pages.get, lambda blog: "SimsMaker")
        self.assertEqual(result, {"creators": {"simsmaker": "SimsMaker"}, "titles": {"1": "Adela Hair"}})
        self.assertEqual(len(review), 1)

    def test_never_changes_the_version_number(self):
        self.assertFalse(r.same_cc("Luna Hair V2", "Luna Hair V3"))
