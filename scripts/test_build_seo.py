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


if __name__ == "__main__":
    unittest.main()
