#!/usr/bin/env python3
"""Ajoute au catalogue les pages de créateurs vérifiées (et leurs avatars Tumblr).

Source : `scripts/creator-profiles.json`, rempli par recherche web
(nom du créateur + « Sims 4 CC ») puis vérification manuelle.
Le script est idempotent : il n'ajoute que les liens absents et ne touche à rien d'autre.

Usage :
  python scripts/enrich_creator_profiles.py            # met à jour le catalogue
  python scripts/enrich_creator_profiles.py --dry-run  # rapport seulement
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAPPING = ROOT / "scripts" / "creator-profiles.json"
ALIASES = ROOT / "scripts" / "creator-aliases.json"
ALLOWED_KINDS = {"creator-profile", "creator-shop", "creator-downloads"}


def load_aliases():
    if not ALIASES.exists():
        return {}
    data = json.loads(ALIASES.read_text(encoding="utf-8"))
    return {key: entry for key, entry in (data.get("aliases") or {}).items()
            if isinstance(entry, dict) and entry.get("creator")}


def resolve_profiles(profiles, aliases=None):
    """Range les profils sous le nom du catalogue ; un alias réutilise le nom du créateur."""
    aliases = aliases or {}
    merged = {}
    seen = {}
    for key, links in profiles.items():
        target = (aliases.get(key) or {}).get("creator", key)
        rows = merged.setdefault(target, [])
        keys = seen.setdefault(target, set())
        for link in links if isinstance(links, list) else []:
            if not isinstance(link, dict):
                rows.append(link)
                continue
            signature = (link.get("kind"), link.get("url"))
            if signature in keys:
                continue
            keys.add(signature)
            rows.append(dict(link))
    return merged


def load_records():
    chunks = []
    for index in range(1, 7):
        path = ROOT / "assets" / f"catalogue-{index:02d}.ndjson"
        lines = [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        chunks.append((path, lines))
    return chunks


def main(argv=None):
    parser = argparse.ArgumentParser(description="Ajoute les profils créateurs vérifiés")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    data = json.loads(MAPPING.read_text(encoding="utf-8"))
    aliases = load_aliases()
    profiles = resolve_profiles(data.get("creators") or {}, aliases)
    clean_profiles = {}
    problems = []
    for creator, links in profiles.items():
        if not isinstance(links, list):
            problems.append(f"{creator} : liste de liens attendue")
            continue
        kept = []
        for link in links:
            if not isinstance(link, dict):
                problems.append(f"{creator} : lien illisible {link!r}"[:160])
                continue
            url = str(link.get("url") or "").strip()
            if not url.startswith("https://") or "@" in url or any(ch.isspace() for ch in url) or link.get("kind") not in ALLOWED_KINDS:
                problems.append(f"{creator} : {url or '(adresse vide)'} ({link.get('kind')})"[:160])
                continue
            kept.append({"label": link.get("label") or "Profil du créateur", "url": url, "kind": link["kind"]})
        if kept:
            clean_profiles[creator] = kept
    # Une entrée invalide doit être vue et corrigée, pas ignorée en silence.
    if problems:
        raise SystemExit("Entrées invalides dans scripts/creator-profiles.json :\n  " + "\n  ".join(problems))

    chunks = load_records()
    records = [json.loads(line) for _, lines in chunks for line in lines]
    missing_before = {
        row.get("creator")
        for row in records
        if row.get("creator") and row.get("creator") != "Non identifié"
        and not any(str(l.get("kind", "")).startswith("creator") for l in row.get("links") or [])
    }

    touched_records = 0
    added_links = 0
    for row in records:
        creator = row.get("creator")
        links = row.setdefault("links", [])
        extra = clean_profiles.get(creator)
        if not extra:
            continue
        changed = False
        for link in extra:
            if any(l.get("kind") == link["kind"] and l.get("url") == link["url"] for l in links):
                continue
            links.append(dict(link))
            added_links += 1
            changed = True
        if changed:
            touched_records += 1

    missing_after = {
        row.get("creator")
        for row in records
        if row.get("creator") and row.get("creator") != "Non identifié"
        and not any(str(l.get("kind", "")).startswith("creator") for l in row.get("links") or [])
    }
    print(f"profils fournis : {len(clean_profiles)}")
    if aliases:
        print(f"alias appliqués : {len(aliases)}")
    print(f"fiches modifiées : {touched_records} ; liens ajoutés : {added_links}")
    print(f"créateurs sans profil : {len(missing_before)} avant, {len(missing_after)} après")
    if missing_after:
        print("restants :", ", ".join(sorted(missing_after)))
    if args.dry_run:
        return 0

    by_id = {row["id"]: row for row in records}
    for path, lines in chunks:
        out = []
        for line in lines:
            row = json.loads(line)
            out.append(json.dumps(by_id[row["id"]], ensure_ascii=False, separators=(",", ":")))
        path.write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
    print("catalogue mis à jour")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
