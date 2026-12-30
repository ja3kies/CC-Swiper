#!/usr/bin/env python3
"""Pages statiques lisibles sans JavaScript : catalogue/, sitemap.xml, llms.txt. Sortie stable."""
import hashlib
import json
import re
import sys
import unicodedata
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Adresse publique : une seule source, site.config.json (voir scripts/set_domain.py).
CONFIG = ROOT / "site.config.json"
SITE = json.loads(CONFIG.read_text(encoding="utf-8"))["url"] if CONFIG.exists() else "https://ja3kies.github.io/CC-Swiper/"
RAW = "https://raw.githubusercontent.com/ja3kies/CC-Swiper/main/"
CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"


def num(n):
    """Nombre avec espace entre les milliers, comme sur le site (« 5 084 »)."""
    return f"{n:,}".replace(",", " ")


def slug(name):
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")[:60]
    # L’empreinte départage les noms proches ou sans lettres latines.
    return f"{base or 'createur'}-{hashlib.sha256(name.encode()).hexdigest()[:6]}"


def page(title, description, path, body):
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{SITE}{path}">
<link rel="icon" type="image/svg+xml" href="../assets/icon.svg">
<link rel="stylesheet" href="../assets/styles.css">
</head>
<body>
<main class="wrap static">
<p><a href="../">Oobega</a> · <a href="./">Tous les créateurs</a></p>
{body}
</main>
</body>
</html>
"""


def link_of(item):
    """La page du CC d’abord, sinon le premier lien connu ; http(s) seulement."""
    links = [l for l in item.get("links", []) if str(l.get("url", "")).startswith(("https://", "http://"))]
    best = next((l for l in links if l.get("kind") == "cc-page"), links[0] if links else None)
    return best and best["url"]


def build(records):
    """Renvoie {chemin relatif: contenu}."""
    creators = {}
    for item in records:
        creators.setdefault(item.get("creator") or "Non identifié", []).append(item)
    files, rows = {}, []
    for name in sorted(creators, key=str.casefold):
        items = sorted(creators[name], key=lambda i: (i.get("title", "").casefold(), i.get("id", "")))
        path = f"catalogue/{slug(name)}.html"
        lines = []
        for item in items:
            title = escape(item.get("title") or item.get("filename") or "Sans titre")
            url = link_of(item)
            if url:
                title = f'<a href="{escape(url)}" rel="nofollow noopener">{title}</a>'
            kind = " · ".join(filter(None, [item.get("category"), item.get("subcategory")]))
            lines.append(f"<li>{title} <small>{escape(kind)}</small></li>")
        n = f"{num(len(items))} CC Sims 4"
        files[path] = page(f"{name} — CC Sims 4 | Oobega", f"{n} de {name} : titres, types et pages de téléchargement.", path,
                           f"<h1>{escape(name)}</h1>\n<p>{n}</p>\n<ul>\n" + "\n".join(lines) + "\n</ul>")
        rows.append(f'<li><a href="{path.split("/")[1]}">{escape(name)}</a> <small>{num(len(items))}</small></li>')
    files["catalogue/index.html"] = page(
        "Créateurs de CC Sims 4 | Oobega", f"{num(len(records))} CC Sims 4 classés par créateur.", "catalogue/",
        f"<h1>Créateurs de CC Sims 4</h1>\n<p>{num(len(records))} pièces, {len(rows)} créateurs.</p>\n<ul>\n" + "\n".join(rows) + "\n</ul>")
    urls = ["", "confidentialite.html", "signaler.html"] + [p.removesuffix("index.html") for p in sorted(files)]
    files["sitemap.xml"] = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                            + "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    return files


def differences(files, root=ROOT):
    """Pages absentes, différentes ou en trop par rapport à ce qui est généré."""
    stale = []
    for path, text in sorted(files.items()):
        target = root / path
        try:
            current = target.read_text(encoding="utf-8")
        except OSError:
            current = None
        if current != text:
            stale.append(path)
    out = root / "catalogue"
    if out.is_dir():
        for old in sorted(out.glob("*.html")):
            if f"catalogue/{old.name}" not in files:
                stale.append(f"catalogue/{old.name}")
    return stale


def main(argv=None):
    args = list(sys.argv[1:] if argv is None else argv)
    if args and args != ["--check"]:
        raise SystemExit("Usage : python3 scripts/build_seo.py [--check]")
    shards = sorted((ROOT / "assets").glob("catalogue-*.ndjson"))
    records = [json.loads(l) for f in shards for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]
    files = build(records)
    files["llms.txt"] = (
        "# Oobega\n\n> Catalogue français de Custom Content Sims 4 : titres, créateurs, liens vers les pages d’origine.\n\n"
        f"## Pages\n\n- [Créateurs et leurs CC]({SITE}catalogue/)\n- [Application]({SITE})\n\n"
        "## Données brutes (une fiche JSON par ligne)\n\n"
        + "".join(f"- [{f.name}]({RAW}assets/{f.name})\n" for f in shards))
    if args == ["--check"]:
        stale = differences(files)
        if stale:
            shown = ", ".join(stale[:10]) + (f" (+{len(stale) - 10})" if len(stale) > 10 else "")
            print(f"Pages générées périmées ou manquantes : {shown}")
            print("Lance : python3 scripts/sync.py")
            return 1
        print(f"OK : {len(files)} pages générées à jour")
        return 0
    out = ROOT / "catalogue"
    out.mkdir(exist_ok=True)
    for old in out.glob("*.html"):
        if f"catalogue/{old.name}" not in files:
            old.unlink()
    for path, text in files.items():
        (ROOT / path).write_text(text, encoding="utf-8", newline="\n")
    print(f"référencement : {len(files)} fichiers")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
