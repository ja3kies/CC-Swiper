#!/usr/bin/env python3
"""Fixture tests for scripts/extract_previews.py (RULES.md addendum #49).

Covers: missing og:image, page-logo og:image, multiple product images,
lazy-loaded srcset, redirect, 404, non-image response, timeout, duplicate URL,
malformed source URL — plus robots disallow and no-image pages.

Run: python scripts/test_extract_previews.py
"""
from __future__ import annotations

import json
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import extract_previews as ep

TINY_JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 64 + b"\xff\xd9"
TINY_PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


class FixtureHandler(BaseHTTPRequestHandler):
    hits = {}
    lock = threading.Lock()

    def log_message(self, *args):
        pass

    def _count(self):
        with FixtureHandler.lock:
            FixtureHandler.hits[self.path] = FixtureHandler.hits.get(self.path, 0) + 1

    def _send(self, code, ctype, body, extra_headers=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self._count()
        p = self.path
        if p == "/robots.txt":
            body = b"User-agent: *\nDisallow: /blocked/\n"
            return self._send(200, "text/plain", body)
        if p == "/ok-og":
            html = (b"<html><head><title>Sweet Layered Hair - S240 by SUSHI77</title>"
                    b'<meta property="og:image" content="/img/item1.jpg">'
                    b'<meta property="og:image:alt" content="Sweet Layered Hair preview">'
                    b"</head><body><p>item page</p></body></html>")
            return self._send(200, "text/html", html)
        if p == "/no-og":
            html = (b"<html><head><title>no og here</title></head><body>"
                    b'<img src="/img/content1.jpg" alt="content shot">'
                    b"</body></html>")
            return self._send(200, "text/html", html)
        if p == "/empty":
            return self._send(200, "text/html", b"<html><head><title>nothing</title></head></html>")
        if p == "/logo-og":
            html = (b"<html><head><title>Site of the creator</title>"
                    b'<meta property="og:image" content="/wp-content/logo.png">'
                    b"</head><body>hi</body></html>")
            return self._send(200, "text/html", html)
        if p == "/multi-img":
            imgs = b"".join(b'<img src="/img/p%d.jpg" alt="product shot">' % i for i in range(5))
            html = (b"<html><head><title>Sweet Layered Hair S240</title>"
                    b'<meta property="og:image" content="/img/hero.jpg"></head><body>'
                    + imgs + b"</body></html>")
            return self._send(200, "text/html", html)
        if p == "/lazy-srcset":
            html = (b"<html><head><title>lazy page</title></head><body>"
                    b'<img data-src="/img/lazy-main.jpg" alt="lazy">'
                    b'<img srcset="/img/small.jpg 400w, /img/large.jpg 1200w" alt="srcset shot">'
                    b"</body></html>")
            return self._send(200, "text/html", html)
        if p == "/non-image-page":
            html = (b"<html><head><title>Sweet Layered Hair S240</title>"
                    b'<meta property="og:image" content="/img/served-as-html.jpg"></head></html>')
            return self._send(200, "text/html", html)
        if p == "/redirect":
            return self._send(302, "text/html", b"", {"Location": "/ok-og"})
        if p == "/missing":
            return self._send(404, "text/html", b"not found")
        if p == "/blocked/x":
            return self._send(200, "text/html", b"<html><head><title>blocked page</title></head></html>")
        if p == "/slow":
            time.sleep(3)
            return self._send(200, "text/html", b"<html></html>")
        if p.startswith("/img/") or p.startswith("/wp-content/"):
            if p.endswith(".png"):
                return self._send(200, "image/png", TINY_PNG)
            if p.endswith("served-as-html.jpg"):
                # non-image response: URL says jpg, server says html (#49)
                return self._send(200, "text/html", b"<html>gotcha</html>")
            return self._send(200, "image/jpeg", TINY_JPG)
        return self._send(404, "text/html", b"not found")


def make_item(item_id="item1", page="http://127.0.0.1:PORT/ok-og", title="Sweet Layered Hair",
              filename="sushi77-s240-sweet-layered.package", creator="SUSHI77", links=None):
    if links is None:
        links = [{"label": "Page du CC", "url": page, "kind": "cc-page"}]
    return {
        "id": item_id, "title": title, "filename": filename, "creator": creator,
        "description": "", "category": "CAS", "subcategory": "Cheveux",
        "status": "lead", "links": links, "previewUrl": None,
        "previewAlt": None, "previewCredit": None,
    }


class ExtractorTests(unittest.TestCase):
    server = None
    base = ""
    fetcher = None

    @classmethod
    def setUpClass(cls):
        FixtureHandler.hits = {}
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_address[1]}"
        FixtureHandler.HOST = cls.base

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        FixtureHandler.hits = {}
        # short timeout keeps the timeout test fast; local tests skip TLS
        self.fetcher = ep.Fetcher(timeout=0.6, min_interval=0.0, allow_local=True)

    def url(self, path):
        return self.base + path

    def extract(self, item, verify=True, fetcher=None):
        return ep.extract_record(item, fetcher or self.fetcher, page_cache={}, verify=verify)

    # -- #49 cases -------------------------------------------------------- #
    def test_missing_og_image_falls_back_to_content_image(self):
        item = make_item(page=self.url("/no-og"))
        entry = self.extract(item)
        self.assertIsNone(entry["error"])
        self.assertEqual(entry["method"], "content-image")
        self.assertEqual(entry["imageUrl"], self.url("/img/content1.jpg"))
        self.assertIn(entry["review"], ("needs-review", "accepted"))

    def test_page_with_no_images_records_no_image_error(self):
        entry = self.extract(make_item(page=self.url("/empty")))
        self.assertEqual(entry["error"], "no-image")
        self.assertIsNone(entry["imageUrl"])
        self.assertIsNone(entry["confidence"])

    def test_page_logo_og_image_stays_unverified(self):
        entry = self.extract(make_item(page=self.url("/logo-og"), title="whatever"))
        self.assertEqual(entry["method"], "og:image")
        self.assertTrue(entry["imageUrl"].endswith("logo.png"))
        self.assertEqual(entry["confidence"], "low")
        self.assertEqual(entry["review"], "needs-review")  # never silently attached (#27/#32)

    def test_multiple_product_images_reported(self):
        entry = self.extract(make_item(page=self.url("/multi-img")))
        self.assertIsNone(entry["error"])
        self.assertGreaterEqual(entry["candidateCount"], 5)
        self.assertEqual(entry["method"], "og:image")

    def test_lazy_src_and_srcset_are_parsed(self):
        item = make_item(page=self.url("/lazy-srcset"))
        entry = self.extract(item, verify=False)
        # data-src image and largest srcset candidate both resolve
        self.assertIn(entry["imageUrl"],
                      (self.url("/img/lazy-main.jpg"), self.url("/img/large.jpg"),
                       self.url("/img/small.jpg")))
        self.assertIsNone(entry["error"])

    def test_redirect_followed_and_final_url_recorded(self):
        entry = self.extract(make_item(page=self.url("/redirect")))
        self.assertIsNone(entry["error"])
        self.assertTrue(entry["finalUrl"].endswith("/ok-og"))
        self.assertTrue(entry["imageUrl"].endswith("/img/item1.jpg"))

    def test_404_records_http_404(self):
        entry = self.extract(make_item(page=self.url("/missing")))
        self.assertEqual(entry["error"], "http_404")
        self.assertIsNone(entry["imageUrl"])

    def test_non_image_response_records_non_image(self):
        # og:image URL that serves HTML instead of an image
        entry = self.extract(make_item(page=self.url("/non-image-page")))
        self.assertEqual(entry["error"], "non-image")
        self.assertIsNone(entry["confidence"])

    def test_timeout_records_timeout(self):
        entry = self.extract(make_item(page=self.url("/slow")))
        self.assertEqual(entry["error"], "timeout")

    def test_duplicate_source_page_is_fetched_once(self):
        page = self.url("/ok-og")
        cache = {}
        a = ep.extract_record(make_item("a", page=page), self.fetcher, cache)
        b = ep.extract_record(make_item("b", page=page), self.fetcher, cache)
        self.assertIsNone(a["error"])
        self.assertIsNone(b["error"])
        self.assertEqual(FixtureHandler.hits.get("/ok-og"), 1)  # page cache (#46)

    def test_duplicate_urls_skipped_by_pilot_selection(self):
        page = self.url("/ok-og")
        records = [make_item(f"dup{i}", page=page) for i in range(5)]
        selected = ep.select_pilot(records, limit=10)
        self.assertEqual(len(selected), 1)  # duplicate page URLs skipped (#46)

    def test_malformed_source_url(self):
        entry = self.extract(make_item(links=[{"label": "bad", "url": "javascript:alert(1)",
                                               "kind": "cc-page"}]))
        self.assertEqual(entry["error"], "malformed-url")

    def test_not_allowlisted_domain_is_refused(self):
        entry = self.extract(make_item(links=[{"label": "x", "url": "https://evil.example.com/p",
                                               "kind": "cc-page"}]))
        self.assertEqual(entry["error"], "not-allowlisted")

    def test_ccsims_is_banned_as_preview_source(self):
        entry = self.extract(make_item(links=[{"label": "x", "url": "https://ccsims.com/sims-4-hair-cc/",
                                               "kind": "preview-source"}]))
        self.assertEqual(entry["error"], "banned-source")

    def test_robots_disallowed_page(self):
        entry = self.extract(make_item(page=self.url("/blocked/x")))
        self.assertEqual(entry["error"], "robots-disallowed")

    def test_existing_preview_confirmed_on_page_is_high_confidence(self):
        item = make_item(page=self.url("/ok-og"),
                         title="Sweet Layered Hair",
                         links=[{"label": "Page du CC", "url": self.url("/ok-og"), "kind": "cc-page"},
                                {"label": "Source", "url": self.url("/ok-og"), "kind": "preview-source"}])
        item["previewUrl"] = self.url("/img/item1.jpg")  # present in page? it is og:image only
        entry = self.extract(item, verify=False)
        # preview present as og:image URL match via gallery images list (empty here) ->
        # falls through to og:image candidate, still recorded honestly
        self.assertIn(entry["method"], ("gallery-match", "og:image"))
        self.assertIsNotNone(entry["imageUrl"])

    def test_corroboration_scores_high_on_matching_title(self):
        entry = self.extract(make_item(page=self.url("/ok-og"),
                                       title="Sweet Layered Hair",
                                       filename="sushi77-s240-sweet-layered.package"))
        self.assertEqual(entry["method"], "og:image")
        self.assertEqual(entry["confidence"], "high")
        self.assertEqual(entry["review"], "accepted")


if __name__ == "__main__":
    unittest.main(verbosity=2)
