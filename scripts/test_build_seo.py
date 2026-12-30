import tempfile
import unittest
from pathlib import Path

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

    def test_check_detecte_pages_perimees_ou_en_trop(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "catalogue").mkdir()
            (root / "catalogue" / "index.html").write_text("ancien", encoding="utf-8")
            (root / "catalogue" / "vieux.html").write_text("orphelin", encoding="utf-8")
            files = {"catalogue/index.html": "neuf", "llms.txt": "contenu"}
            stale = build_seo.differences(files, root)
            self.assertIn("catalogue/index.html", stale)
            self.assertIn("llms.txt", stale)
            self.assertIn("catalogue/vieux.html", stale)
            (root / "catalogue" / "index.html").write_text("neuf", encoding="utf-8")
            (root / "catalogue" / "vieux.html").unlink()
            (root / "llms.txt").write_text("contenu", encoding="utf-8")
            self.assertEqual(build_seo.differences(files, root), [])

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
