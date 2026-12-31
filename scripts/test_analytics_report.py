"""Tests de scripts/analytics_report.py (faux répondeur, sans réseau)."""
import io
import json
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest.mock import patch

import analytics_report as report


class FakeResponse:
    def __init__(self, payload):
        self.body = json.dumps(payload).encode("utf-8")

    def read(self):
        return self.body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


class AnalyticsReportTest(unittest.TestCase):
    def test_sql_bornee_et_dataset(self):
        sql = report.build_sql(500)
        self.assertIn("oobega_events", sql)
        self.assertIn("INTERVAL '90' DAY", sql)
        self.assertIn("blob3 AS lang", sql)
        self.assertIn("GROUP BY event, route, lang", sql)

    def test_lit_les_lignes_et_trie(self):
        seen = {}

        def opener(request, timeout):
            seen["url"] = request.full_url
            seen["auth"] = request.headers.get("Authorization")
            seen["data"] = request.data.decode("utf-8")
            return FakeResponse({"data": [
                {"event": "page_view", "route": "boutique", "lang": "ru", "hits": "12.0"},
                {"event": "search", "route": "boutique", "lang": "fr", "hits": 3},
            ], "meta": []})

        rows = report.query(7, account="acc", token="tok", opener=opener)
        self.assertEqual(rows, [
            {"event": "page_view", "route": "boutique", "lang": "ru", "hits": 12},
            {"event": "search", "route": "boutique", "lang": "fr", "hits": 3},
        ])
        self.assertIn("/accounts/acc/analytics_engine/sql", seen["url"])
        self.assertEqual(seen["auth"], "Bearer tok")
        self.assertIn("INTERVAL '7' DAY", seen["data"])

    def test_erreurs_api_et_jeton_absent(self):
        with self.assertRaises(ValueError):
            report.query(7, account="", token="")
        with self.assertRaises(ValueError):
            report.query(7, account="acc", token="tok", opener=lambda request, timeout: FakeResponse({"errors": [{"message": "auth"}]}))
        with self.assertRaises(ValueError):
            report.query(7, account="acc", token="tok", opener=lambda request, timeout: FakeResponse({"result": []}))

    def test_markdown_et_sortie(self):
        rows = [{"event": "page_view", "route": "vault", "lang": "ko", "hits": 5}]
        text = report.markdown(rows, 7)
        self.assertIn("| page_view | vault | ko | 5 |", text)
        self.assertIn("sans cookie", text)
        self.assertIn("Aucun événement", report.markdown([], 7))
        with patch.dict("os.environ", {}, clear=True), redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            self.assertEqual(report.main([]), 1)
        buffer = io.StringIO()
        with patch.object(report, "query", return_value=rows), redirect_stdout(buffer):
            self.assertEqual(report.main(["--days", "7", "--markdown"]), 0)
        self.assertIn("| page_view | vault | ko | 5 |", buffer.getvalue())


if __name__ == "__main__":
    unittest.main()
