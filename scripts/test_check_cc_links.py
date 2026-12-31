import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from check_cc_links import catalogue_links, check_url, classify, load_previous, save_report, summarize


class LinkHandler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        if self.path == "/head-refused":
            self.send_response(405)
        elif self.path == "/gone":
            self.send_response(410)
        elif self.path == "/blocked":
            self.send_response(403)
        elif self.path == "/redirect":
            self.send_response(302)
            self.send_header("Location", "/ok")
        else:
            self.send_response(200)
        self.end_headers()

    def do_GET(self):
        self.send_response(403 if self.path == "/blocked" else 200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *_args):
        pass


class CheckCCLinksTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = HTTPServer(("127.0.0.1", 0), LinkHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()

    def test_head_then_get_when_head_is_refused(self):
        result = check_url(self.base + "/head-refused", timeout=2)
        self.assertEqual(result["method"], "GET")
        self.assertEqual(result["status"], 200)
        self.assertEqual(result["classification"], "ok")

    def test_redirect_is_not_dead(self):
        result = check_url(self.base + "/redirect", timeout=2)
        self.assertEqual(result["status"], 302)
        self.assertEqual(result["location"], "/ok")
        self.assertEqual(result["classification"], "redirect")

    def test_blocked_and_gone_have_different_classifications(self):
        self.assertEqual(check_url(self.base + "/blocked", timeout=2)["classification"], "blocked")
        self.assertEqual(check_url(self.base + "/gone", timeout=2)["classification"], "dead")
        self.assertEqual(classify(503), "error")

    def test_catalogue_filters_link_kinds_and_report_is_resumable(self):
        with tempfile.TemporaryDirectory() as directory:
            assets = Path(directory)
            (assets / "catalogue-01.ndjson").write_text(
                json.dumps({"id": "one", "links": [
                    {"kind": "cc-page", "url": "https://example.test/cc"},
                    {"kind": "creator-profile", "url": "https://example.test/profile"},
                    {"kind": "collection", "url": "https://example.test/list"},
                ]}) + "\n", encoding="utf-8")
            links = catalogue_links(assets)
            self.assertEqual([link["kind"] for link in links], ["cc-page", "creator-profile"])
            path = assets / "report.json"
            results = {links[0]["url"]: check_url(self.base + "/ok", timeout=2)}
            save_report(path, results, links)
            previous = load_previous(path)
            self.assertIn(links[0]["url"], previous)
            self.assertNotIn(links[1]["url"], previous)
            self.assertEqual(summarize(json.loads(path.read_text())["links"])["urls_tested"], 1)


if __name__ == "__main__":
    unittest.main()
