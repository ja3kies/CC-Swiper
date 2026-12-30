"""Tests du contrôle du site en ligne (scripts/check_live.py)."""
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

import check_live


def write_site(root: Path, sha: str = "a" * 64, cache: str = "oobega-v1") -> None:
    (root / "assets").mkdir(parents=True, exist_ok=True)
    (root / "assets" / "catalogue-manifest.json").write_text(
        json.dumps({"sha256": sha, "files": ["assets/catalogue-01.ndjson"], "count": 1}), encoding="utf-8")
    (root / "sw.js").write_text(f"const CACHE = '{cache}';\n", encoding="utf-8")


def fake_get(sha: str, cache: str):
    manifest = json.dumps({"sha256": sha, "files": ["assets/catalogue-01.ndjson"]}).encode()
    sw = f"const CACHE = '{cache}';".encode()
    return lambda url: manifest if url.endswith("catalogue-manifest.json") else sw


class CheckLiveTest(unittest.TestCase):
    def test_lit_le_cache_du_service_worker(self):
        self.assertEqual(check_live.sw_cache("const CACHE = 'oobega-v42';\nx"), "oobega-v42")
        self.assertEqual(check_live.sw_cache("pas de cache"), "")

    def test_ok_quand_les_deux_hebergeurs_servent_la_version_locale(self):
        with tempfile.TemporaryDirectory() as folder:
            write_site(Path(folder))
            with redirect_stdout(io.StringIO()) as out:
                code = check_live.check_once(Path(folder), hosts=(("Test", "https://exemple.test/"),), get=fake_get("a" * 64, "oobega-v1"))
        self.assertEqual(code, 0)
        self.assertIn("OK", out.getvalue())

    def test_en_retard_si_le_manifeste_ou_le_cache_differe(self):
        with tempfile.TemporaryDirectory() as folder:
            write_site(Path(folder))
            for get in (fake_get("b" * 64, "oobega-v1"), fake_get("a" * 64, "oobega-v2")):
                with redirect_stdout(io.StringIO()):
                    code = check_live.check_once(Path(folder), hosts=(("Test", "https://exemple.test/"),), get=get)
                self.assertEqual(code, 1)

    def test_injoignable(self):
        with tempfile.TemporaryDirectory() as folder:
            write_site(Path(folder))
            with redirect_stdout(io.StringIO()):
                code = check_live.check_once(Path(folder), hosts=(("Test", "https://exemple.test/"),), get=lambda url: None)
        self.assertEqual(code, 2)

    def test_un_hebergeur_injoignable_ne_passe_pas_en_silence(self):
        with tempfile.TemporaryDirectory() as folder:
            write_site(Path(folder))
            ok = fake_get("a" * 64, "oobega-v1")
            get = lambda url: ok(url) if "un.test" in url else None
            hosts = (("OK", "https://un.test/"), ("HS", "https://deux.test/"))
            with redirect_stdout(io.StringIO()) as out:
                code = check_live.check_once(Path(folder), hosts=hosts, get=get)
        self.assertEqual(code, 1)
        self.assertIn("injoignable", out.getvalue())

    def test_wait_reessaie_jusqu_a_la_bonne_version(self):
        answers = iter([1, 2, 0])
        slept, logs = [], []
        clock = {"t": 0.0}

        def sleep(seconds):
            slept.append(seconds)
            clock["t"] += seconds

        with redirect_stdout(io.StringIO()):
            code = check_live.wait_until(check=lambda: next(answers), seconds=60, interval=10,
                                         sleep=sleep, now=lambda: clock["t"], log=logs.append)
        self.assertEqual(code, 0)
        self.assertEqual(slept, [10, 10])
        self.assertEqual(len(logs), 2)

    def test_wait_abandonne_apres_le_delai(self):
        clock = {"t": 0.0}
        slept, logs = [], []

        def sleep(seconds):
            slept.append(seconds)
            clock["t"] += seconds

        with redirect_stdout(io.StringIO()):
            code = check_live.wait_until(check=lambda: 1, seconds=25, interval=10,
                                         sleep=sleep, now=lambda: clock["t"], log=logs.append)
        self.assertEqual(code, 1)
        self.assertEqual(slept, [10, 10, 10])
        self.assertIn("Toujours pas à jour", logs[-1])

    def test_usage(self):
        with redirect_stdout(io.StringIO()) as out:
            self.assertEqual(check_live.main(["--wait", "abc"]), 2)
            self.assertEqual(check_live.main(["--inconnu"]), 2)
        self.assertIn("Usage", out.getvalue())


if __name__ == "__main__":
    unittest.main()
