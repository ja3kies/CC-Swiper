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
        text = files[path]
        self.assertNotIn("<script>", text.replace('<script src="../assets/theme.js"></script>', ""))
        self.assertNotIn("<b>X</b>", text)
        self.assertNotIn("javascript:", text)
        self.assertIn("<title>&lt;b&gt;X&lt;/b&gt; — CC Sims 4 | Oobega</title>", text)
        self.assertIn(path, files["sitemap.xml"])

    def test_deux_langues_et_theme(self):
        files = build_seo.build([
            {"id": "a", "creator": "77SUSHI", "title": "S240 — Sweet Layered Hair", "category": "CAS", "subcategory": "Cheveux, pilosité & cils"},
            {"id": "b", "creator": "77SUSHI", "title": "Pièce sans type", "category": "À examiner"},
        ])
        fr_path = next(p for p in files if p.startswith("catalogue/") and p.endswith(".html") and "/en/" not in p and "index" not in p)
        en_path = next(p for p in files if p.startswith("catalogue/en/") and not p.endswith("index.html"))
        fr, en = files[fr_path], files[en_path]
        self.assertIn('<html lang="fr">', fr)
        self.assertIn('<html lang="en">', en)
        self.assertIn('<script src="../assets/theme.js"></script>', fr)
        self.assertIn('<script src="../../assets/theme.js"></script>', en)
        self.assertIn('<link rel="stylesheet" href="../../assets/styles.css">', en)
        for text in (fr, en):
            self.assertIn("script-src 'self'", text)
            self.assertIn('id="themeToggle"', text)
            self.assertIn('<link rel="alternate" hreflang="fr"', text)
            self.assertIn('<link rel="alternate" hreflang="en"', text)
        self.assertIn('lang="en">English</a>', fr)
        self.assertIn('lang="fr">Français</a>', en)
        self.assertIn('data-label-dark="Switch to dark theme"', en)
        self.assertIn("Hair, body hair &amp; lashes", en)
        self.assertNotIn("À examiner", fr)
        self.assertNotIn("À examiner", en)
        self.assertIn('href="en/' + fr_path.split("/")[1] + '"', fr)
        self.assertIn('<html lang="en">', files["catalogue/en/index.html"])
        self.assertIn("Sims 4 CC Creators", files["catalogue/en/index.html"])
        self.assertIn('href="../"', files["catalogue/en/index.html"])
        self.assertIn('hreflang="en" href="', files["sitemap.xml"])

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
        self.assertIn("1 234 items, 1 creators.", files["catalogue/en/index.html"])

    def test_title_case_short_texts(self):
        self.assertEqual(build_seo.title_case("Télécharger sur seoul-soul.com"), "Télécharger sur Seoul-Soul.Com")
        self.assertEqual(build_seo.title_case("Voir dans l’application"), "Voir dans L’application")
        self.assertEqual(build_seo.title_case("Filtres et tri"), "Filtres et Tri")
        self.assertEqual(build_seo.title_case("Ajouter au panier"), "Ajouter au Panier")
        self.assertEqual(build_seo.title_case("Sur la page"), "Sur La Page")
        self.assertEqual(build_seo.title_case("View in the app"), "View in The App")
        self.assertEqual(build_seo.title_case(build_seo.title_case("Voir dans l’application")), "Voir dans L’application")
        files = build_seo.build([{"id": "a", "creator": "77SUSHI", "title": "Pièce"}])
        creator_page = next(text for path, text in files.items()
                            if path.startswith("catalogue/") and not path.endswith("index.html"))
        self.assertIn(">Voir dans L’application</a>", creator_page)
        self.assertIn(">View in The App</a>", files[next(p for p in files if p.startswith("catalogue/en/") and not p.endswith("index.html"))])
        self.assertIn("Créateurs de CC Sims 4", files["catalogue/index.html"])


if __name__ == "__main__":
    unittest.main()
