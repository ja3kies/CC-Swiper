#!/usr/bin/env python3
"""Apply verified CC-page mappings to catalogue records; safe to rerun."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OPTIONAL_VARIANT = re.compile(r"(?: Hair)?(?: V\d+)?(?: [AB])?(?: \([^)]*\))*", re.IGNORECASE)


def matches_title(title, entry):
    piece = re.escape(str(entry.get("piece", "")).strip())
    if not piece:
        return False
    value = str(title or "").strip()
    if entry.get("prefix"):
        # A set page can cover several catalogue records, but only on a token boundary.
        return re.match(rf"^{piece}(?=\s|$)", value, re.IGNORECASE) is not None
    return re.fullmatch(rf"{piece}{OPTIONAL_VARIANT.pattern}", value, re.IGNORECASE) is not None


def load_aliases():
    path = Path(__file__).resolve().parent / "creator-aliases.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return data.get("aliases") or {}


def same_creator(left, right, aliases):
    if left == right:
        return True
    target = (aliases.get(left) or {}).get("creator")
    if target and target == right:
        return True
    return (aliases.get(right) or {}).get("creator") == left


def apply(record, entries, aliases=None):
    """Attach the first exact creator/title mapping; return whether data changed."""
    aliases = aliases or {}
    links = record.setdefault("links", [])
    for entry in entries:
        if not same_creator(record.get("creator"), entry.get("creator"), aliases) or not matches_title(record.get("title"), entry):
            continue
        url = entry.get("url", "")
        if any(link.get("kind") == "cc-page" and link.get("url") == url for link in links):
            return False
        if any(link.get("kind") == "cc-page" for link in links):
            return False
        links.insert(0, {"label": "Page du CC", "url": url, "kind": "cc-page"})
        return True
    return False


def validate_entries(entries):
    problems = []
    if not isinstance(entries, list):
        raise SystemExit("scripts/cc-pages.json doit contenir une liste")
    for index, entry in enumerate(entries):
        if not isinstance(entry, dict):
            problems.append(f"entrée {index} : objet attendu")
            continue
        url = str(entry.get("url") or "")
        if not url.startswith("https://") or "@" in url or any(ch.isspace() for ch in url):
            problems.append(f"entrée {index} : adresse invalide {url!r}")
        for field in ("creator", "piece"):
            if not str(entry.get(field) or "").strip():
                problems.append(f"entrée {index} : {field} vide")
    if problems:
        raise SystemExit("scripts/cc-pages.json invalide :\n  " + "\n  ".join(problems))


def main():
    entries = json.loads((ROOT / "scripts" / "cc-pages.json").read_text(encoding="utf-8"))
    validate_entries(entries)
    aliases = load_aliases()
    total = 0
    for path in sorted((ROOT / "assets").glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        changed = 0
        for index, line in enumerate(lines):
            if not line.strip():
                continue
            record = json.loads(line)
            if apply(record, entries, aliases):
                lines[index] = json.dumps(record, ensure_ascii=False, separators=(",", ":"))
                changed += 1
        if changed:
            path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="")
            total += changed
    print(f"{total} fiches complétées")


if __name__ == "__main__":
    main()
