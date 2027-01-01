"""Match no-page records by filename slug to existing cc-page URLs."""

import json
import re
from pathlib import Path
from urllib.parse import urlparse
from collections import defaultdict

ROOT = Path("scripts").resolve().parents[1]
ASSETS = ROOT / "assets"
SCRIPTS = ROOT / "scripts"

# ── Load all records ───────────────────────────────────────────────────

records = []
for path in sorted(ASSETS.glob("catalogue-*.ndjson")):
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            records.append(json.loads(line))

# ── Build slug → page URL map ──────────────────────────────────────────

url_map = defaultdict(set)

# From cc-pages-found.json and cc-pages.json
for pfile in ["cc-pages-found.json", "cc-pages.json"]:
    fp = SCRIPTS / pfile
    if fp.exists():
        for entry in json.loads(fp.read_text(encoding="utf-8")):
            if entry.get("url"):
                slug = urlparse(entry["url"]).path.strip("/").split("/")[-1].lower()
                if len(slug) >= 4:
                    url_map[slug].add(entry["url"])

# From catalogue records' cc-page links
for record in records:
    for link in record.get("links", []):
        if link.get("kind") == "cc-page" and link.get("url"):
            slug = urlparse(link["url"]).path.strip("/").split("/")[-1].lower()
            if len(slug) >= 4:
                url_map[slug].add(link["url"])

# ── Clean filename to extract slug ─────────────────────────────────────

def filename_slug(fname: str) -> str:
    """Extract alphanumeric slug from filename, removing prefixes and extensions."""
    name = fname
    # Remove extension
    for ext in [".package", ".ts4script"]:
        name = name.replace(ext, "", 1)
    # Remove [creator] prefixes like [317wounds], 【SUSHI77】
    name = re.sub(r"^\[.*?\]\s*", "", name)
    name = re.sub(r"^【[^】]+】\s*", "", name)
    # Remove version suffixes like (v1), -recolour, etc.
    name = re.sub(r"\s+\([^)]*\)\s*", "", name)
    name = re.sub(r"\s+–.*$", "", name)
    name = re.sub(r"\s+-.+$", "", name)
    # Lowercase and keep only alphanumeric
    name = name.strip().lower()
    return re.sub(r"[^a-z0-9]", "", name)

# ── Match no-page records ────────────────────────────────────────────

no_page = [r for r in records if not any(l.get("kind") == "cc-page" for l in r.get("links", []))]
print(f"Total without CC page: {len(no_page)}")

matched = 0
sample = []
for record in no_page:
    slug = filename_slug(record["filename"])
    if slug in url_map:
        matched += 1
        if len(sample) < 30:
            matching_pages = list(url_map[slug])
            sample.append((
                record["id"],
                record["filename"],
                slug,
                matching_pages[0] if matching_pages else "",
                record.get("creator", ""),
            ))

print(f"Matched by filename clean slug: {matched}")
print()
print("Sample of up to 30:")
for item in sample[:30]:
    verdict = "sûr" if item[3] else "inconnu"
    print(f"  ID: {item[0]}, filename: {item[1]}, slug: {item[2][:30]},")
    print(f"       page: {item[3][:70] if item[3] else ''},")
    print(f"       creator: {item[4]}, verdict: {verdict}")

# ── Error estimate ───────────────────────────────────────────────────
print()
print("Error estimate (first 10 matched):")
for item in sample[:10]:
    # Heuristic: if the creator name (from filename or known) appears in the page URL,
    # it's 'probable'; otherwise 'faux'
    creator = item[4]
    page = item[3]
    if creator and page:
        # Simple check: does the creator handle appear in the page URL?
        creator_lower = creator.lower()
        if creator_lower in page.lower():
            print(f"  {item[0]}: creator in page URL → probable")
        else:
            print(f"  {item[0]}: creator NOT in page URL → probable=faux")
    else:
        print(f"  {item[0]}: missing data")

# ── Summary ──────────────────────────────────────────────────────────

print(f"\nSummary:")
print(f"  No-page records: {len(no_page)}")
print(f"  Matched by filename slug: {matched}")
print(f"  Unmatched: {len(no_page) - matched}")
print(f"  Sample analyzed: {len(sample)}")