#!/usr/bin/env python3
"""Contrôle des preuves SimFileShare avant publication.

Vérifie que chaque correspondance de scripts/sfs-matches.json a sa preuve
(nom exact, même niveau ou archive) et que le catalogue porte le bon champ SFS,
le bon lien direct et la bonne provenance. Aucun fichier n’est téléchargé ici.
"""
from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

import apply_sfs

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SFS_URL = "https://simfileshare.net/download/{id}/?dl"
SFS_ID_RE = re.compile(r"^[1-9][0-9]{0,9}$")
SOURCES = {"creator", "third-party"}


def validate_record_sfs(row: dict) -> list[str]:
    problems = []
    sfs = row.get("sfs")
    if sfs is None:
        links = [l for l in row.get("links", []) if l.get("kind") == "sfs-download"]
        if links:
            problems.append(f"{row.get('id')} : lien sfs-download sans champ sfs")
        return problems
    if not isinstance(sfs, dict):
        return [f"{row.get('id')} : champ sfs qui n’est pas un objet"]
    extra = set(sfs) - {"id", "source", "url", "archive", "format"}
    if extra:
        problems.append(f"{row.get('id')} : clés sfs inattendues {sorted(extra)}")
    sfs_id = str(sfs.get("id") or "")
    if not SFS_ID_RE.match(sfs_id):
        problems.append(f"{row.get('id')} : id SFS invalide")
    if sfs.get("source") not in SOURCES:
        problems.append(f"{row.get('id')} : provenance SFS invalide ({sfs.get('source')!r})")
    expected_url = SFS_URL.format(id=sfs_id)
    if sfs.get("url") != expected_url:
        problems.append(f"{row.get('id')} : adresse SFS inattendue")
    if not isinstance(sfs.get("archive"), bool):
        problems.append(f"{row.get('id')} : drapeau archive invalide")
    if sfs.get("archive"):
        if sfs.get("format") not in ("zip", "rar"):
            problems.append(f"{row.get('id')} : format d’archive manquant")
    elif "format" in sfs:
        problems.append(f"{row.get('id')} : format présent hors archive")
    if sfs.get("source") == "creator" and row.get("creator") in ("", "Non identifié"):
        problems.append(f"{row.get('id')} : fichier du créateur sans créateur nommé")
    links = [l for l in row.get("links", []) if l.get("kind") == "sfs-download"]
    if len(links) != 1 or links[0].get("url") != expected_url:
        problems.append(f"{row.get('id')} : lien direct SFS absent ou différent")
    elif not str(links[0].get("label") or "").strip():
        problems.append(f"{row.get('id')} : libellé du lien SFS vide")
    return problems


def main() -> int:
    data = json.loads((ROOT / "scripts" / "sfs-matches.json").read_text(encoding="utf-8"))
    errors = apply_sfs.validate_matches(data)
    rows = [row for _, chunk in apply_sfs.load_chunks() for row in chunk]
    by_id = {row["id"]: row for row in rows}
    matched_ids = set()
    for group_name, entries, kind in apply_sfs.matches_groups(data):
        for item_id, entry in entries.items():
            matched_ids.add(item_id)
            row = by_id.get(item_id)
            if not row:
                errors.append(f"{group_name}/{item_id} : fiche absente du catalogue")
                continue
            if row.get("filename") != entry.get("filename"):
                errors.append(f"{group_name}/{item_id} : nom de fichier différent du catalogue")
                continue
            problem = apply_sfs.proof_problem(entry, str(row.get("filename") or ""), kind)
            if problem:
                errors.append(f"{group_name}/{item_id} : preuve refusée ({problem})")
            sfs = row.get("sfs") or {}
            if str(sfs.get("id") or "") != str(entry.get("id")):
                errors.append(f"{group_name}/{item_id} : id SFS non appliqué")
            archive = entry.get("type") == "archive"
            if bool(sfs.get("archive")) != archive:
                errors.append(f"{group_name}/{item_id} : drapeau archive incohérent")
            expected_source = "creator" if apply_sfs.folder_proves_creator(
                str(entry.get("folder_title") or ""), row.get("creator", ""), apply_sfs.creator_aliases(row)
            ) else "third-party"
            if sfs.get("source") != expected_source:
                errors.append(f"{group_name}/{item_id} : provenance {sfs.get('source')!r} au lieu de {expected_source!r}")

    for row in rows:
        problems = validate_record_sfs(row)
        errors.extend(problems)
        if row.get("sfs") is not None and row["id"] not in matched_ids:
            errors.append(f"{row['id']} : champ sfs sans preuve dans sfs-matches.json")

    if errors:
        raise SystemExit("Preuves SFS invalides :\n  " + "\n  ".join(errors[:30]))

    with_sfs = [row for row in rows if row.get("sfs")]
    sources = Counter(row["sfs"]["source"] for row in with_sfs)
    archives = sum(1 for row in with_sfs if row["sfs"]["archive"])
    print(
        f"OK : {len(matched_ids)} preuves SFS vérifiées ; {len(with_sfs)} fiches avec bouton Télécharger "
        f"({sources.get('creator', 0)} créateur, {sources.get('third-party', 0)} tiers, {archives} archives)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
