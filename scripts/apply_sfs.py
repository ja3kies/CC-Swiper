#!/usr/bin/env python3
"""Applique les correspondances SimFileShare au catalogue Oobega.

Chaque fiche retenue reçoit :
- un champ `sfs` : id du fichier SFS, provenance (`creator` ou `third-party`),
  adresse directe `/download/<id>/?dl`, et pour une archive son format ;
- un lien `sfs-download` vers cette adresse ;
- pour une fiche « Non identifié », le créateur quand le dossier SFS le prouve.

Corrige aussi deux noms de créateurs : « MB » → « Magic Bot » (alias « MADMAN »)
et « d r e a m g i r l » → « dreamgirl » (variantes en alias).

Idempotent. Aucun fichier n’est hébergé ici : les adresses pointent vers SimFileShare.

Usage :
  python scripts/apply_sfs.py             # met à jour le catalogue
  python scripts/apply_sfs.py --dry-run   # rapport seulement
  python scripts/apply_sfs.py --check     # vérifie sans écrire
"""
from __future__ import annotations

import argparse
import copy
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
MATCHES_PATH = ROOT / "scripts" / "sfs-matches.json"
UNKNOWN = "Non identifié"
SFS_URL = "https://simfileshare.net/download/{id}/?dl"
SFS_ID_RE = re.compile(r"^[1-9][0-9]{0,9}$")

# Dossiers SFS de partage ou de collection : ils ne nomment pas le créateur.
GENERIC_FOLDERS = {
    "sliders",
    "random (no specified folder)",
    "skin details",
    ".aimee urban cc",
    "shoes- urban male",
}

# Corrections de nom : ancien nom → (nom canonique, alias conservés).
CREATOR_RENAMES = {
    "MB": ("Magic Bot", ("MB", "MADMAN")),
    "d r e a m g i r l": ("dreamgirl", ("d r e a m g i r l", "dream girl", "dreamg_irl")),
}
CANONICAL_ALIASES = {new: aliases for new, aliases in CREATOR_RENAMES.values()}

# Graphie publique des créateurs déduits d’un dossier SFS (clé = nom compact).
DISPLAY = {
    "pralinesims": "Pralinesims",
    "obscurussims": "Obscurus Sims",
    "kikovanity": "Kikovanity",
    "sentate": "Sentate",
    "anto": "Anto",
    "archivefaction": "archivefaction",
    "darte77": "Darte77",
    "goppolsme": "GoppolsMe",
    "babyetears": "Babyetears",
    "redheadsims": "Redheadsims",
    "serenity": "Serenity",
    "simpliciaty": "Simpliciaty",
    "sonyasims": "SonyaSims",
    "miiko": "Miiko",
    "poyopoyo": "POYOPOYO",
    "sims3melancholic": "sims3melancholic",
}


def strip_accents(value: str) -> str:
    text = unicodedata.normalize("NFKD", str(value or ""))
    return "".join(ch for ch in text if not unicodedata.combining(ch)).lower()


def compact(value: str) -> str:
    return re.sub(r"[\W_]+", "", strip_accents(value), flags=re.UNICODE)


def clean_folder(title: str) -> str:
    return re.sub(r"\s+cc\s*$", "", str(title or "").strip(), flags=re.I)


def folder_key(title: str) -> str:
    return compact(clean_folder(title))


def norm_name(value: str) -> str:
    text = unicodedata.normalize("NFKD", str(value or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "", text)


def creator_aliases(row: dict) -> list[str]:
    aliases = row.get("creatorAliases")
    return [str(a) for a in aliases if isinstance(a, str) and a] if isinstance(aliases, list) else []


def add_aliases(row: dict, aliases) -> None:
    current = creator_aliases(row)
    merged = list(current)
    for alias in aliases:
        if alias and alias not in merged:
            merged.append(alias)
    if merged:
        row["creatorAliases"] = merged


def folder_proves_creator(folder_title: str, creator: str, aliases=()) -> bool:
    """Le dossier nomme exactement le créateur : même nom après retrait des espaces, accents et ponctuation."""
    if not folder_title or not creator or creator == UNKNOWN:
        return False
    key = folder_key(folder_title)
    if not key:
        return False
    return any(name and name != UNKNOWN and folder_key(name) == key for name in (creator, *aliases))


def infer_creator(folder_title: str, alias_map: dict) -> str:
    """Créateur prouvé par le dossier SFS. Aucune correspondance par morceau de mot."""
    raw = re.sub(r"\s+", " ", str(folder_title or "").strip().lower())
    if not raw or raw in GENERIC_FOLDERS:
        return ""
    key = folder_key(folder_title)
    if key in alias_map:
        return alias_map[key]
    if key in DISPLAY:
        return DISPLAY[key]
    return clean_folder(folder_title)


def proof_problem(entry: dict, filename: str, kind: str) -> str:
    """Vérifie la preuve d’une correspondance avant d’écrire le lien."""
    if kind == "exact":
        return "" if entry.get("filename") == filename else "nom de fichier différent"
    sfs_name = str(entry.get("sfs_name") or "")
    if not sfs_name:
        return "sfs_name manquant"
    typ = entry.get("type")
    if typ == "meme_niveau":
        if not sfs_name.lower().endswith(".package"):
            return "fichier .package attendu"
        if norm_name(sfs_name) != norm_name(filename):
            return "noms différents"
        return ""
    if typ == "archive":
        if not re.search(r"\.(zip|rar)$", sfs_name, re.I):
            return "archive .zip ou .rar attendue"
        strip_ext = lambda name: re.sub(r"\.(package|zip|rar)$", "", name, flags=re.I)
        archive_stem = norm_name(strip_ext(sfs_name))
        package_stem = norm_name(strip_ext(filename))
        if not archive_stem or not package_stem or not package_stem.startswith(archive_stem):
            return "l’archive ne porte pas le nom du paquet"
        return ""
    return f"type inconnu : {typ!r}"


def matches_groups(data: dict):
    jetons = data.get("j etons")
    if jetons is None:
        jetons = data.get("jetons", {})
    return (("exact", data.get("exact", {}), "exact"), ("jetons", jetons, "jeton"))


def validate_matches(data: dict) -> list[str]:
    errors = []
    if not isinstance(data, dict):
        return ["sfs-matches.json doit contenir un objet"]
    if "exact" not in data or not isinstance(data["exact"], dict):
        errors.append("groupe « exact » manquant")
    if not isinstance(data.get("j etons", data.get("jetons")), dict):
        errors.append("groupe « j etons » manquant")
    seen = set()
    for group_name, entries, kind in matches_groups(data):
        for item_id, entry in entries.items():
            label = f"{group_name}/{item_id}"
            if item_id in seen:
                errors.append(f"{label} : fiche en double")
            seen.add(item_id)
            if not re.match(r"^[0-9a-f]{8,32}$", str(item_id)):
                errors.append(f"{label} : identifiant de fiche invalide")
            if not isinstance(entry, dict):
                errors.append(f"{label} : objet attendu")
                continue
            if not str(entry.get("filename") or "").strip():
                errors.append(f"{label} : filename manquant")
            if not SFS_ID_RE.match(str(entry.get("id") or "")):
                errors.append(f"{label} : id SFS invalide")
            if not re.match(r"^[1-9][0-9]{0,9}$", str(entry.get("folder") or "")):
                errors.append(f"{label} : dossier SFS invalide")
            if not str(entry.get("folder_title") or "").strip():
                errors.append(f"{label} : folder_title manquant")
            if not str(entry.get("preuve") or "").strip():
                errors.append(f"{label} : preuve manquante")
            if kind == "exact":
                if entry.get("type") or entry.get("sfs_name"):
                    errors.append(f"{label} : champ réservé aux jetons")
            else:
                if entry.get("type") not in ("archive", "meme_niveau"):
                    errors.append(f"{label} : type de jeton inconnu")
                problem = proof_problem(entry, str(entry.get("filename") or ""), kind)
                if problem:
                    errors.append(f"{label} : {problem}")
    return errors


def load_chunks():
    chunks = []
    for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
        lines = [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        chunks.append((path, [json.loads(line) for line in lines]))
    return chunks


def apply_records(records: list[dict], data: dict) -> dict:
    """Applique noms corrigés, champ SFS, lien direct et créateur déduit. Modifie `records` en place."""
    renamed = Counter()
    for row in records:
        creator = row.get("creator")
        if creator in CREATOR_RENAMES:
            new, aliases = CREATOR_RENAMES[creator]
            row["creator"] = new
            add_aliases(row, aliases)
            renamed[new] += 1
        elif creator in CANONICAL_ALIASES:
            add_aliases(row, CANONICAL_ALIASES[creator])

    alias_map = {}
    for row in records:
        creator = row.get("creator")
        if not creator or creator == UNKNOWN:
            continue
        alias_map.setdefault(compact(creator), creator)
        for alias in creator_aliases(row):
            alias_map.setdefault(compact(alias), creator)

    by_id = {row["id"]: row for row in records}
    inferred = Counter()
    sources = Counter()
    archives = 0
    matched = 0
    for group_name, entries, kind in matches_groups(data):
        for item_id, entry in entries.items():
            row = by_id.get(item_id)
            if not row:
                raise SystemExit(f"{group_name}/{item_id} : fiche absente du catalogue")
            if row.get("filename") != entry.get("filename"):
                raise SystemExit(f"{group_name}/{item_id} : le nom de fichier du catalogue ne correspond plus")
            problem = proof_problem(entry, str(row.get("filename") or ""), kind)
            if problem:
                raise SystemExit(f"{group_name}/{item_id} : preuve refusée ({problem})")
            if row.get("creator") in ("", UNKNOWN):
                name = infer_creator(str(entry.get("folder_title") or ""), alias_map)
                if name:
                    row["creator"] = name
                    if row.get("status") == "unknown":
                        row["status"] = "lead"
                    inferred[name] += 1
            source = "creator" if folder_proves_creator(
                str(entry.get("folder_title") or ""), row.get("creator", ""), creator_aliases(row)
            ) else "third-party"
            archive = entry.get("type") == "archive"
            sfs = {"id": str(entry["id"]), "source": source, "url": SFS_URL.format(id=entry["id"]), "archive": archive}
            if archive:
                sfs["format"] = re.search(r"\.(zip|rar)$", str(entry["sfs_name"]), re.I).group(1).lower()
                archives += 1
            row["sfs"] = sfs
            label = "Télécharger l’archive sur SimFileShare" if archive else "Télécharger sur SimFileShare"
            links = [l for l in row.get("links", []) if l.get("kind") != "sfs-download"]
            links.append({"label": label, "url": sfs["url"], "kind": "sfs-download"})
            row["links"] = links
            sources[source] += 1
            matched += 1

    remaining_unknown = sum(
        1 for _, entries, _ in matches_groups(data) for item_id in entries if by_id[item_id].get("creator") == UNKNOWN
    )
    return {
        "matched": matched,
        "sources": sources,
        "archives": archives,
        "inferred": inferred,
        "renamed": renamed,
        "remaining_unknown": remaining_unknown,
    }


def print_report(report: dict) -> None:
    print(f"fiches avec correspondance SFS : {report['matched']}")
    print(f"  fichiers du créateur : {report['sources'].get('creator', 0)}")
    print(f"  fichiers d’un tiers : {report['sources'].get('third-party', 0)}")
    print(f"  archives (ZIP ou RAR) : {report['archives']} fiches")
    print(f"créateurs déduits du dossier SFS : {sum(report['inferred'].values())} fiches")
    for name, count in report["inferred"].most_common():
        print(f"  {name} ({count})")
    for name, count in report["renamed"].items():
        print(f"nom corrigé vers « {name} » : {count} fiches")
    print(f"« Non identifié » restants parmi les fiches SFS : {report['remaining_unknown']}")


def write_chunks(chunks, records_by_id) -> int:
    changed = 0
    for path, rows in chunks:
        out = [json.dumps(records_by_id[row["id"]], ensure_ascii=False, separators=(",", ":")) for row in rows]
        text = "\n".join(out) + "\n"
        if path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8", newline="\n")
            changed += 1
    return changed


def check(records: list[dict], data: dict) -> list[str]:
    expected = copy.deepcopy(records)
    apply_records(expected, data)
    current_by_id = {row["id"]: row for row in records}
    problems = []
    for row in expected:
        now = current_by_id[row["id"]]
        if now.get("creator") != row.get("creator"):
            problems.append(f"{row['id']} : créateur non appliqué ({now.get('creator')!r} au lieu de {row.get('creator')!r})")
        if now.get("creatorAliases") != row.get("creatorAliases"):
            problems.append(f"{row['id']} : alias de créateur non appliqués")
        if now.get("sfs") != row.get("sfs"):
            problems.append(f"{row['id']} : champ sfs non appliqué")
        current_links = [l for l in now.get("links", []) if l.get("kind") == "sfs-download"]
        expected_links = [l for l in row.get("links", []) if l.get("kind") == "sfs-download"]
        if current_links != expected_links:
            problems.append(f"{row['id']} : lien sfs-download non appliqué")
    return problems


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Applique les correspondances SimFileShare au catalogue Oobega")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    data = json.loads(MATCHES_PATH.read_text(encoding="utf-8"))
    errors = validate_matches(data)
    if errors:
        raise SystemExit("scripts/sfs-matches.json invalide :\n  " + "\n  ".join(errors))

    chunks = load_chunks()
    records = [row for _, rows in chunks for row in rows]
    if args.check:
        problems = check(records, data)
        if problems:
            raise SystemExit("Correspondances SFS non appliquées :\n  " + "\n  ".join(problems[:20]))
        applied = sum(1 for row in records if row.get("sfs"))
        print(f"OK : {applied} fiches avec champ SFS et lien direct, noms de créateurs appliqués")
        return 0

    report = apply_records(records, data)
    print_report(report)
    if args.dry_run:
        return 0
    by_id = {row["id"]: row for row in records}
    changed = write_chunks(chunks, by_id)
    print(f"catalogue mis à jour : {changed} fichier(s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
