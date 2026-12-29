#!/usr/bin/env python3
"""Extract unique creator names from catalogue NDJSON files.

Usage:
  python scripts/extract_creators.py [--assets assets] [--pattern "catalogue-*.ndjson"]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def extract_creators(files: list[Path]) -> set[str]:
    creators: set[str] = set()
    for path in files:
        with path.open(encoding="utf-8-sig", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if not isinstance(obj, dict):
                    continue
                name = obj.get("creator")
                if isinstance(name, str) and name and name not in ("Non identifiǸ", "Non identifié"):
                    creators.add(name)
    return creators


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract unique creators from catalogue NDJSON files.")
    parser.add_argument("--assets", default="assets", help="Assets directory (default: assets)")
    parser.add_argument("--pattern", default="catalogue-*.ndjson", help="Glob pattern (default: catalogue-*.ndjson)")
    args = parser.parse_args()

    base = Path(args.assets)
    files = sorted(base.glob(args.pattern))
    if not files:
        print(f"No files matched {base / args.pattern}")
        return 1

    creators = extract_creators(files)
    print(f"Files scanned: {len(files)}")
    print(f"Total unique creators (non-Non identifié): {len(creators)}")
    for name in sorted(creators):
        print(f"  {name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
