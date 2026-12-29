#!/usr/bin/env python3
"""Aligne l’écriture des noms (créateurs, CC) sur leurs pages publiques.

Le catalogue n’est pas modifié : le résultat va dans assets/creator-pages.json.
Un nom qui ne ressemble plus à l’ancien n’est jamais appliqué : il est listé pour relecture."""
import html
import json
import re
import time
import urllib.parse
from collections import Counter
from pathlib import Path

import harvest_creator_previews as h

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "creator-pages.json"
REPORT = ROOT / "docs" / "NOMS-A-VERIFIER.md"


def clean_title(text):
    text = html.unescape(str(text or "")).strip()
    text = re.sub(r"\s*[|–—-]\s*(Patreon|Tumblr|CurseForge|The Sims Resource|Boosty)\b.*$", "", text, flags=re.I)
    text = re.sub(r"^\s*(\[[^\]]*\]\s*)+", "", text)
    return re.sub(r"\s+(by|from)\s+.+$", "", text, flags=re.I).strip()[:120]


def same_creator(old, new):
    """Même nom, écrit autrement (casse, espaces, ponctuation)."""
    return bool(h.compact(old)) and h.compact(old) == h.compact(new)


def same_cc(old, new):
    """Même CC : même nom, ou l’ancien complété de deux mots au plus (versions conservées)."""
    if same_creator(old, new):
        return True
    a, b = h.norm(old).split(), h.norm(new).split()
    return bool(a) and set(a) <= set(b) and len(b) - len(a) <= 2 and \
        re.findall(r"\d+", h.norm(old)) == re.findall(r"\d+", h.norm(new))


def page_title(url):
    if not h.robots_allows(url):
        return ""
    text = h._get_text(url, retries=1) or ""
    found = re.search(r'<meta[^>]+property=["\']og:title["\'][^>]+content=(["\'])(.*?)\1', text, re.S)
    time.sleep(0.5)
    return clean_title(found.group(2)) if found else ""


def blog_title(blog):
    url = f"https://{blog}.tumblr.com/api/read/json?num=1"
    if not h.robots_allows(url):
        return ""
    found = re.search(r"var tumblr_api_read = (\{.*\});?\s*$", h._get_text(url, retries=1) or "", re.S)
    time.sleep(0.5)
    try:
        return html.unescape(json.loads(found.group(1))["tumblelog"]["title"]).strip() if found else ""
    except (ValueError, KeyError, TypeError):
        return ""


def cc_url(record):
    return next((l["url"] for l in record.get("links") or [] if l.get("kind") == "cc-page"), "")


def refresh(records, previous, title_of=page_title, blog_name=blog_title):
    # On repart du résultat précédent : une page momentanément illisible ne fait rien perdre.
    creators, titles, review = dict(previous.get("creators", {})), dict(previous.get("titles", {})), []
    shared = Counter(cc_url(r) for r in records)
    for record in records:
        url = cc_url(record)
        if not url or shared[url] > 1:
            continue  # billet de lot : son titre ne nomme pas une seule pièce
        new = title_of(url)
        if not new or new == record["title"]:
            continue
        if same_cc(record["title"], new):
            titles[record["id"]] = new
        else:
            review.append(f"- CC « {record['title']} » → « {new} » : {url}")
    blogs = {}
    for record in records:
        for blog in h.tumblr_blogs(record):
            blogs.setdefault(record["creator"], blog)
    for name, blog in sorted(blogs.items()):
        new = blog_name(blog)
        if new and new != name:
            if same_creator(name, new):
                creators[name] = new
            else:
                review.append(f"- Créateur « {name} » : titre du blog « {new} » : https://{blog}.tumblr.com/")
    return {"creators": creators, "titles": titles}, review


def main():
    records = [json.loads(line) for path in sorted(ROOT.glob("assets/catalogue-*.ndjson"))
               for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    result, review = refresh(records, json.loads(OUT.read_text(encoding="utf-8")))
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    REPORT.write_text("# Noms à vérifier à la main\n\n" + "\n".join(review) + "\n", encoding="utf-8", newline="\n")
    print(f"créateurs : {len(result['creators'])} ; CC : {len(result['titles'])} ; à vérifier : {len(review)}")


if __name__ == "__main__":
    main()
