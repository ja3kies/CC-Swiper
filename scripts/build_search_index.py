#!/usr/bin/env python3
"""Build assets/search-index.json: static index for MiniSearch.

Contains one record per CC and aggregated creator counts.
--check validates the file is up-to-date; --force rewrites it.

The index structure mirrors build_catalogue_manifest.py and
build_seo.py: a manifest JSON with version and data, plus --check
that exits 0 if the existing file matches.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def main() -> None:
    # ── Read every catalogue chunk ────────────────────────────────────
    chunks: list[bytes] = []
    for path in sorted(ASSETS.glob("catalogue-*.ndjson")):
        with path.open(encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    chunks.append(line.encode("utf-8"))

    # ── Build record list ─────────────────────────────────────────────
    records: list[dict] = []
    creator_counts: dict[str, int] = {}

    for chunk in chunks:
        row = json.loads(chunk.decode("utf-8"))
        # Core fields we expose to the search index
        rec = {
            "id": row.get("id", ""),
            "title": row.get("title", ""),
            "creator": row.get("creator", ""),
            "type": row.get("category", ""),
            "kit": row.get("subcategory", ""),
            "filename": row.get("filename", ""),
            "description": row.get("description", ""),
            # hasPage = true if the record has a cc-page link (static page)
            "hasPage": any(
                lnk.get("kind") == "cc-page" for lnk in row.get("links", [])
            ),
            "status": row.get("status", ""),
        }
        records.append(rec)

        # Count per creator (across all records)
        cr = rec["creator"]
        if cr:
            creator_counts[cr] = creator_counts.get(cr, 0) + 1

    # ── Assemble manifest ─────────────────────────────────────────────
    manifest = {
        "version": 1,
        "records": records,
        "creators": [
            {"name": name, "count": cnt}
            for name, cnt in sorted(creator_counts.items())
        ],
    }

    target = ASSETS / "search-index.json"

    # ── --check mode ──────────────────────────────────────────────────
    if "--check" in sys.argv:
        try:
            current = json.loads(target.read_text(encoding="utf-8")) if target.is_file() else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            current = None

        if current is None:
            raise SystemExit(
                "search-index.json absent or invalid JSON: "
                "run python scripts/build_search_index.py"
            )

        # Compare values; ignore formatting / trailing whitespace
        if current.get("version") != manifest.get("version"):
            raise SystemExit(
                f"search-index.json version mismatch: "
                f"manifest={manifest.get('version')}, current={current.get('version')}"
            )

        # Compare record count
        if len(current.get("records", [])) != len(manifest["records"]):
            raise SystemExit(
                f"search-index.json record count mismatch: "
                f"manifest={len(manifest['records'])}, current={len(current.get('records', []))}"
            )

        # Compare records in full (fields included)
        if current.get("records") != manifest.get("records"):
            raise SystemExit(
                "search-index.json records mismatch: "
                "run python scripts/build_search_index.py"
            )

        # Compare creator counts (order-independent)
        cur_creators = {
            c.get('name'): c.get('count')
            for c in current.get("creators", [])
        }
        new_creators = {
            c.get('name'): c.get('count')
            for c in manifest["creators"]
        }
        if cur_creators != new_creators:
            diffs = []
            for k in set(list(cur_creators) + list(new_creators)):
                if cur_creators.get(k) != new_creators.get(k):
                    diffs.append(f"{k}: manifest={new_creators.get(k)!r}, current={cur_creators.get(k)!r}")
            raise SystemExit(
                "search-index.json creator count mismatch: "
                + "; ".join(diffs)
            )

        print(f"OK: {target.relative_to(ROOT)} à jour ({len(manifest['records'])} fiches, "
              f"{len(manifest['creators'])} créateurs)")
        return

    # ── --force mode (rewrite) ────────────────────────────────────────
    target.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(
        f"Wrote {target.relative_to(ROOT)}: "
        f"{len(manifest['records'])} fiches, {len(manifest['creators'])} créateurs, "
        f"sha256={hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()[:12]}…"
    )


if __name__ == "__main__":
    main()