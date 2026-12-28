#!/usr/bin/env python3
"""Normalise le catalogue : créateurs, sous-rayons, dédoublonnage des variantes.

Idempotent. Ne supprime aucune fiche et ne touche ni aux titres, ni aux liens,
ni aux aperçus.

- Fusionne les variantes d’un même nom de créateur (« SIMSTEFANI » / « simstefani »).
- Devine le créateur d’une fiche « Non identifié » quand le nom d’un créateur
  déjà connu ouvre le nom de fichier (préfixe entre crochets ou en tête de nom).
  Aucun nom nouveau n’est inventé : seuls les créateurs déjà présents servent.
- Regroupe les libellés de sous-rayon qui désignent la même chose.

Usage :
  python scripts/normalize_catalogue.py --dry-run   # rapport seulement
  python scripts/normalize_catalogue.py             # met à jour le catalogue
"""
from __future__ import annotations

import argparse
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
UNKNOWN = "Non identifié"

SUBCATEGORY_ALIASES = {
    "Cheveux": "Cheveux, pilosité & cils",
    "Cheveux & coiffures": "Cheveux, pilosité & cils",
    "Maquillage": "Maquillage & cils",
    "Yeux": "Yeux & sourcils",
    "Détails peau": "Peau, visage & morphologie",
    "Peau & détails": "Peau, visage & morphologie",
    "UI & overrides": "UI, overrides & presets",
    "Interface & menus": "UI, overrides & presets",
    "Mobilier": "Mobilier & décoration",
    "Vêtements & accessoires": "Vêtements",
    "Vêtements & chaussures": "Vêtements",
}


def strip_accents(value: str) -> str:
    text = unicodedata.normalize("NFKD", str(value or ""))
    return "".join(ch for ch in text if not unicodedata.combining(ch)).lower()


def compact(value: str) -> str:
    return re.sub(r"[\W_]+", "", strip_accents(value), flags=re.UNICODE)


def token_text(value: str) -> str:
    return re.sub(r"[\W_]+", " ", strip_accents(value), flags=re.UNICODE).strip()


def filename_stem(name: str) -> str:
    stem = re.sub(r"\.(package|ts4script)$", "", str(name or ""), flags=re.I).strip()
    return re.sub(r"^[!~]+", "", stem)


def read_chunks():
    chunks = []
    for index in range(1, 7):
        path = ASSETS / f"catalogue-{index:02d}.ndjson"
        lines = [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        chunks.append((path, [json.loads(line) for line in lines]))
    return chunks


def canonical_creators(records):
    counts = Counter(
        row.get("creator", "")
        for row in records
        if row.get("creator") and row.get("creator") != UNKNOWN
    )
    groups = defaultdict(list)
    for name, number in counts.items():
        groups[compact(name)].append((name, number))
    canon = {}
    for key, variants in groups.items():
        variants.sort(key=lambda item: (-item[1], -sum(ch.isupper() for ch in item[0]), item[0]))
        canon[key] = variants[0][0]
    return canon, counts


def infer_creator(filename: str, aliases, alias_tokens):
    stem = filename_stem(filename)
    compact_stem = compact(stem)
    spaced_stem = token_text(stem)
    candidates = set()

    bracket = re.match(r"^\s*[\[\(【（]\s*([^\]\)】）]{1,40}?)\s*[\]\)】）]", stem)
    if bracket:
        key = compact(bracket.group(1))
        if len(key) >= 2 and key in aliases:
            candidates.add(aliases[key])

    for key, name in aliases.items():
        if len(key) < 4:
            continue
        tokens = alias_tokens[key]
        if tokens and (spaced_stem == tokens or spaced_stem.startswith(tokens + " ")):
            candidates.add(name)
        elif len(key) >= 7 and compact_stem.startswith(key):
            candidates.add(name)

    if len(candidates) == 1:
        return next(iter(candidates))
    return ""


def main(argv=None):
    parser = argparse.ArgumentParser(description="Normalise le catalogue Oobega")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    chunks = read_chunks()
    records = [row for _, rows in chunks for row in rows]

    canon, counts = canonical_creators(records)
    variants_merged = sum(1 for row in records if row.get("creator") and row.get("creator") != UNKNOWN
                          and canon.get(compact(row["creator"]), row["creator"]) != row["creator"])
    for row in records:
        creator = row.get("creator")
        if creator and creator != UNKNOWN:
            row["creator"] = canon.get(compact(creator), creator)

    # Alias : chaque variante connue (nom d’origine) → nom canonique retenu.
    aliases = {}
    alias_tokens = {}
    for name in counts:
        key = compact(name)
        canonical = canon[key]
        aliases[key] = canonical
        alias_tokens[key] = token_text(name)

    inferred = Counter()
    inferred_records = 0
    ambiguous = 0
    for row in records:
        if row.get("creator") not in ("", UNKNOWN):
            continue
        name = infer_creator(row.get("filename", ""), aliases, alias_tokens)
        if not name:
            continue
        row["creator"] = name
        if row.get("status") == "unknown":
            row["status"] = "lead"
        inferred[name] += 1
        inferred_records += 1

    subcategory_changed = 0
    for row in records:
        before = row.get("subcategory", "")
        after = SUBCATEGORY_ALIASES.get(before, before)
        if after != before:
            row["subcategory"] = after
            subcategory_changed += 1

    known = {row.get("creator") for row in records if row.get("creator") not in ("", UNKNOWN)}
    print(f"catalogue : {len(records)} fiches ; {len(known)} créateurs ; {len(canon)} clés")
    print(f"variantes de créateur fusionnées : {variants_merged} fiches")
    print(f"créateurs devinés par le nom de fichier : {inferred_records} fiches ({len(inferred)} créateurs)")
    if inferred:
        print("  " + ", ".join(f"{name} ({number})" for name, number in inferred.most_common(12)))
    print(f"sous-rayons regroupés : {subcategory_changed} fiches")

    duplicates = Counter((compact(row.get("title", "")), compact(row.get("creator", ""))) for row in records)
    extra = sum(number - 1 for number in duplicates.values() if number > 1)
    if extra:
        print(f"doublons de titre + créateur signalés (non supprimés) : {extra} fiches en trop")

    if args.dry_run:
        return 0

    by_id = {row["id"]: row for row in records}
    for path, rows in chunks:
        out = [json.dumps(by_id[row["id"]], ensure_ascii=False, separators=(",", ":")) for row in rows]
        text = "\n".join(out) + "\n"
        if path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8", newline="\n")
    print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
