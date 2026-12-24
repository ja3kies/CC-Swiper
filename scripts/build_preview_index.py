#!/usr/bin/env python3
"""Build Oobega's static preview index from existing catalogue metadata.

This command is deliberately offline: it never requests creator pages or image URLs.
Existing references are preserved as unverified references, not promoted to verified
or newly authorized media.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE_PARTS = tuple(f"catalogue-{index:02d}.ndjson" for index in range(1, 7))
ALLOWED_MEDIA_HOSTS = frozenset({"ccsims.com", "seoul-soul.com"})
SCHEMA_VERSION = 1


def checked_https_url(value: object, *, media: bool = False) -> tuple[str, str]:
    """Return a safe HTTPS URL and hostname; reject credentials and nonstandard ports."""
    if not isinstance(value, str) or not value or value != value.strip():
        raise ValueError("URL must be a non-empty, trimmed string")
    if any(ord(char) < 32 or char.isspace() for char in value):
        raise ValueError("URL contains whitespace or control characters")

    parsed = urlsplit(value)
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("URL has an invalid port") from exc

    hostname = (parsed.hostname or "").lower().rstrip(".")
    if parsed.scheme.lower() != "https" or not hostname:
        raise ValueError("URL must use HTTPS and include a hostname")
    if parsed.username is not None or parsed.password is not None:
        raise ValueError("URL credentials are not allowed")
    if port not in (None, 443):
        raise ValueError("Non-standard URL ports are not allowed")
    if media and hostname not in ALLOWED_MEDIA_HOSTS:
        raise ValueError(f"Media host is not allowlisted: {hostname}")
    return value, hostname


def _read_catalogue(assets_dir: Path) -> list[dict]:
    rows: list[dict] = []
    for filename in CATALOGUE_PARTS:
        path = assets_dir / filename
        if not path.is_file():
            raise ValueError(f"Missing catalogue chunk: {path}")
        with path.open(encoding="utf-8") as handle:
            for line_number, line in enumerate(handle, 1):
                if not line.strip():
                    continue
                try:
                    row = json.loads(line)
                except json.JSONDecodeError as exc:
                    raise ValueError(f"{filename}:{line_number}: invalid JSON: {exc}") from exc
                if not isinstance(row, dict):
                    raise ValueError(f"{filename}:{line_number}: catalogue row must be an object")
                rows.append(row)
    return rows


def build_records(assets_dir: Path) -> list[dict]:
    """Create one provenance record for each already-referenced public preview."""
    rows = _read_catalogue(assets_dir)
    seen_ids: set[str] = set()
    records: list[dict] = []

    for row in rows:
        item_id = row.get("id")
        if not isinstance(item_id, str) or not item_id.strip():
            raise ValueError("Catalogue row has a missing or invalid id")
        if item_id in seen_ids:
            raise ValueError(f"Duplicate catalogue id: {item_id}")
        seen_ids.add(item_id)

        raw_image_url = row.get("previewUrl")
        if not raw_image_url:
            continue

        image_url, image_host = checked_https_url(raw_image_url, media=True)
        alt = row.get("previewAlt")
        credit = row.get("previewCredit")
        if not isinstance(alt, str) or not alt.strip():
            raise ValueError(f"Preview is missing alt text: {item_id}")
        if not isinstance(credit, str) or not credit.strip():
            raise ValueError(f"Preview is missing attribution: {item_id}")

        links = row.get("links")
        if not isinstance(links, list):
            raise ValueError(f"Preview is missing source links: {item_id}")
        eligible = [
            link for link in links
            if isinstance(link, dict) and link.get("kind") in {"preview-source", "cc-page"}
        ]
        if not eligible:
            raise ValueError(f"Preview has no source page link: {item_id}")

        # Prefer the declared preview source, then fall back to the item page.
        eligible.sort(key=lambda link: 0 if link.get("kind") == "preview-source" else 1)
        source_url, source_host = checked_https_url(eligible[0].get("url"))

        records.append({
            "schemaVersion": SCHEMA_VERSION,
            "id": item_id,
            "previewUrl": image_url,
            "previewAlt": alt.strip(),
            "previewCredit": credit.strip(),
            "sourcePageUrl": source_url,
            "sourcePageDomain": source_host,
            "imageDomain": image_host,
            "method": "existing-catalogue-reference",
            "confidence": "unverified-existing-reference",
            "reviewStatus": "not-rechecked",
            "checkedAt": None,
            "failure": None,
        })

    return sorted(records, key=lambda record: record["id"])


def render_records(records: list[dict]) -> str:
    return "".join(
        json.dumps(record, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
        for record in records
    )


def write_atomically(output: Path, content: str) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary_name = tempfile.mkstemp(prefix=f".{output.name}.", suffix=".tmp", dir=output.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary_name, output)
    except Exception:
        try:
            os.unlink(temporary_name)
        except FileNotFoundError:
            pass
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets-dir", type=Path, default=ROOT / "assets")
    parser.add_argument("--output", type=Path, default=ROOT / "assets" / "preview-index.ndjson")
    parser.add_argument(
        "--check",
        action="store_true",
        help="check that the existing index exactly matches the catalogue; do not write files",
    )
    args = parser.parse_args()

    try:
        records = build_records(args.assets_dir)
        expected = render_records(records)
        if args.check:
            if not args.output.is_file():
                raise ValueError(f"Preview index is missing: {args.output}")
            actual = args.output.read_text(encoding="utf-8")
            if actual != expected:
                raise ValueError("Preview index is stale or does not match the catalogue")
            action = "checked"
        else:
            write_atomically(args.output, expected)
            action = "built"

        unique_images = len({record["previewUrl"] for record in records})
        print(
            f"OK: {action} {len(records)} existing preview references "
            f"({unique_images} distinct image URLs); no network requests were made."
        )
        return 0
    except (OSError, ValueError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
