import unittest

import build_seo


class Seo(unittest.TestCase):
    def test_escapes_and_links_only_http(self):
        files = build_seo.build([
            {"id": "a", "creator": "<b>X</b>", "title": "T<script>", "links": [{"url": "javascript:alert(1)", "kind": "cc-page"}]},
        ])
        path = next(p for p in files if p.startswith("catalogue/") and not p.endswith("index.html"))
        self.assertNotIn("<script>", files[path])
        self.assertNotIn("javascript:", files[path])
        self.assertIn(path, files["sitemap.xml"])

    def test_thousands_use_space(self):
        records = [{"id": f"{i:016x}", "creator": "Créateur", "title": f"Pièce {i}"} for i in range(1234)]
        files = build_seo.build(records)
        self.assertIn("1 234 pièces, 1 créateurs.", files["catalogue/index.html"])
        self.assertIn("1 234 CC Sims 4 classés", files["catalogue/index.html"])
        self.assertNotIn("1234", files["catalogue/index.html"])
        creator_page = next(text for path, text in files.items()
                            if path.startswith("catalogue/") and not path.endswith("index.html"))
        self.assertIn("1 234 CC Sims 4", creator_page)
        self.assertIn("<small>1 234</small>", files["catalogue/index.html"])


if __name__ == "__main__":
    unittest.main()
