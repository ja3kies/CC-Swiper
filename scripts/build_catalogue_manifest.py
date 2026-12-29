#!/usr/bin/env python3
"""Build assets/catalogue-manifest.json: file list, record count, byte size and SHA-256."""
from __future__ import annotations
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def main() -> None:
    files = sorted(ASSETS.glob("catalogue-*.ndjson"))
    if not files:
        raise SystemExit("No catalogue chunk found")
    chunks = [path.read_bytes() for path in files]
    count = 0
    for chunk in chunks:
        for line in chunk.decode("utf-8").splitlines():
            if line.strip():
                json.loads(line)
                count += 1
    manifest = {
        "version": 1,
        "count": count,
        "files": [f"assets/{path.name}" for path in files],
        "bytes": sum(len(chunk) for chunk in chunks),
        "sha256": hashlib.sha256(b"".join(chunks)).hexdigest(),
    }
    target = ASSETS / "catalogue-manifest.json"
    text = json.dumps(manifest, indent=2) + "\n"
    if "--check" in sys.argv:
        try:
            current = json.loads(target.read_text(encoding="utf-8")) if target.is_file() else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            current = None
        # Compare les données, pas la mise en forme ou les fins de ligne du fichier JSON.
        if current != manifest:
            if current is None:
                raise SystemExit("catalogue-manifest.json absent ou JSON invalide : lance python scripts/build_catalogue_manifest.py")
            differences = [
                f"{key}: manifest={current.get(key)!r}, calculé={value!r}"
                for key, value in manifest.items()
                if current.get(key) != value
            ]
            extra = sorted(set(current) - set(manifest))
            if extra:
                differences.append(f"clés inattendues: {extra!r}")
            raise SystemExit("catalogue-manifest.json incohérent : " + "; ".join(differences))
        print(f"OK: {target.relative_to(ROOT)} à jour ({count} records, sha256 {manifest['sha256'][:12]}…)")
        return
    target.write_text(text, encoding="utf-8", newline="\n")
    print(f"Wrote {target.relative_to(ROOT)}: {count} records, {manifest['bytes']} bytes, sha256 {manifest['sha256'][:12]}…")


if __name__ == "__main__":
    main()
