#!/usr/bin/env python3
"""Apply verified creator prefixes to catalogue records; safe to rerun."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def match_prefix(filename, prefix):
    """Check if filename starts with the given prefix (case-sensitive boundary)."""
    if not filename or not prefix:
        return False
    # The prefix must be followed by _, space, or end of the name part (before extension)
    # e.g. "Live_1 - ..." matches "Live", "mc_career.ts4script" matches "mc"
    name = filename.rsplit('.', 1)[0] if '.' in filename else filename
    if name.startswith(prefix):
        rest = name[len(prefix):]
        if rest == '' or rest[0] in ('_', ' ', '-', '('):
            return True
    return False


def apply(record, entries):
    """Attach creator to record if prefix matches; return whether data changed."""
    if record.get("creator") != "Non identifié":
        return False
    filename = record.get("filename", "")
    for prefix, info in entries.items():
        if not match_prefix(filename, prefix):
            continue
        creator = info.get("creator", "")
        if not creator:
            continue
        if info.get("only_without_cc_page"):
            links = record.get("links", [])
            if any(link.get("kind") == "cc-page" for link in links):
                continue
        record["creator"] = creator
        return True
    return False


def main():
    data = json.loads((ROOT / "scripts" / "creator-prefixes.json").read_text(encoding="utf-8"))
    entries = data.get("prefixes", {})
    total = 0
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        changed = 0
        for index, line in enumerate(lines):
            if not line.strip():
                continue
            record = json.loads(line)
            if apply(record, entries):
                lines[index] = json.dumps(record, ensure_ascii=False, separators=(",", ":"))
                changed += 1
        if changed:
            path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="")
            total += changed
    print(f"{total} fiches complétées")


if __name__ == "__main__":
    main()
PYEOF