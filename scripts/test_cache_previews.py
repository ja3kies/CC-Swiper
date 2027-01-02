#!/usr/bin/env python3
"""Tests for scripts/cache_previews.py (fixtures only, no network).

Run: cd scripts && python3 -m unittest test_cache_previews -v
Pillow-dependent tests are skipped when Pillow is absent.
"""
from __future__ import annotations

import io
import json
import tempfile
import unittest
from pathlib import Path

import cache_previews as cp

try:
    from PIL import Image
    HAVE_PIL = True
except ImportError:  # --check and selection tests still run without Pillow
    HAVE_PIL = False

IMG_A = "https://img.example/a.jpg"
IMG_B = "https://img.example/b.png"
IMG_INDEX = "https://img.example/index.jpg"
IMG_SKIP = "https://img.example/low.jpg"


def write_assets(folder: Path, rows, index_rows):
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "catalogue-01.ndjson").write_text("".join(json.dumps(r) + "\n" for r in rows), encoding="utf-8")
    (folder / "preview-index.ndjson").write_text("".join(json.dumps(r) + "\n" for r in index_rows), encoding="utf-8")


class FakeResponse:
    def __init__(self, body=b"", ctype="image/jpeg", url=IMG_A, length=None):
        self.body = body
        self.url = url
        self.headers = {"Content-Type": ctype}
        if length is not None:
            self.headers["Content-Length"] = length
        self.closed = False

    def geturl(self):
        return self.url

    def read(self, n=-1):
        return self.body if n < 0 else self.body[:n]

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.closed = True


def jpeg_bytes(width=2000, height=1000, color=(200, 80, 40)):
    img = Image.new("RGB", (width, height), color)
    out = io.BytesIO()
    img.save(out, "JPEG", quality=90)
    return out.getvalue()


def fake_fetch(url):
    return jpeg_bytes()


class SelectionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.assets = self.root / "assets"
        write_assets(self.assets, [
            {"id": "1", "previewUrl": IMG_A},
            {"id": "2", "previewUrl": IMG_A},
            {"id": "3", "previewUrl": IMG_B},
            {"id": "4", "previewUrl": None},
            {"id": "5", "previewUrl": "http://img.example/insecure.jpg"},
            {"id": "6", "previewUrl": "https://user:pass@img.example/secret.jpg"},
            {"id": "7", "previewUrl": "https://static.wixstatic.com/media/abc~mv2.png"},
        ], [
            {"itemId": "7", "confidence": "high", "review": "confirmed", "imageUrl": IMG_INDEX},
            {"itemId": "8", "confidence": "high", "review": "accepted", "finalImage": IMG_INDEX},
            {"itemId": "9", "confidence": "high", "review": "needs-review", "imageUrl": IMG_SKIP},
            {"itemId": "10", "confidence": "low", "review": "confirmed", "imageUrl": IMG_SKIP},
            {"itemId": "11", "confidence": None, "review": "none", "imageUrl": IMG_SKIP},
        ])

    def tearDown(self):
        self.tmp.cleanup()

    def test_wanted_urls_keeps_displayed_https_images_only(self):
        self.assertEqual(cp.wanted_urls(self.assets), [IMG_A, IMG_B, IMG_INDEX])

    def test_local_path_is_stable_webp_name(self):
        first = cp.local_path(IMG_A)
        self.assertRegex(first, r"^assets/previews/[0-9a-f]{16}\.webp$")
        self.assertEqual(first, cp.local_path(IMG_A))
        self.assertNotEqual(first, cp.local_path(IMG_B))

    def test_forbidden_domain_is_filtered_from_wanted(self):
        # A URL from a forbidden domain must not appear in wanted_urls.
        forbidden = "https://img.sims4mods.cc/items/123/ai_render.jpg"
        assets = self.assets
        # Add a catalogue record pointing to the forbidden URL
        (assets / "catalogue-02.ndjson").write_text(
            json.dumps({"id": "99", "previewUrl": forbidden}) + "\n", encoding="utf-8"
        )
        self.assertNotIn(forbidden, cp.wanted_urls(assets))

    def test_check_reports_forbidden_domain(self):
        # An entry whose URL is from a forbidden domain must be reported.
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as tmp:
            assets = Path(tmp) / "assets"
            write_assets(assets, [{"id": "1", "previewUrl": IMG_A}], [])
            forbidden = "https://img.sims4mods.cc/items/1/ai_render.jpg"
            (assets / cp.MAP_NAME).write_text(
                json.dumps({forbidden: "assets/previews/0123456789abcdef.webp"}),
                encoding="utf-8",
            )
            (assets / "previews").mkdir(parents=True, exist_ok=True)
            (assets / "previews" / "0123456789abcdef.webp").write_bytes(b"x")
            problems = cp.check(assets)
        self.assertTrue(
            any("domaine refusé" in p for p in problems), problems
        )


class BudgetTests(unittest.TestCase):
    def test_failure_budget(self):
        self.assertFalse(cp.failures_over_budget({"fetched": 20, "failed": []}))
        self.assertFalse(cp.failures_over_budget({"fetched": 20, "failed": [("u", "e")]}))
        self.assertTrue(cp.failures_over_budget({"fetched": 0, "failed": [("u", "e")]}))
        self.assertTrue(cp.failures_over_budget({"fetched": 10, "failed": [("u", "e")] * 6}))

    def test_non_webp_file_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            assets = Path(tmp) / "assets"
            write_assets(assets, [{"id": "1", "previewUrl": IMG_A}], [])
            folder = assets / "previews"
            folder.mkdir(parents=True)
            rel = "assets/previews/0123456789abcdef.webp"
            (assets / "previews" / "0123456789abcdef.webp").write_text("pas une image", encoding="utf-8")
            (assets / cp.MAP_NAME).write_text(json.dumps({IMG_A: rel}), encoding="utf-8")
            problems = cp.check(assets)
        self.assertTrue(any("WebP invalide" in problem for problem in problems), problems)


class FetchTests(unittest.TestCase):
    def test_accepts_image(self):
        self.assertEqual(cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b"abc")), b"abc")

    def test_refuses_non_image_type(self):
        with self.assertRaises(ValueError):
            cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b"<html>", ctype="text/html"))

    def test_refuses_http_final_url(self):
        with self.assertRaises(ValueError):
            cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b"abc", url="http://img.example/a.jpg"))

    def test_refuses_too_large(self):
        with self.assertRaises(ValueError):
            cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b"x" * 10), max_bytes=5)
        with self.assertRaises(ValueError):
            cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b"x", length="999"), max_bytes=5)

    def test_refuses_empty(self):
        with self.assertRaises(ValueError):
            cp.fetch(IMG_A, opener=lambda req, timeout: FakeResponse(b""))

    def test_sends_user_agent(self):
        seen = {}

        def opener(req, timeout):
            seen["ua"] = req.headers.get("User-agent")
            return FakeResponse(b"abc")

        cp.fetch(IMG_A, opener=opener)
        self.assertIn("OobegaPreviewCache", seen["ua"])


@unittest.skipUnless(HAVE_PIL, "Pillow absent")
class WebpTests(unittest.TestCase):
    def test_resizes_and_encodes_webp(self):
        data = cp.to_webp(jpeg_bytes(2000, 1000))
        self.assertLessEqual(len(data), cp.MAX_FILE_BYTES)
        with Image.open(io.BytesIO(data)) as img:
            self.assertEqual(img.format, "WEBP")
            self.assertEqual(img.size, (640, 320))

    def test_never_upscales(self):
        data = cp.to_webp(jpeg_bytes(120, 80))
        with Image.open(io.BytesIO(data)) as img:
            self.assertEqual(img.size, (120, 80))

    def test_garbage_raises(self):
        with self.assertRaises(Exception):
            cp.to_webp(b"not an image")


@unittest.skipUnless(HAVE_PIL, "Pillow absent")
class BuildTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.assets = Path(self.tmp.name) / "assets"
        write_assets(self.assets, [{"id": "1", "previewUrl": IMG_A}, {"id": "2", "previewUrl": IMG_B}],
                     [{"itemId": "3", "confidence": "high", "review": "confirmed", "imageUrl": IMG_INDEX}])
        self.calls = []
        self.failing = set()

        def fetcher(url):
            self.calls.append(url)
            if url in self.failing:
                raise OSError("boom")
            return jpeg_bytes(800, 600)

        self.fetcher = fetcher
        self.log = []

    def tearDown(self):
        self.tmp.cleanup()

    def build(self, **kw):
        return cp.build(assets=self.assets, log=self.log.append, fetcher=self.fetcher, **kw)

    def test_build_writes_map_and_webp_files(self):
        summary = self.build()
        self.assertEqual(summary["fetched"], 3)
        self.assertEqual(summary["failed"], [])
        table = json.loads((self.assets / cp.MAP_NAME).read_text(encoding="utf-8"))
        self.assertEqual(set(table), {IMG_A, IMG_B, IMG_INDEX})
        for rel in table.values():
            self.assertRegex(rel, r"^assets/previews/[0-9a-f]{16}\.webp$")
            self.assertTrue((self.assets / "previews" / Path(rel).name).is_file())
        self.assertEqual(cp.check(self.assets), [])

    def test_second_run_skips_cached_images(self):
        self.build()
        self.calls.clear()
        summary = self.build()
        self.assertEqual(self.calls, [])
        self.assertEqual(summary["cached"], 3)
        self.assertEqual(summary["fetched"], 0)

    def test_failed_image_stays_remote_and_is_retried(self):
        self.failing.add(IMG_B)
        summary = self.build()
        self.assertEqual(summary["fetched"], 2)
        self.assertEqual([u for u, _ in summary["failed"]], [IMG_B])
        table = json.loads((self.assets / cp.MAP_NAME).read_text(encoding="utf-8"))
        self.assertNotIn(IMG_B, table)
        self.assertEqual(cp.check(self.assets), [])
        self.calls.clear()
        self.failing.clear()
        summary = self.build()
        self.assertEqual(self.calls, [IMG_B])
        self.assertEqual(summary["fetched"], 1)

    def test_cached_image_is_kept_when_source_fails(self):
        self.build()
        self.calls.clear()
        self.failing.add(IMG_A)
        summary = self.build(force=True)
        table = json.loads((self.assets / cp.MAP_NAME).read_text(encoding="utf-8"))
        self.assertIn(IMG_A, table)
        self.assertEqual([u for u, _ in summary["failed"]], [IMG_A])
        self.assertEqual(summary["cached"], 3)

    def test_force_reloads_everything(self):
        self.build()
        self.calls.clear()
        self.build(force=True)
        self.assertEqual(sorted(self.calls), sorted([IMG_A, IMG_B, IMG_INDEX]))

    def test_prunes_orphan_files_and_stale_entries(self):
        self.build()
        orphan = self.assets / "previews" / "0000000000000000.webp"
        orphan.write_bytes(b"x")
        self.assertTrue(any("non référencé" in p for p in cp.check(self.assets)))
        self.build()
        self.assertFalse(orphan.exists())
        table = json.loads((self.assets / cp.MAP_NAME).read_text(encoding="utf-8"))
        table["https://img.example/gone.jpg"] = table[IMG_A]
        (self.assets / cp.MAP_NAME).write_text(json.dumps(table), encoding="utf-8")
        self.assertTrue(any("sans image affichée" in p for p in cp.check(self.assets)))
        self.build()
        table = json.loads((self.assets / cp.MAP_NAME).read_text(encoding="utf-8"))
        self.assertNotIn("https://img.example/gone.jpg", table)

    def test_dry_run_writes_nothing(self):
        summary = self.build(dry_run=True)
        self.assertEqual(summary["total"], 3)
        self.assertEqual(self.calls, [])
        self.assertFalse((self.assets / cp.MAP_NAME).exists())


class CheckTests(unittest.TestCase):
    def test_missing_map_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            assets = Path(tmp) / "assets"
            write_assets(assets, [{"id": "1", "previewUrl": IMG_A}], [])
            problems = cp.check(assets)
            self.assertTrue(problems and "absent" in problems[0])

    def test_bad_paths_and_missing_files_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            assets = Path(tmp) / "assets"
            write_assets(assets, [{"id": "1", "previewUrl": IMG_A}], [])
            (assets / cp.MAP_NAME).write_text(json.dumps({
                IMG_A: "https://evil.example/x.webp",
                "http://img.example/b.jpg": "assets/previews/0123456789abcdef.webp",
            }), encoding="utf-8")
            problems = cp.check(assets)
            self.assertTrue(any("chemin inattendu" in p for p in problems))
            self.assertTrue(any("adresse refusée" in p for p in problems))
            self.assertTrue(any("fichier absent" in p for p in problems))


if __name__ == "__main__":
    unittest.main(verbosity=2)
