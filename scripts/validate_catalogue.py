#!/usr/bin/env python3
"""Deterministic validation for the public Oobega catalogue."""
from __future__ import annotations
import hashlib
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
MANIFEST_PATH = ASSETS / "catalogue-manifest.json"
if not MANIFEST_PATH.is_file():
    raise SystemExit("Missing catalogue manifest; run scripts/build_catalogue_manifest.py")
manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
EXPECTED_FILES = [f"assets/{path.name}" for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson"))]
if manifest.get("files") != EXPECTED_FILES:
    raise SystemExit("Catalogue manifest files mismatch; run scripts/build_catalogue_manifest.py")
rows = []
for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
    if not path.is_file():
        raise SystemExit(f"Missing catalogue chunk: {path}")
    with path.open(encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as exc:
                raise SystemExit(f"{path.name}:{line_no}: {exc}") from exc
            rows.append(row)

if len(rows) != manifest.get("count"):
    raise SystemExit(f"Expected {manifest.get('count')} records (manifest), got {len(rows)}")
digest = hashlib.sha256(b"".join((ROOT / name).read_bytes() for name in EXPECTED_FILES)).hexdigest()
if digest != manifest.get("sha256"):
    raise SystemExit("Catalogue manifest sha256 mismatch; run scripts/build_catalogue_manifest.py")
for field in ("id", "filename"):
    values = [str(row.get(field, "")) for row in rows]
    if any(not value for value in values):
        raise SystemExit(f"Empty required field: {field}")
    if len(set(values)) != len(values):
        raise SystemExit(f"Duplicate values in {field}")

allowed_kinds = {"cc-page", "creator-profile", "preview-source", "creator-shop", "creator-downloads", "collection"}
# Banned: ccsims.com is not an approved preview source.
BANNED_HOSTS = {"ccsims.com"}
# Approved preview image + source hosts: creator-owned pages only.
APPROVED_PREVIEW_HOSTS = (
    "seoul-soul.com",
    "tumblr.com",
    "patreonusercontent.com",
    "patreon.com",
    "forgecdn.net",
    "curseforge.com",
    "wixstatic.com",
    "kijiko-catfood.com",
)

def host_matches(hostname, domains):
    host = (hostname or "").lower()
    return any(host == d or host.endswith("." + d) for d in domains)

for row in rows:
    for link in row.get("links", []):
        parsed = urlparse(str(link.get("url", "")))
        if parsed.scheme != "https" or not parsed.netloc:
            raise SystemExit(f"Unsafe or malformed link in {row['filename']}: {link.get('url')}")
        if link.get("kind") not in allowed_kinds:
            raise SystemExit(f"Unknown link kind in {row['filename']}: {link.get('kind')}")
        if host_matches(parsed.hostname, BANNED_HOSTS):
            raise SystemExit(f"Banned source host in {row['filename']}: {parsed.hostname}")
    preview = row.get("previewUrl")
    if preview:
        parsed = urlparse(str(preview))
        if parsed.scheme != "https" or not parsed.netloc:
            raise SystemExit(f"Unsafe preview URL in {row['filename']}: {preview}")
        if host_matches(parsed.hostname, BANNED_HOSTS) or not host_matches(parsed.hostname, APPROVED_PREVIEW_HOSTS):
            raise SystemExit(f"Unapproved public preview host in {row['filename']}: {parsed.hostname}")
        if not row.get("previewAlt") or not row.get("previewCredit"):
            raise SystemExit(f"Preview missing alt text or credit: {row['filename']}")
        source_links = [link for link in row.get("links", []) if link.get("kind") in {"preview-source", "cc-page"}]
        if not source_links:
            raise SystemExit(f"Preview missing source or item-page link: {row['filename']}")

for required in (ROOT / "index.html", ASSETS / "app.js", ASSETS / "styles.css", ROOT / "sw.js", ROOT / "manifest.webmanifest", ASSETS / "icon.svg", MANIFEST_PATH, ROOT / "robots.txt", ROOT / "sitemap.xml", ROOT / "signaler.html", ROOT / "confidentialite.html"):
    if not required.is_file() or required.stat().st_size == 0:
        raise SystemExit(f"Missing or empty site asset: {required.relative_to(ROOT)}")

previews = sum(bool(row.get("previewUrl")) for row in rows)
link_records = sum(bool(row.get("links")) for row in rows)
total_links = sum(len(row.get("links", [])) for row in rows)
creator_records = sum(any(link.get("kind") == "creator-profile" for link in row.get("links", [])) for row in rows)
tumblr_records = sum(any(link.get("kind") == "creator-profile" and ".tumblr.com" in link.get("url", "") for link in row.get("links", [])) for row in rows)
print(f"OK: {len(rows)} records; {previews} public previews; {link_records} records with links; {total_links} links; {creator_records} creator profiles; {tumblr_records} Tumblr destinations.")