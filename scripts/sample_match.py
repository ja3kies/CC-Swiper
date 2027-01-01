"""Sample 30 no-page records and try filename slug matching."""

import json, re
from pathlib import Path
from urllib.parse import urlparse
from collections import defaultdict

ASSETS = Path("assets")
SCRIPTS = Path("scripts")

# Load all records
records = []
for path in sorted(ASSETS.glob("catalogue-*.ndjson")):
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            records.append(json.loads(line))

# Build slug -> page URL map from cc-page URLs and cc-pages files
urls = set()
for record in records:
    for link in record.get("links", []):
        if link.get("kind") == "cc-page" and link.get("url"):
            s = urlparse(link["url"]).path.strip("/").split("/")[-1].lower()
            if len(s) >= 4:
                urls.add(link["url"])

for pfile in ["cc-pages-found.json", "cc-pages.json"]:
    fp = SCRIPTS / pfile
    if fp.exists():
        for entry in json.loads(fp.read_text(encoding="utf-8")):
            if entry.get("url"):
                s = urlparse(entry["url"]).path.strip("/").split("/")[-1].lower()
                if len(s) >= 4:
                    urls.add(entry["url"])

slug_urls = defaultdict(set)
for url in urls:
    s = urlparse(url).path.strip("/").split("/")[-1].lower()
    if len(s) >= 4:
        slug_urls[s].add(url)

print(f"Total slugs in map: {len(slug_urls)}")

# Sample 30 no-page records
no_page = [r for r in records if not any(l.get("kind") == "cc-page" for l in r.get("links", []))][:30]

print(f"\nSample of 30 no-page records:")
print("=" * 70)
for i, r in enumerate(no_page):
    fname = r["filename"]
    # Remove extension
    name = fname.replace(".package", "").replace(".ts4script", "")
    # Remove [creator] prefixes
    name = re.sub(r"^\[.*?\]\s*", "", name)
    name = re.sub(r"^【[^】]+】\s*", "", name)
    # Simple split by common delimiters
    tokens = [t for t in re.split(r"[\\s_\\-.()\\[\\]【】]+", name) if t]
    
    matched = False
    # Try each token
    for token in tokens:
        tc = re.sub(r"[^a-z0-9]", "", token.lower())
        if len(tc) >= 4 and tc in slug_urls:
            page = list(slug_urls[tc])[0][:70]
            print(f"  {i}: {fname}")
            print(f"       MATCH token='{token}' -> page: {page}")
            matched = True
            break
    
    if not matched:
        # Try flat name start
        flat = re.sub(r"[^a-z0-9]", "", name.lower())
        for slug in slug_urls:
            if len(slug) >= 5 and flat.startswith(slug):
                page = list(slug_urls[slug])[0][:70]
                print(f"  {i}: {fname}")
                print(f"       MATCH flat start '{slug[:10]}...' -> page: {page}")
                matched = True
                break
    
    if not matched:
        print(f"  {i}: {fname} -> NO MATCH")

print("\n" + "=" * 70)
print("Done - check how many of the 30 had a match above")