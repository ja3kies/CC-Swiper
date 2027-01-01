#!/usr/bin/env python3
"""Ramasse les données sims4mods.cc (llms-full.txt) et écrit l'inbox des previews manquantes.

- Vérifie robots.txt d'sims4mods.cc : les /llms-full.txt sont autorisées (groupes IA/social).
- Parse les items : nom, page item, créateur, catégorie/sous-rayon, démographie, source (URL de publication Patreon).
- Pour chaque fiche sans lien cc-page, cherche une correspondance stricte :
  créateur identique après normalisation ET titre strictement identique après normalisation.
- Les correspondances strictes sont ajoutées à scripts/cc-pages.json (preuve : URL de la page item).
- Pour celles aussi sans aperçu, on récupère image (og:image) et date de publication
  (article:published_time) sur la page item ; l'image doit être sur un hôte approuvé
  (règle de scripts/validate_catalogue.py) pour aller dans l'inbox.

Usage : python scripts/harvest_sim4mods.py
"""
from __future__ import annotations

import json
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

from preview_match import norm

ROOT = Path(__file__).resolve().parents[1]
ROBOTS_URL = "https://sims4mods.cc/robots.txt"
LLMS_URL = "https://sims4mods.cc/llms-full.txt"
CATALOGUE_GLOB = "assets/catalogue-*.ndjson"
CC_PAGES_PATH = ROOT / "scripts" / "cc-pages.json"
INBOX_PATH = ROOT / "scripts" / "inbox" / "patreon-previews.json"
REQUEST_TIMEOUT = 25.0
USER_AGENT = "OobegaCCResearchBot/0.1 (static build enrichment; local project)"

ITEM_RE = re.compile(r"^- \[(?P<name>.+?)\]\((?P<url>.+?)\) — (?P<rest>.+)$")
OG_IMAGE_RE = re.compile(r'<meta property="og:image" content="([^"]+)"')
PUBLISHED_RE = re.compile(r'<meta property="article:published_time" content="([^"]+)"')

# Règle projet (voir scripts/validate_catalogue.py) : seuls certains hôtes sont approuvés pour une image de preview.
APPROVED_PREVIEW_HOSTS = (
    "seoul-soul.com",
    "tumblr.com",
    "patreonusercontent.com",
    "patreon.com",
    "forgecdn.net",
    "curseforge.com",
    "wixstatic.com",
    "kijiko-catfood.com",
)


def _get(url: str, timeout: float = REQUEST_TIMEOUT) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", "replace")


def robots_allows(url: str) -> bool:
    """Vérifie via robots.txt que l'URL demandée est autorisée pour l'agent générique '*'."""
    try:
        lines = _get(ROBOTS_URL).splitlines()
    except Exception:
        return False
    rules: list[tuple[str, bool, str]] = []  # (agent, allow, path)
    current: str | None = None
    for raw in lines:
        line = raw.strip()
        if line.startswith("User-agent:"):
            current = line.split(":", 1)[1].strip()
        elif line.startswith("Allow:") or line.startswith("Disallow:"):
            directive = line.split(":", 1)[1].strip()
            parts = directive.split(None, 1)
            path = parts[0] if parts else ""
            rules.append((current, line.startswith("Allow:"), path))
    for agent, allow, path in rules:
        if agent not in ("*", None):
            continue
        if not path or path == "/":
            if allow:
                return True
            continue
        if url == path or url.startswith(path.rstrip("/")):
            return allow
    return True


def load_items() -> list[dict]:
    text = _get(LLMS_URL)
    items = []
    for line in text.splitlines():
        line = line.strip()
        m = ITEM_RE.match(line)
        if not m:
            continue
        name = m.group("name")
        url = m.group("url")
        rest = m.group("rest")
        parts = re.split(r"\s+—\s+", rest, maxsplit=1)
        if len(parts) < 2:
            continue
        meta, tail = parts[0], parts[1]
        f = meta.split(" | ")
        if len(f) < 2:
            continue
        creator = f[0].strip()
        src = re.search(r"source: (\S+)", tail)
        if not src:
            continue
        items.append({"name": name, "url": url, "creator": creator, "source": src.group(1)})
    return items


def load_records() -> list[dict]:
    records = []
    for path in sorted(ROOT.glob(CATALOGUE_GLOB)):
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                records.append(json.loads(line))
    return records


def has_cc_page(record: dict) -> bool:
    return any(link.get("kind") == "cc-page" for link in (record.get("links") or []))


def has_preview(record: dict) -> bool:
    return bool(record.get("previewUrl"))


def item_meta(url: str) -> dict:
    """Image (og:image) et date de publication (article:published_time) sur la page item."""
    try:
        text = _get(url)
    except Exception:
        return {"imageUrl": None, "publishedAt": None}
    og = OG_IMAGE_RE.search(text)
    dt = PUBLISHED_RE.search(text)
    return {
        "imageUrl": og.group(1) if og else None,
        "publishedAt": dt.group(1) if dt else None,
    }


def find_strict_match(record: dict, by_creator: dict[str, list[dict]]) -> dict | None:
    """Correspondance stricte : créateur identique (normalisé) et titre identique (normalisé)."""
    cands = by_creator.get(norm(record.get("creator") or ""), [])
    title = norm(record.get("title") or "")
    for it in cands:
        if norm(it["name"]) == title:
            return it
    return None


def load_cc_pages() -> list[dict]:
    return json.loads(CC_PAGES_PATH.read_text(encoding="utf-8"))


def cc_entry_exists(entries: list[dict], creator: str, piece: str) -> bool:
    for e in entries:
        if e.get("creator") == creator and e.get("piece") == piece:
            return True
    return False


def main() -> int:
    if not robots_allows(LLMS_URL):
        print("robots.txt de sims4mods.cc n'autorise pas llms-full.txt", file=sys.stderr)
        return 1
    items = load_items()
    by_creator: dict[str, list[dict]] = {}
    for it in items:
        by_creator.setdefault(norm(it["creator"]), []).append(it)

    entries = []  # inbox : previews manquantes
    cc_entries = load_cc_pages()  # cc-pages.json
    added_cc = []
    skipped = []
    for record in load_records():
        if has_cc_page(record):
            continue
        match = find_strict_match(record, by_creator)
        if not match:
            continue
        key = (record.get("creator"), record.get("title"))
        if not cc_entry_exists(cc_entries, key[0], key[1]):
            cc_entries.append(
                {
                    "creator": record["creator"],
                    "piece": record["title"],
                    "url": match["source"],
                    "source": match["url"],
                }
            )
            added_cc.append(key)
        if has_preview(record):
            continue
        meta = item_meta(match["url"])
        if not meta["imageUrl"] or not meta["publishedAt"]:
            skipped.append({"id": record["id"], "reason": "métadonnées item manquantes"})
            continue
        host = (urlparse(meta["imageUrl"]).hostname or "").lower()
        if host not in APPROVED_PREVIEW_HOSTS:
            skipped.append({"id": record["id"], "reason": f"imageUrl hôte non approuvé: {host}"})
            continue
        entries.append(
            {
                "creator": record["creator"],
                "postTitle": record["title"],
                "postUrl": match["source"],
                "imageUrl": meta["imageUrl"],
                "publishedAt": meta["publishedAt"],
            }
        )

    CC_PAGES_PATH.write_text(json.dumps(cc_entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    INBOX_PATH.parent.mkdir(parents=True, exist_ok=True)
    with INBOX_PATH.open("w", encoding="utf-8", newline="\n") as fh:
        json.dump(entries, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"{len(added_cc)} entrées cc-pages ajoutées à scripts/cc-pages.json")
    print(f"{len(entries)} entrées écrites dans {INBOX_PATH}")
    if skipped:
        print(f"{len(skipped)} correspondances sans image/date complète ou hôte non approuvé")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
