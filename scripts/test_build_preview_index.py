"""Tests for the offline preview-index builder."""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from build_preview_index import build_records, checked_https_url, render_records


def row(item_id: str = "item-1", **overrides) -> dict:
    value = {
        "id": item_id,
        "filename": f"{item_id}.package",
        "previewUrl": "https://ccsims.com/example/item.webp",
        "previewAlt": "Aperçu de l'objet",
        "previewCredit": "CC Sims — aperçu en jeu",
        "links": [
            {"label": "Page du CC", "url": "https://example.com/item", "kind": "cc-page"},
            {"label": "Source de l'aperçu", "url": "https://example.com/source", "kind": "preview-source"},
        ],
    }
    value.update(overrides)
    return value


class PreviewIndexTests(unittest.TestCase):
    def make_assets(self, rows: list[dict]) -> Path:
        root = Path(self.temp.name)
        assets = root / "assets"
        assets.mkdir()
        (assets / "catalogue-01.ndjson").write_text(
            "".join(json.dumps(item, ensure_ascii=False) + "\n" for item in rows),
            encoding="utf-8",
        )
        for index in range(2, 7):
            (assets / f"catalogue-{index:02d}.ndjson").write_text("", encoding="utf-8")
        return assets

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()

    def tearDown(self) -> None:
        self.temp.cleanup()

    def test_builds_existing_reference_with_preview_source_preferred(self) -> None:
        records = build_records(self.make_assets([row()]))
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["sourcePageUrl"], "https://example.com/source")
        self.assertEqual(records[0]["imageDomain"], "ccsims.com")
        self.assertEqual(records[0]["confidence"], "unverified-existing-reference")
        self.assertEqual(records[0]["reviewStatus"], "not-rechecked")
        self.assertIsNone(records[0]["checkedAt"])

    def test_falls_back_to_cc_page_when_preview_source_is_absent(self) -> None:
        item = row(links=[{"label": "Page du CC", "url": "https://example.com/item", "kind": "cc-page"}])
        record = build_records(self.make_assets([item]))[0]
        self.assertEqual(record["sourcePageUrl"], "https://example.com/item")

    def test_skips_rows_without_preview(self) -> None:
        item = row(previewUrl=None, previewAlt=None, previewCredit=None, links=[])
        self.assertEqual(build_records(self.make_assets([item])), [])

    def test_rejects_non_https_image_url(self) -> None:
        with self.assertRaisesRegex(ValueError, "HTTPS"):
            build_records(self.make_assets([row(previewUrl="http://ccsims.com/image.webp")]))

    def test_rejects_unapproved_image_host(self) -> None:
        with self.assertRaisesRegex(ValueError, "not allowlisted"):
            build_records(self.make_assets([row(previewUrl="https://evil.example/image.webp")]))

    def test_rejects_url_credentials(self) -> None:
        with self.assertRaisesRegex(ValueError, "credentials"):
            checked_https_url("https://user:pass@ccsims.com/image.webp", media=True)

    def test_rejects_nonstandard_port(self) -> None:
        with self.assertRaisesRegex(ValueError, "ports"):
            checked_https_url("https://ccsims.com:8443/image.webp", media=True)

    def test_rejects_missing_alt_text(self) -> None:
        with self.assertRaisesRegex(ValueError, "alt text"):
            build_records(self.make_assets([row(previewAlt=" ")]))

    def test_rejects_missing_credit(self) -> None:
        with self.assertRaisesRegex(ValueError, "attribution"):
            build_records(self.make_assets([row(previewCredit=" ")]))

    def test_rejects_missing_source_page(self) -> None:
        with self.assertRaisesRegex(ValueError, "source page"):
            build_records(self.make_assets([row(links=[])]))

    def test_rejects_duplicate_catalogue_ids(self) -> None:
        with self.assertRaisesRegex(ValueError, "Duplicate catalogue id"):
            build_records(self.make_assets([row(), row()]))

    def test_sorts_records_deterministically(self) -> None:
        records = build_records(self.make_assets([row("z-item"), row("a-item")]))
        self.assertEqual([record["id"] for record in records], ["a-item", "z-item"])

    def test_serialization_is_deterministic_ndjson(self) -> None:
        records = build_records(self.make_assets([row()]))
        rendered = render_records(records)
        self.assertEqual(rendered, render_records(records))
        self.assertTrue(rendered.endswith("\n"))
        self.assertEqual(len(rendered.splitlines()), 1)

    def test_media_url_rejects_whitespace_and_control_characters(self) -> None:
        for value in ("https://ccsims.com/a b.webp", "https://ccsims.com/a\nb.webp"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                checked_https_url(value, media=True)


if __name__ == "__main__":
    unittest.main()
