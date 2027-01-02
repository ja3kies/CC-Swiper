#!/usr/bin/env python3
"""Cache local des images d’aperçu.

Télécharge chaque image d’aperçu affichée par le site, la réduit (640 px max) et la range dans
assets/previews/<empreinte>.webp. Écrit assets/preview-cache.json : adresse source → chemin local.
Le site lit alors l’image locale ; si une image manque, il garde l’adresse distante.

Relançable sans risque : une image déjà en cache n’est pas retéléchargée (sauf --force).
Options : --check (vérifie sans réseau), --force (retélécharge tout), --dry-run (compte sans écrire).
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
PREVIEWS = "previews"
MAP_NAME = "preview-cache.json"
MAX_BYTES = 8 * 1024 * 1024        # image source refusée au-delà
MAX_FILE_BYTES = 400_000           # image locale refusée au-delà
MAX_WIDTH = 640
MAX_HEIGHT = 640
QUALITY = 72
TIMEOUT = 20
WORKERS = 6
USER_AGENT = "Mozilla/5.0 (compatible; OobegaPreviewCache/1.0; +https://ja3kies.github.io/Oobega/)"
LOCAL_PATH_RE = re.compile(r"^assets/previews/[0-9a-f]{16}\.webp$")
# Wix refuse les téléchargements depuis les centres de données (403) : ces images restent distantes.
UNCACHED_HOSTS = {"static.wixstatic.com"}

# Domaines refusés : ces sites fabriquent des images IA de CC sans l'accord des créateurs.
FORBIDDEN_DOMAINS = {"sims4mods.cc", "img.sims4mods.cc"}


def is_remote_only(url) -> bool:
    try:
        host = (urllib.parse.urlparse(url).hostname or "").lower()
    except (TypeError, ValueError):
        return False
    return any(host == h or host.endswith("." + h) for h in UNCACHED_HOSTS)


def is_forbidden(url) -> bool:
    """Vérifie si l'URL vient d'un domaine refusé (images IA)."""
    try:
        host = (urllib.parse.urlparse(url).hostname or "").lower()
    except (TypeError, ValueError):
        return False
    return any(host == h or host.endswith("." + h) for h in FORBIDDEN_DOMAINS)


def is_https(url) -> bool:
    try:
        u = urllib.parse.urlparse(url)
    except (TypeError, ValueError):
        return False
    return u.scheme == "https" and bool(u.hostname) and not u.username and not u.password


def wanted_urls(assets: Path = ASSETS):
    """Images réellement affichées : previewUrl des fiches + aperçus d’index à confiance haute acceptés."""
    urls = set()
    for path in sorted(assets.glob("catalogue-*.ndjson")):
        for line in path.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            url = json.loads(line).get("previewUrl")
            if url:
                urls.add(url)
    index = assets / "preview-index.ndjson"
    if index.is_file():
        for line in index.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            row = json.loads(line)
            if row.get("confidence") == "high" and row.get("review") in ("accepted", "confirmed"):
                url = row.get("finalImage") or row.get("imageUrl")
                if url:
                    urls.add(url)
    return sorted(u for u in urls
                  if is_https(u) and not is_remote_only(u)
                  and not is_forbidden(u))


def local_path(url: str) -> str:
    digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:16]
    return f"assets/{PREVIEWS}/{digest}.webp"


def fetch(url: str, opener=urllib.request.urlopen, timeout: int = TIMEOUT, max_bytes: int = MAX_BYTES) -> bytes:
    """Télécharge une image https. Refuse tout le reste : autre schéma, autre site après redirection, autre type."""
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "image/webp,image/*;q=0.8",
    })
    with opener(req, timeout=timeout) as res:
        if not is_https(res.geturl()):
            raise ValueError("adresse finale refusée")
        ctype = (res.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if ctype and not ctype.startswith("image/"):
            raise ValueError(f"type refusé : {ctype}")
        declared = (res.headers.get("Content-Length") or "").strip()
        if declared.isdigit() and int(declared) > max_bytes:
            raise ValueError("image trop lourde")
        data = res.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise ValueError("image trop lourde")
        if not data:
            raise ValueError("réponse vide")
        return data


def to_webp(data: bytes, max_width: int = MAX_WIDTH, max_height: int = MAX_HEIGHT, quality: int = QUALITY) -> bytes:
    """Réduit l’image (jamais agrandie) et l’encode en WebP. Demande Pillow."""
    from PIL import Image  # import tardif : inutile pour --check

    with Image.open(io.BytesIO(data)) as img:
        img.seek(0)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA" if img.mode in ("LA", "PA") or "transparency" in img.info else "RGB")
        img.thumbnail((max_width, max_height), Image.LANCZOS)
        for q in (quality, 55, 40):
            out = io.BytesIO()
            img.save(out, "WEBP", quality=q, method=4)
            if out.tell() <= MAX_FILE_BYTES:
                return out.getvalue()
        raise ValueError("image locale trop lourde")


def read_map(path: Path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return None
    return data if isinstance(data, dict) else None


def is_webp(path: Path) -> bool:
    """En-tête RIFF…WEBP : attrape un fichier tronqué ou un texte écrit par erreur."""
    try:
        with path.open("rb") as handle:
            head = handle.read(12)
    except OSError:
        return False
    return len(head) == 12 and head[:4] == b"RIFF" and head[8:12] == b"WEBP"


def failures_over_budget(summary) -> bool:
    """Un échec isolé reste toléré ; une panne de téléchargement fait échouer le travail."""
    failed = len(summary.get("failed") or [])
    if not failed:
        return False
    fetched = int(summary.get("fetched") or 0)
    if fetched == 0:
        return True
    return failed > max(5, int((fetched + failed) * 0.2))


def check(assets: Path = ASSETS):
    """Vérifie le cache sans réseau. Renvoie la liste des problèmes (vide si tout va bien)."""
    problems = []
    path = assets / MAP_NAME
    data = read_map(path)
    if data is None:
        return [f"{path} absent ou JSON invalide : lance python3 scripts/cache_previews.py"]
    wanted = set(wanted_urls(assets))
    folder = assets / PREVIEWS
    referenced = set()
    for url, rel in data.items():
        if not is_https(url):
            problems.append(f"adresse refusée : {url!r}")
        if is_forbidden(url):
            problems.append(f"domaine refusé (images IA) : {url!r}")
        if not isinstance(rel, str) or not LOCAL_PATH_RE.match(rel):
            problems.append(f"chemin inattendu : {url!r} → {rel!r}")
            continue
        name = Path(rel).name
        referenced.add(name)
        target = folder / name
        if not target.is_file() or target.stat().st_size == 0:
            problems.append(f"fichier absent : {rel}")
        elif target.stat().st_size > MAX_FILE_BYTES:
            problems.append(f"fichier trop lourd : {rel} ({target.stat().st_size} octets)")
        elif not is_webp(target):
            problems.append(f"fichier WebP invalide : {rel}")
        if url not in wanted:
            problems.append(f"entrée sans image affichée : {url}")
    if folder.is_dir():
        for file in sorted(folder.iterdir()):
            if file.is_file() and file.name not in referenced:
                problems.append(f"fichier non référencé : assets/{PREVIEWS}/{file.name}")
    return problems


def build(force: bool = False, dry_run: bool = False, assets: Path = ASSETS, log=print, fetcher=fetch):
    """Télécharge les images manquantes, écrit le cache et la table. Renvoie un résumé."""
    wanted = wanted_urls(assets)
    folder = assets / PREVIEWS
    previous = read_map(assets / MAP_NAME) or {}
    result = {}
    missing = []
    for url in wanted:
        rel = previous.get(url)
        name = Path(rel).name if isinstance(rel, str) and LOCAL_PATH_RE.match(rel) else ""
        if not force and name and (folder / name).is_file() and (folder / name).stat().st_size > 0:
            result[url] = rel
        else:
            missing.append(url)
    if dry_run:
        log(f"{len(wanted)} images affichées : {len(result)} en cache, {len(missing)} à télécharger.")
        return {"total": len(wanted), "cached": len(result), "fetched": 0, "failed": []}

    folder.mkdir(parents=True, exist_ok=True)
    failed = []

    def work(url):
        try:
            return url, to_webp(fetcher(url)), None
        except Exception as error:  # une image ratée reste distante ; le site ne casse pas
            hint = " (installe Pillow : python3 -m pip install pillow)" if isinstance(error, ModuleNotFoundError) else ""
            return url, None, f"{type(error).__name__}: {error}{hint}"

    fetched = 0
    if missing:
        with ThreadPoolExecutor(max_workers=WORKERS) as pool:
            for url, webp, error in pool.map(work, missing):
                if error:
                    # Une ancienne copie locale reste valable si le téléchargement échoue (--force).
                    rel = previous.get(url)
                    name = Path(rel).name if isinstance(rel, str) and LOCAL_PATH_RE.match(rel) else ""
                    if name and (folder / name).is_file() and (folder / name).stat().st_size > 0:
                        result[url] = rel
                    failed.append((url, error))
                    continue
                rel = local_path(url)
                (folder / Path(rel).name).write_bytes(webp)
                result[url] = rel
                fetched += 1

    table = dict(sorted(result.items()))
    (assets / MAP_NAME).write_text(json.dumps(table, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    keep = {Path(rel).name for rel in table.values()}
    for file in folder.iterdir():
        if file.is_file() and file.name not in keep:
            file.unlink()
    log(f"{len(wanted)} images affichées : {len(table)} en cache ({fetched} téléchargées), {len(failed)} en échec.")
    for url, error in failed:
        log(f"  échec {url} : {error}")
    return {"total": len(wanted), "cached": len(result), "fetched": fetched, "failed": failed}


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Cache local des images d’aperçu.")
    parser.add_argument("--check", action="store_true", help="vérifie le cache sans réseau")
    parser.add_argument("--force", action="store_true", help="retélécharge toutes les images")
    parser.add_argument("--dry-run", action="store_true", help="compte sans rien écrire")
    parser.add_argument("--allow-failures", action="store_true", help="sort 0 même après trop d’échecs")
    args = parser.parse_args(argv)
    if args.check:
        problems = check()
        if problems:
            print("\n".join(problems))
            print("Cache des aperçus incohérent : lance python3 scripts/cache_previews.py")
            return 1
        data = read_map(ASSETS / MAP_NAME) or {}
        print(f"OK: assets/{MAP_NAME} à jour ({len(data)} images locales)")
        return 0
    summary = build(force=args.force, dry_run=args.dry_run)
    if failures_over_budget(summary) and not args.allow_failures:
        print("Trop d’échecs : les images en échec restent distantes. Relance le travail, ou utilise --allow-failures.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
