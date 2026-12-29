#!/usr/bin/env python3
"""Change l’adresse publique d’Oobega partout, puis régénère les pages statiques.

Usage : python3 scripts/set_domain.py https://ton-domaine.fr/

Fichiers mis à jour : site.config.json, index.html (canonical, og, twitter, aide au démarrage),
robots.txt, worker.js (SITE), extension/content.js (APP), puis catalogue/, sitemap.xml, llms.txt.
"""
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "site.config.json"
TICKETS = ["index.html", "robots.txt", "worker.js", "extension/content.js"]


def normalise(raw):
    url = raw.strip()
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.query or parts.fragment:
        raise SystemExit("Adresse refusée : écris une adresse https:// sans paramètre, par exemple https://oobega.fr/")
    if not parts.path.endswith("/"):
        url += "/"
    return url


def origin_of(url):
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


def rewrite(path, pairs):
    file = ROOT / path
    text = file.read_text(encoding="utf-8")
    before = text
    for old, new in pairs:
        text = text.replace(old, new)
    if text == before:
        print(f"  {path} : rien à changer")
    else:
        file.write_text(text, encoding="utf-8", newline="\n")
        print(f"  {path} : mis à jour")


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__.strip())
    url = normalise(sys.argv[1])
    old = json.loads(CONFIG.read_text(encoding="utf-8"))["url"]
    if old == url:
        print(f"Adresse déjà en place : {url}")
        return
    origin, old_origin = origin_of(url), origin_of(old)
    CONFIG.write_text(json.dumps({"url": url}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Adresse : {old} → {url}")
    # L’adresse complète d’abord, puis l’origine seule (worker.js, redirections).
    for path in TICKETS:
        rewrite(path, [(old, url), (old_origin, origin)])
    sys.path.insert(0, str(ROOT / "scripts"))
    import build_seo
    build_seo.main()
    print("Pense à redéployer, puis à vérifier : node --test tests/*.test.mjs")


if __name__ == "__main__":
    main()
