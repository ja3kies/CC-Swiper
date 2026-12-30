#!/usr/bin/env python3
"""Pages statiques lisibles sans JavaScript : catalogue/ (français et anglais), sitemap.xml, llms.txt. Sortie stable."""
import hashlib
import json
import re
import sys
import unicodedata
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
# Adresse publique : une seule source, site.config.json (voir scripts/set_domain.py).
CONFIG = ROOT / "site.config.json"
SITE = json.loads(CONFIG.read_text(encoding="utf-8"))["url"] if CONFIG.exists() else "https://ja3kies.github.io/CC-Swiper/"
RAW = "https://raw.githubusercontent.com/ja3kies/CC-Swiper/main/"
# theme.js est le seul script : même thème clair/sombre et même choix que l’application.
CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"

# Textes des pages, par langue. La version française vit dans catalogue/, l’anglaise dans catalogue/en/.
LANGS = {
    "fr": {
        "dir": "", "html": "fr", "other": "en", "other_label": "English",
        "skip": "Aller au contenu",
        "all_creators": "Tous les créateurs",
        "crumbs": "Fil d’Ariane",
        "app_link": "Voir dans l’application",
        "theme_dark": "Passer au thème sombre",
        "theme_light": "Passer au thème clair",
        "index_title": "Créateurs de CC Sims 4 | Oobega",
        "index_desc": "{n} CC Sims 4 classés par créateur.",
        "index_h1": "Créateurs de CC Sims 4",
        "index_count": "{n} pièces, {c} créateurs.",
        "creator_title": "{name} — CC Sims 4 | Oobega",
        "creator_desc": "{n} de {name} : titres, types et pages de téléchargement.",
        "creator_count": "{n} CC Sims 4",
        "footer": "Oobega — catalogue public de Custom Content Sims 4.",
        "footer_link": "Ouvrir l’application",
    },
    "en": {
        "dir": "en/", "html": "en", "other": "fr", "other_label": "Français",
        "skip": "Skip to content",
        "all_creators": "All creators",
        "crumbs": "Breadcrumb",
        "app_link": "View in the app",
        "theme_dark": "Switch to dark theme",
        "theme_light": "Switch to light theme",
        "index_title": "Sims 4 CC Creators | Oobega",
        "index_desc": "{n} Sims 4 CC sorted by creator.",
        "index_h1": "Sims 4 CC Creators",
        "index_count": "{n} items, {c} creators.",
        "creator_title": "{name} — Sims 4 CC | Oobega",
        "creator_desc": "{n} from {name}: titles, types and download pages.",
        "creator_count": "{n} Sims 4 CC",
        "footer": "Oobega — public catalogue of Sims 4 Custom Content.",
        "footer_link": "Open the app",
    },
}

# Libellés internes du catalogue : jamais affichés (comme dans l’application).
HIDDEN = {"À examiner", "Catégorie à confirmer", "Collection — type à préciser"}
# Types traduits pour les pages anglaises (mêmes mots que l’application).
EN_KIND = {
    "Gameplay": "Gameplay",
    "Interface": "Interface",
    "Cheveux, pilosité & cils": "Hair, body hair & lashes",
    "Vêtements": "Clothing",
    "Vêtements · bas": "Clothing · bottoms",
    "Vêtements · ensembles": "Clothing · outfits",
    "Vêtements · haut": "Clothing · tops",
    "Vêtements · lingerie": "Clothing · lingerie",
    "Peau, visage & morphologie": "Skin, face & body",
    "Accessoires": "Accessories",
    "Chaussures": "Shoes",
    "Scripts & systèmes": "Scripts & systems",
    "UI, overrides & presets": "UI, overrides & presets",
    "Yeux & sourcils": "Eyes & eyebrows",
    "Maquillage & cils": "Makeup & lashes",
    "Ongles": "Nails",
    "Mods de gameplay": "Gameplay mods",
    "Décoration, ingrédients & objets": "Decor, ingredients & objects",
    "Mobilier & décoration": "Furniture & decor",
    "Mobilier & objets fonctionnels": "Functional furniture & objects",
    "Poses & animations": "Poses & animations",
    "Bijoux": "Jewellery",
    "Terrains & constructions": "Lots & buildings",
    "Objet fonctionnel · cuisine": "Functional object · kitchen",
}

ICON_MOON = '<svg class="icon icon-moon" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ICON_SUN = '<svg class="icon icon-sun" aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'


def num(n):
    """Nombre avec espace entre les milliers, comme sur le site (« 5 084 »)."""
    return f"{n:,}".replace(",", " ")


# Règle typographique des textes courts, identique à `titleCase` de assets/js/core/i18n.js :
# majuscule au début de chaque mot, sauf les prépositions et les conjonctions de coordination.
# Les pages catalogue ne chargent que theme.js ; le recasage est donc fait ici, à la génération.
SMALL_WORDS = {
    # français (prépositions, y compris « au », « aux », « du », « des » ; conjonctions de coordination)
    "à", "de", "en", "sur", "sous", "dans", "par", "pour", "avec", "sans", "chez", "vers", "entre", "contre",
    "avant", "après", "depuis", "pendant", "durant", "selon", "malgré", "parmi", "sauf", "hors", "jusque",
    "dès", "via", "outre", "au", "aux", "du", "des",
    "et", "ou", "mais", "donc", "or", "ni", "car",
    # anglais
    "about", "above", "across", "after", "against", "along", "among", "around", "as", "at", "before", "behind",
    "below", "beneath", "beside", "between", "beyond", "by", "down", "during", "except", "for", "from", "in",
    "inside", "into", "like", "near", "of", "off", "on", "onto", "out", "outside", "over", "past", "since",
    "through", "throughout", "till", "to", "toward", "towards", "under", "underneath", "until", "up", "upon",
    "with", "within", "without", "and", "nor", "but", "yet", "so",
}
_SMALL_ELIDED = re.compile(r"^(?:d|jusqu)['’]")
_WORD_START = re.compile(r"(^|[^\w'’])([^\W\d_])")


def title_case(text):
    """Majuscule au début de chaque mot, prépositions et conjonctions de coordination en minuscules."""
    first = [True]

    def word(match):
        token = match.group(0)
        letters = [i for i, c in enumerate(token) if c.isalpha()]
        if not letters:
            return token
        start, end = letters[0], letters[-1] + 1
        lead, core, tail = token[:start], token[start:end], token[end:]
        is_first, first[0] = first[0], False
        lower = core.lower()
        if not is_first and (lower in SMALL_WORDS or _SMALL_ELIDED.match(lower)):
            return lead + lower + tail
        return lead + _WORD_START.sub(lambda m: m.group(1) + m.group(2).upper(), core) + tail

    return re.sub(r"\S+", word, text)


def slug(name):
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")[:60]
    # L’empreinte départage les noms proches ou sans lettres latines.
    return f"{base or 'createur'}-{hashlib.sha256(name.encode()).hexdigest()[:6]}"


def kind_of(item, lang):
    parts = [item.get("category"), item.get("subcategory")]
    if lang == "en":
        parts = [EN_KIND.get(p, p) for p in parts]
    return " · ".join(p for p in parts if p and p not in HIDDEN)


def page(path, lang, title, description, canon, alts, body):
    """Une page complète. `canon` et `alts` sont des chemins sous le site ; `alts` = (fr, en)."""
    prefix = "../" * path.count("/")
    t = LANGS[lang]
    home = prefix
    meta = ""
    for code, alt in zip(("fr", "en"), alts):
        meta += f'<link rel="alternate" hreflang="{code}" href="{SITE}{alt}">\n'
    meta += f'<link rel="alternate" hreflang="x-default" href="{SITE}{alts[0]}">'
    return f"""<!doctype html>
<html lang="{t['html']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#170B42">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{SITE}{canon}">
{meta}
<link rel="icon" type="image/svg+xml" href="{prefix}assets/icon.svg">
<script src="{prefix}assets/theme.js"></script>
<link rel="stylesheet" href="{prefix}assets/styles.css">
</head>
<body>
<a class="skip-link" href="#contenu">{escape(t['skip'])}</a>
<header class="masthead">
<a class="wordmark" href="{home}"><img src="{prefix}assets/brand/oobega-mark.svg" alt="" width="36" height="36">Oobega</a>
<span class="catalog-tools">
<a class="catalog-lang" href="{{lang_href}}" hreflang="{t['other']}" lang="{t['other']}">{escape(t['other_label'])}</a>
<button type="button" id="themeToggle" class="theme-toggle" aria-pressed="false" aria-label="{escape(t['theme_dark'])}" title="{escape(t['theme_dark'])}" data-label-dark="{escape(t['theme_dark'])}" data-label-light="{escape(t['theme_light'])}">{ICON_MOON}{ICON_SUN}</button>
</span>
</header>
<main class="catalog" id="contenu">
{body}
</main>
<footer class="footer"><p>{escape(t['footer'])} <a href="{home}">{escape(t['footer_link'])}</a></p></footer>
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
    files, rows, pairs = {}, {}, []
    for name in sorted(creators, key=str.casefold):
        items = sorted(creators[name], key=lambda i: (i.get("title", "").casefold(), i.get("id", "")))
        stem = slug(name)
        fr_path, en_path = f"catalogue/{stem}.html", f"catalogue/en/{stem}.html"
        alts = (fr_path, en_path)
        pairs.append(alts)
        for lang in ("fr", "en"):
            t = LANGS[lang]
            path = fr_path if lang == "fr" else en_path
            home = "../" * path.count("/")
            lang_href = f"en/{stem}.html" if lang == "fr" else f"../{stem}.html"
            count = t["creator_count"].format(n=num(len(items)))
            lines = []
            for item in items:
                title = escape(item.get("title") or item.get("filename") or "Sans titre")
                url = link_of(item)
                if url:
                    title = f'<a class="catalog-title" href="{escape(url)}" rel="nofollow noopener">{title}</a>'
                else:
                    title = f'<span class="catalog-title">{title}</span>'
                kind = kind_of(item, lang)
                small = f'<small class="catalog-kind">{escape(kind)}</small>' if kind else ""
                lines.append(f"<li>{title}{small}</li>")
            body = (
                f'<nav class="catalog-crumbs" aria-label="{escape(t["crumbs"])}"><a href="{home}">Oobega</a>'
                f'<span aria-hidden="true">/</span><a href="index.html">{escape(t["all_creators"])}</a></nav>\n'
                f'<header class="catalog-head"><div><h1 class="catalog-name">{escape(name)}</h1><p class="catalog-count">{count}</p></div>'
                f'<a class="btn catalog-app" href="{home}#/createurs?name={quote(name)}">{escape(title_case(t["app_link"]))}</a></header>\n'
                '<ul class="catalog-list">\n' + "\n".join(lines) + "\n</ul>"
            )
            html = page(path, lang, t["creator_title"].format(name=name),
                        t["creator_desc"].format(n=count, name=name), path, alts, body)
            files[path] = html.replace("{lang_href}", lang_href)
        rows["fr"] = rows.get("fr", []) + [f'<li><a class="catalog-tile" href="{stem}.html"><strong>{escape(name)}</strong> <small>{num(len(items))}</small></a></li>']
        rows["en"] = rows.get("en", []) + [f'<li><a class="catalog-tile" href="{stem}.html"><strong>{escape(name)}</strong> <small>{num(len(items))}</small></a></li>']

    idx_alts = ("catalogue/", "catalogue/en/")
    for lang in ("fr", "en"):
        t = LANGS[lang]
        path = "catalogue/index.html" if lang == "fr" else "catalogue/en/index.html"
        canon = "catalogue/" if lang == "fr" else "catalogue/en/"
        home = "../" * path.count("/")
        lang_href = "en/" if lang == "fr" else "../"
        body = (
            f'<nav class="catalog-crumbs" aria-label="{escape(t["crumbs"])}"><a href="{home}">Oobega</a>'
            f'<span aria-hidden="true">/</span><span aria-current="page">{escape(t["all_creators"])}</span></nav>\n'
            f'<header class="catalog-head"><div><h1>{escape(title_case(t["index_h1"]))}</h1>'
            f'<p class="catalog-count">{escape(t["index_count"].format(n=num(len(records)), c=num(len(creators))))}</p></div></header>\n'
            '<ul class="catalog-grid">\n' + "\n".join(rows[lang]) + "\n</ul>"
        )
        html = page(path, lang, t["index_title"], t["index_desc"].format(n=num(len(records))), canon, idx_alts, body)
        files[path] = html.replace("{lang_href}", lang_href)

    def entry(loc, alt_pair):
        links = "".join(f'<xhtml:link rel="alternate" hreflang="{code}" href="{SITE}{alt}"/>'
                        for code, alt in zip(("fr", "en"), alt_pair))
        links += f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{alt_pair[0]}"/>'
        return f"  <url><loc>{SITE}{loc}</loc>{links}</url>\n"

    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
               + "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in ("", "confidentialite.html", "signaler.html"))
               + entry("catalogue/", idx_alts) + entry("catalogue/en/", idx_alts)
               + "".join(entry(pair[0], pair) + entry(pair[1], pair) for pair in pairs)
               + "</urlset>\n")
    files["sitemap.xml"] = sitemap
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
        for old in sorted(out.rglob("*.html")):
            rel = old.relative_to(root).as_posix()
            if rel not in files:
                stale.append(rel)
    return stale


def main(argv=None):
    args = list(sys.argv[1:] if argv is None else argv)
    if args and args != ["--check"]:
        raise SystemExit("Usage : python3 scripts/build_seo.py [--check]")
    shards = sorted((ROOT / "assets").glob("catalogue-*.ndjson"))
    records = [json.loads(l) for f in shards for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]
    files = build(records)
    files["llms.txt"] = (
        "# Oobega\n\n> Catalogue français de Custom Content Sims 4 : titres, créateurs, liens vers les pages d’origine. Pages aussi en anglais.\n\n"
        f"## Pages\n\n- [Créateurs et leurs CC]({SITE}catalogue/)\n- [Creators and their CC (English)]({SITE}catalogue/en/)\n- [Application]({SITE})\n\n"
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
    for old in out.rglob("*.html"):
        rel = old.relative_to(ROOT).as_posix()
        if rel not in files:
            old.unlink()
    for path, text in files.items():
        target = ROOT / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8", newline="\n")
    print(f"référencement : {len(files)} fichiers")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
