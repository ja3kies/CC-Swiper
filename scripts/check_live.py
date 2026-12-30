#!/usr/bin/env python3
"""Vérifie que les hébergeurs servent la même version que le dépôt local.

Compare le manifeste du catalogue (empreinte sha256) et la version du service
worker (CACHE dans sw.js) sur chaque hébergeur joignable avec les fichiers locaux.
Sort en erreur si un hébergeur joignable sert une version plus ancienne.

Usage :
  python3 scripts/check_live.py              un seul passage
  python3 scripts/check_live.py --wait 300   réessaie pendant 300 s après un déploiement
"""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOSTS = (
    ("GitHub Pages", "https://ja3kies.github.io/CC-Swiper/"),
    ("Cloudflare", "https://oobega.ja3kies.workers.dev/"),
)
TIMEOUT = 20
WAIT_INTERVAL = 10


def fetch(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": "Oobega-check-live/1.0", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return resp.read()
    except Exception as exc:  # hébergeur injoignable ou en maintenance
        print(f"  injoignable : {type(exc).__name__}: {exc}")
        return None


def sw_cache(text: str) -> str:
    match = re.search(r"const CACHE = '([^']+)'", text)
    return match.group(1) if match else ""


def check_once(root: Path = ROOT, hosts=HOSTS, get=fetch) -> int:
    local_manifest = json.loads((root / "assets" / "catalogue-manifest.json").read_text(encoding="utf-8"))
    local_sha = local_manifest["sha256"]
    local_sw = sw_cache((root / "sw.js").read_text(encoding="utf-8"))
    print(f"local : manifeste {local_sha[:12]}… ({len(local_manifest.get('files', []))} morceaux), cache {local_sw}")
    behind = 0
    checked = 0
    unreachable = 0
    for name, base in hosts:
        print(f"{name} : {base}")
        raw = get(base.rstrip("/") + "/assets/catalogue-manifest.json")
        if raw is None:
            unreachable += 1
            continue
        checked += 1
        try:
            remote = json.loads(raw)
            remote_sha = remote["sha256"]
            files = len(remote.get("files", []))
        except (ValueError, KeyError, TypeError):
            print("  manifeste illisible")
            behind += 1
            continue
        sw_raw = get(base.rstrip("/") + "/sw.js")
        remote_sw = sw_cache(sw_raw.decode("utf-8", "replace")) if sw_raw else "?"
        ok_manifest = remote_sha == local_sha
        ok_sw = remote_sw == local_sw
        print(f"  manifeste {remote_sha[:12]}… ({files} morceaux) {'✓' if ok_manifest else '✗ en retard'}")
        print(f"  cache {remote_sw or '?'} {'✓' if ok_sw else '✗ en retard'}")
        if not ok_manifest or not ok_sw:
            behind += 1
    if checked == 0:
        print("Aucun hébergeur joignable : vérifier la connexion réseau.")
        return 2
    if behind or unreachable:
        reasons = []
        if behind:
            reasons.append(f"{behind} hébergeur(s) en retard")
        if unreachable:
            reasons.append(f"{unreachable} hébergeur(s) injoignable(s)")
        print(" ; ".join(reasons) + ". Attendre la fin du déploiement puis relancer.")
        return 1
    print(f"OK : {checked} hébergeur(s) servent la version locale.")
    return 0


def wait_until(check=check_once, seconds: int = 300, interval: int = WAIT_INTERVAL, sleep=time.sleep, now=time.monotonic, log=print) -> int:
    """Réessaie le contrôle jusqu’à la version attendue ou la fin du délai."""
    deadline = now() + seconds
    attempts = 0
    while True:
        attempts += 1
        print(f"Essai {attempts} :")
        code = check()
        if code == 0:
            return 0
        if now() >= deadline:
            log(f"Toujours pas à jour après {attempts} essai(s) et {seconds} s.")
            return code
        log(f"Prochain essai dans {interval} s…")
        sleep(interval)


def main(argv=None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    wait = 0
    if args:
        if len(args) != 2 or args[0] != "--wait" or not args[1].isdigit():
            print("Usage : python3 scripts/check_live.py [--wait SECONDES]")
            return 2
        wait = int(args[1])
    if wait > 0:
        return wait_until(seconds=wait)
    return check_once()


if __name__ == "__main__":
    sys.exit(main())
