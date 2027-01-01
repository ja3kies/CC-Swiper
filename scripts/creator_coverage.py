#!/usr/bin/env python3
"""Rapport chiffré : fiches sans page CC, raisons, et plan de récupération sans nouvelle page.

Lecture seule : ne modifie aucun fichier. Usage :
  python3 scripts/creator_coverage.py
  python3 scripts/creator_coverage.py --creators 30
"""
from __future__ import annotations

import argparse
import json
import re
import unicodedata
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SCRIPTS = ROOT / "scripts"
PROFILE_KINDS = ("creator-profile", "creator-shop", "creator-downloads")
UNKNOWN = "Non identifié"
VARIANT_WORDS = {"recolour", "recolor", "retexture", "override", "default", "replacement", "version", "v1", "v2", "v3", "v4", "v5"}
GENERIC_PREFIXES = {"accessoire", "accessoires", "cheveu", "cheveux", "coiffure", "eyelash", "eyelashes", "hair", "makeup", "maquillage",
                    "mod", "mods", "pose", "poses", "preset", "presets", "robe", "sim", "sims", "skin", "skins", "year", "collection", "pack", "set"}
SUFFIXES = re.compile(r"(hat|fixed|v\d+|recolou?r|recolour|override|default|left|right|size|ns|mm|bg|hq|merged|update|version|child|toddler|infant|dup|package|ts4script)$")


def strip_accents(value):
    return "".join(ch for ch in unicodedata.normalize("NFKD", str(value or "")) if not unicodedata.combining(ch)).lower()


def compact(value):
    return re.sub(r"[^a-z0-9]", "", strip_accents(value))


def stem(value):
    text = re.sub(r"\.(package|ts4script)$", "", str(value or ""), flags=re.I).lower()
    text = re.sub(r"\([^)]*\)", "", text)
    text = re.sub(r"\[[^\]]*\]", "", text)
    return re.sub(r"[^a-z0-9]+", "", text)


def stem_variants(value):
    text = stem(value)
    while True:
        trimmed = SUFFIXES.sub("", text)
        if trimmed == text:
            return text
        text = trimmed


def title_prefix(title):
    clean = re.sub(r"^\s*(?:\[[^\]]+\]|【[^】]+】)\s*", "", str(title or ""))
    clean = re.sub(r"^création\s+[^—–-]+\s*[—–-]\s*", "", clean, flags=re.I)
    words = [word for word in re.split(r"[^\w]+", strip_accents(clean)) if word]
    while words and (words[-1] in VARIANT_WORDS or re.fullmatch(r"v\d+", words[-1]) or words[-1].isdigit()):
        words.pop()
    meaningful = [word for word in words if len(word) >= 3]
    if len(meaningful) >= 2 and meaningful[0] not in GENERIC_PREFIXES and not meaningful[0][0].isdigit():
        return " ".join(meaningful[:2])
    return ""


def common_title(items):
    names = [re.sub(r"^\s*(?:\[[^\]]+\]|【[^】]+】)\s*", "", str(item.get("title") or "")) for item in items]
    names = [re.sub(r"^création\s+[^—–-]+\s*[—–-]\s*", "", name, flags=re.I) for name in names]
    rows = [name.split() for name in names]
    count = 0
    while all(count < len(row) for row in rows) and len({strip_accents(row[count]) for row in rows}) == 1:
        count += 1
    return " ".join(rows[0][:count]) if count >= 2 else (names[0] if names else "")


def group_kits(records, has_page):
    """Même règle que assets/js/core/creator-kits.js : page partagée, puis préfixe de titre."""
    kits = []
    by_creator = defaultdict(list)
    for record in records:
        by_creator[record.get("creator")].append(record)
    for creator, items in by_creator.items():
        assigned = set()
        by_page = defaultdict(list)
        for item in items:
            pages = [link["url"] for link in item.get("links", []) if link.get("kind") == "cc-page" and link.get("url")]
            for url in dict.fromkeys(pages):
                by_page[url].append(item)
        for url, rows in by_page.items():
            if len(rows) < 2:
                continue
            kits.append({"title": common_title(rows), "url": url, "items": rows})
            assigned.update(item["id"] for item in rows)
        by_title = defaultdict(list)
        for item in items:
            if item["id"] in assigned:
                continue
            prefix = title_prefix(item.get("title"))
            if prefix:
                by_title[prefix].append(item)
        for prefix, rows in by_title.items():
            if len(rows) >= 2:
                kits.append({"title": common_title(rows), "url": "", "items": rows})
    return kits


def url_slugs(url):
    slugs = set()
    try:
        parsed = urllib.parse.urlparse(url)
        host = parsed.netloc.replace("www.", "").lower()
        parts = [part for part in parsed.path.strip("/").lower().split("/") if part]
        if host.endswith(".tumblr.com"):
            slugs.add(host[:-11].replace("-", ""))
        if "patreon.com" in host and parts:
            seg = parts[1] if parts[0] in ("cw", "c") and len(parts) > 1 else parts[0]
            if seg not in ("posts", "collection", "home"):
                slugs.add(seg.replace("-", "").replace("_", ""))
        if "curseforge.com" in host and parts[:1] == ["members"] and len(parts) > 1:
            slugs.add(parts[1].replace("-", "").replace("_", ""))
        if host == "tumblr.com" and parts:
            slugs.add(parts[0].replace("-", "").replace("_", ""))
    except ValueError:
        pass
    return slugs


def main(argv=None):
    parser = argparse.ArgumentParser(description="Rapport de couverture des pages créateur")
    parser.add_argument("--creators", type=int, default=20)
    args = parser.parse_args(argv)

    records = []
    for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                records.append(json.loads(line))
    by_id = {record["id"]: record for record in records}
    has_page = lambda record: any(link.get("kind") == "cc-page" for link in record.get("links", []))
    has_profile = lambda record: any(link.get("kind") in PROFILE_KINDS for link in record.get("links", []))
    no_page = [record for record in records if not has_page(record)]
    paged = [record for record in records if has_page(record)]
    no_page_ids = {record["id"] for record in no_page}

    aliases = (json.loads((SCRIPTS / "creator-aliases.json").read_text(encoding="utf-8")).get("aliases") or {}) if (SCRIPTS / "creator-aliases.json").exists() else {}
    alias_target = {key: entry["creator"] for key, entry in aliases.items()}

    profile_by_creator = defaultdict(bool)
    for record in records:
        if has_profile(record):
            profile_by_creator[record["creator"]] = True
    for entry in json.loads((SCRIPTS / "creator-profiles.json").read_text(encoding="utf-8")).get("creators", {}):
        pass
    profiles_source = json.loads((SCRIPTS / "creator-profiles.json").read_text(encoding="utf-8")).get("creators") or {}
    for key in profiles_source:
        profile_by_creator[alias_target.get(key, key)] = True

    print(f"catalogue : {len(records)} fiches ; {len(paged)} avec page CC ; {len(no_page)} sans page CC")
    unknown = [record for record in no_page if record["creator"] == UNKNOWN]
    named = [record for record in no_page if record["creator"] != UNKNOWN]
    print(f"  dont {len(unknown)} fiches sans créateur identifié et {len(named)} fiches avec un créateur nommé ({len({r['creator'] for r in named})} créateurs)")

    # Alias : clés de creator-profiles.json qui visent un créateur nommé du catalogue.
    named_creators = {record["creator"] for record in named}
    alias_creators = {alias_target[key] for key in alias_target if key in profiles_source and alias_target[key] in named_creators}
    alias_ids = {record["id"] for record in named if record["creator"] in alias_creators and not has_profile(record)}
    alias_detail = Counter(record["creator"] for record in named if record["id"] in alias_ids)

    # Doublons / variantes d'une fiche déjà pourvue.
    paged_files = {stem(record["filename"]) for record in paged}
    paged_titles = {stem_variants(record["title"]) for record in paged}
    duplicate_ids = {record["id"] for record in no_page if stem(record["filename"]) in paged_files or stem_variants(record["title"]) in paged_titles}

    # Regroupements par kit : un kit partage une page officielle ou un préfixe de titre.
    kit_ids = set()
    for kit in group_kits(records, has_page):
        if any(has_page(item) for item in kit["items"]) and any(not has_page(item) for item in kit["items"]):
            kit_ids.update(item["id"] for item in kit["items"] if not has_page(item))

    # Regroupement des fiches sans créateur vers une page déjà enregistrée.
    urls = {link["url"] for record in records for link in record.get("links", []) if link.get("kind") in PROFILE_KINDS + ("cc-page",)}
    for path in ("cc-pages-found.json", "cc-pages.json"):
        file = SCRIPTS / path
        if file.exists():
            for entry in json.loads(file.read_text(encoding="utf-8")):
                if entry.get("url"):
                    urls.add(entry["url"])
    slug_urls = defaultdict(set)
    for url in urls:
        for slug in url_slugs(url):
            if len(slug) >= 4:
                slug_urls[slug] |= {url}
    regroup_ids = set()
    for record in unknown:
        name = re.sub(r"\.(package|ts4script)$", "", record["filename"], flags=re.I)
        tokens = [token for token in re.split(r"[\s_\-.()\[\]【】]+", name) if token]
        flat = compact(name)
        if any(len(compact(token)) >= 4 and compact(token) in slug_urls for token in tokens) or any(len(slug) >= 5 and flat.startswith(slug) for slug in slug_urls):
            regroup_ids.add(record["id"])

    pages_by_creator = Counter(record["creator"] for record in records if has_page(record))
    zero_page = {record["creator"] for record in named if not pages_by_creator.get(record["creator"])}
    zero_both = sorted({record["creator"] for record in named if record["creator"] in zero_page and not profile_by_creator.get(record["creator"]) and record["creator"] not in alias_creators})
    zero_both_ids = {record["id"] for record in named if record["creator"] in zero_both}

    named_profile_ids = {record["id"] for record in named if has_profile(record)}
    named_dup = duplicate_ids & {r["id"] for r in named}
    named_kit = kit_ids & {r["id"] for r in named}
    named_rest = {r["id"] for r in named} - named_profile_ids - alias_ids - zero_both_ids - named_dup - named_kit

    def extra(label, ids, universe):
        new = ids & universe
        universe -= new
        print(f"  {len(new):5}  {label}")
        return universe

    print("\nrépartition (exclusive) :")
    print(f"  {len(unknown):5}  créateur non identifié")
    unknown_left = {r["id"] for r in unknown}
    for label, ids in (("dont regroupement possible (nom de fichier → page déjà enregistrée)", regroup_ids),
                       ("dont regroupement par kit (page existante d'un kit)", kit_ids),
                       ("dont doublon ou variante d'une fiche avec page", duplicate_ids)):
        new = ids & unknown_left
        unknown_left -= new
        print(f"  {len(new):5}    {label}")
    print(f"  {len(unknown_left):5}  dont reste sans indice")
    named_left = set(r["id"] for r in named)
    rows = [("profil créateur déjà lié sur la fiche", named_profile_ids), ("alias manquant / clé de profil cassée", alias_ids),
            ("créateur sans page (nommé, aucune page CC ni profil)", zero_both_ids), ("doublon ou variante d'une fiche avec page", named_dup),
            ("regroupement par kit (page existante d'un kit)", named_kit)]
    for label, ids in rows:
        new = ids & named_left
        named_left -= new
        print(f"  {len(new):5}  {label}")
    print(f"  {len(named_left):5}  page introuvable (créateur avec pages ailleurs)")
    print(f"  total : {len(no_page)}")

    print(f"\npages créateur à créer (créateurs nommés sans page CC ni profil, hors alias) : {len(zero_both)} créateurs, {len(zero_both_ids)} fiches")
    print("  " + ", ".join(zero_both))
    print(f"alias à corriger (creator-aliases.json) : {len(alias_creators)} créateurs, {len(alias_ids)} fiches  →  " + ", ".join(f"{k} ({v})" for k, v in alias_detail.most_common()))
    print(f"regroupement vers une page déjà enregistrée : {len(regroup_ids)} fiches")

    # Plan cumulé (sans nouvelle page).
    order = [("profil créateur déjà lié", named_profile_ids),
             ("alias / clé de profil", alias_ids),
             ("regroupement vers page enregistrée", regroup_ids),
             ("kit avec page existante", kit_ids),
             ("doublon ou variante", duplicate_ids)]
    print("\nplan cumulé, sans nouvelle page :")
    done = set()
    for label, ids in order:
        new = ids - done
        done |= ids
        print(f"  +{len(new):4}  → {len(done):4} récupérées, reste {len(no_page_ids - done):4}   ({label})")

    counts = Counter(record["creator"] for record in no_page if record["creator"] != UNKNOWN)
    print(f"\ntop {args.creators} créateurs sans page :")
    for name, number in counts.most_common(args.creators):
        pages = pages_by_creator.get(name, 0)
        print(f"  {number:4}  {name}  (pages ailleurs : {pages})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
