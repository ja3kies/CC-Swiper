#!/usr/bin/env python3
"""Apply external Patreon preview data (scripts/inbox/patreon-previews.json) to the catalogue.

Matching is strict: same creator, title equivalent (normalized case, spaces, dashes, versions V1/V2 stripped). No match or ambiguous match is logged, never guessed.
Rules: credit "Patreon — <creator>", the post's own image, no logo, easy removal.
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import harvest_creator_previews as h

ROOT = Path(__file__).resolve().parent.parent
INBOX = ROOT / "scripts" / "inbox"
INPUT = INBOX / "patreon-previews.json"
REPORT = INBOX / "patreon-previews-report.txt"
CATALOGUE_GLOB = "assets/catalogue-*.ndjson"
INDEX_PATH = ROOT / "assets" / "preview-index.ndjson"
REQUIRED_FIELDS = ("creator", "postTitle", "postUrl", "imageUrl", "publishedAt")


def norm_text(text):
    text = str(text or "").strip().lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return " ".join(text.split())


def title_key(title):
    """Titre normalisé, sans suffixe de version (« V1 », « V2 » ...)."""
    tokens = norm_text(title).split()
    while tokens and re.fullmatch(r"v\d+", tokens[-1]):
        tokens.pop()
    return " ".join(tokens)


def creator_key(creator):
    return norm_text(creator)


def titles_equivalent(a, b):
    return title_key(a) == title_key(b)


def load_records():
    records = []
    for path in sorted(ROOT.glob(CATALOGUE_GLOB)):
        with path.open(encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line:
                    records.append(json.loads(line))
    return records


def load_input():
    if not INPUT.exists():
        print(f"fichier absent : {INPUT}")
        return None
    with INPUT.open(encoding="utf-8") as fh:
        return json.load(fh)


def upsert_link(links, url, kind, label):
    for link in links:
        if link.get("kind") == kind and link.get("url") == url:
            return
    links.append({"label": label, "url": url, "kind": kind})


def find_match(records, creator, post_title):
    key_c = creator_key(creator)
    matches = [r for r in records
               if not r.get("previewUrl")
               and creator_key(r.get("creator")) == key_c
               and titles_equivalent(r.get("title"), post_title)]
    return matches


def build_index_entry(record, entry):
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    credit = f"Patreon — {record['creator']}"
    alt = f"{record['title']} — aperçu du créateur"
    return {
        "itemId": record["id"],
        "sourcePage": entry["postUrl"],
        "finalUrl": entry["postUrl"],
        "imageUrl": entry["imageUrl"],
        "domain": h.host_of(entry["imageUrl"]),
        "method": "post-match",
        "alt": alt,
        "pageTitle": entry["postTitle"],
        "credit": credit,
        "confidence": "high",
        "review": "confirmed",
        "candidateCount": 1,
        "checkedAt": now,
        "error": None,
        "ogCandidate": entry["imageUrl"],
        "finalImage": entry["imageUrl"],
    }


def main(argv=None):
    data = load_input()
    if not data:
        return 0
    records = load_records()
    lines_by_path = {}
    for path in sorted(ROOT.glob(CATALOGUE_GLOB)):
        with path.open(encoding="utf-8") as fh:
            lines_by_path[path] = [l.strip() for l in fh if l.strip()]

    messages = []
    index_entries = {}
    verifier = h.ImageVerifier()

    for entry in data:
        missing = [f for f in REQUIRED_FIELDS if f not in entry]
        if missing:
            messages.append(f"ENTRÉE SANS CHAMP {','.join(missing)} : {entry}")
            continue
        matches = find_match(records, entry["creator"], entry["postTitle"])
        if not matches:
            messages.append(f"PAS DE MATCH : {entry['creator']} / {entry['postTitle']}")
            continue
        if len(matches) > 1:
            messages.append(f"AMBIGU : {entry['creator']} / {entry['postTitle']} -> {len(matches)} fiches")
            for r in matches:
                messages.append(f"  {r['id']} {r.get('title')}")
            continue
        record = matches[0]
        if record.get("previewUrl"):
            messages.append(f"DÉJÀ COUVERT : {record['id']}")
            continue
        image = entry.get("imageUrl")
        if not image or not verifier.ok(image):
            messages.append(f"IMAGE KO : {image}")
            continue
        record["previewUrl"] = image
        record["previewAlt"] = f"{record['title']} — aperçu du créateur"
        record["previewCredit"] = f"Patreon — {record['creator']}"
        links = record.setdefault("links", [])
        upsert_link(links, entry["postUrl"], "preview-source", "Source de l’aperçu")
        index_entries[record["id"]] = build_index_entry(record, entry)
        messages.append(f"APPLIQUÉ : {record['id']} {record.get('title')} -> {image}")

    if messages:
        REPORT.parent.mkdir(parents=True, exist_ok=True)
        with REPORT.open("w", encoding="utf-8", newline="\n") as fh:
            for m in messages:
                fh.write(m + "\n")

    # écriture du index (merge, en retirant les entrées bannies)
    if index_entries:
        old_index = {}
        if INDEX_PATH.exists():
            with INDEX_PATH.open(encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line:
                        continue
                    e = json.loads(line)
                    if h.is_banned(e.get("sourcePage")) or h.is_banned(e.get("imageUrl")) or h.is_banned(e.get("finalImage")):
                        continue
                    old_index[e["itemId"]] = e
        for k, v in index_entries.items():
            old_index[k] = v
        with INDEX_PATH.open("w", encoding="utf-8", newline="\n") as fh:
            for k in sorted(old_index):
                fh.write(json.dumps(old_index[k], ensure_ascii=False) + "\n")

    # écriture des catalogues (uniquement les fichiers qui ont changé)
    by_id = {r["id"]: r for r in records}
    for path, lines in lines_by_path.items():
        out_lines = []
        changed = False
        for line in lines:
            record = json.loads(line)
            new = by_id[record["id"]]
            if new != record:
                changed = True
            out_lines.append(line if new == record else json.dumps(new, ensure_ascii=False, separators=(",", ":")))
        if changed:
            path.write_text("\n".join(out_lines) + "\n", encoding="utf-8", newline="\n")
            messages.append(f"catalogue modifié : {path.name}")

    for m in messages:
        print(m, flush=True)
    print(f"index entries ajoutées : {len(index_entries)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
