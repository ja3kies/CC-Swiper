#!/usr/bin/env python3
"""Deterministic validation for the public Oobega catalogue."""
from __future__ import annotations
import hashlib
import json
import re
import unicodedata
from pathlib import Path
from urllib.parse import urlparse

from preview_match import title_matches

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
MANIFEST_PATH = ASSETS / "catalogue-manifest.json"
if not MANIFEST_PATH.is_file():
    raise SystemExit("Missing catalogue manifest; run scripts/build_catalogue_manifest.py")
manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
EXPECTED_FILES = [f"assets/{path.name}" for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson"))]
if manifest.get("files") != EXPECTED_FILES:
    raise SystemExit("Catalogue manifest files mismatch; run scripts/build_catalogue_manifest.py")
rows = []
for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
    if not path.is_file():
        raise SystemExit(f"Missing catalogue chunk: {path}")
    with path.open(encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as exc:
                raise SystemExit(f"{path.name}:{line_no}: {exc}") from exc
            rows.append(row)

if len(rows) != manifest.get("count"):
    raise SystemExit(f"Expected {manifest.get('count')} records (manifest), got {len(rows)}")
digest = hashlib.sha256(b"".join((ROOT / name).read_bytes() for name in EXPECTED_FILES)).hexdigest()
if digest != manifest.get("sha256"):
    raise SystemExit("Catalogue manifest sha256 mismatch; run scripts/build_catalogue_manifest.py")
for field in ("id", "filename"):
    values = [str(row.get(field, "")) for row in rows]
    if any(not value for value in values):
        raise SystemExit(f"Empty required field: {field}")
    if len(set(values)) != len(values):
        raise SystemExit(f"Duplicate values in {field}")

# Schéma strict : types, longueurs bornées, aucun caractère de contrôle (données publiques propres).
ID_RE = re.compile(r"^[0-9a-f]{8,32}$")
CONTROL_RE = re.compile(r"[\x00-\x1f\x7f]")
TEXT_LIMITS = {"title": (1, 200), "filename": (1, 255), "creator": (0, 80), "description": (0, 600),
               "category": (1, 60), "subcategory": (0, 60), "previewAlt": (0, 200), "previewCredit": (0, 120)}
def compact_creator(value):
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch)).lower()
    return re.sub(r"[\W_]+", "", text, flags=re.UNICODE)


def spaced_letters(name):
    """Nom écrit lettre par lettre : « d r e a m g i r l »."""
    tokens = [token for token in re.split(r"\s+", str(name or "").strip()) if token]
    return len(tokens) >= 3 and all(len(token) == 1 and token.isalnum() for token in tokens)


def creator_name_problems(records):
    problems = []
    seen = {}
    for row in records:
        creator = row.get("creator", "")
        if not creator or creator == "Non identifié":
            continue
        if spaced_letters(creator):
            problems.append(f"{row.get('filename')} : nom de créateur avec des lettres espacées ({creator!r})")
        key = compact_creator(creator)
        if key and key in seen and seen[key] != creator:
            problems.append(f"{row.get('filename')} : deux noms de créateur identiques sans espaces ({creator!r} et {seen[key]!r})")
        elif key:
            seen[key] = creator
    return problems


name_problems = creator_name_problems(rows)
if name_problems:
    raise SystemExit("Noms de créateurs refusés :\n  " + "\n  ".join(name_problems[:20]))

for row in rows:
    if not isinstance(row, dict):
        raise SystemExit("Catalogue record is not an object")
    item_id = str(row.get("id", ""))
    if not ID_RE.match(item_id):
        raise SystemExit(f"Identifiant inattendu : {item_id!r}")
    for field, (low, high) in TEXT_LIMITS.items():
        if field not in row:
            continue
        value = row.get(field)
        if not isinstance(value, str):
            raise SystemExit(f"Champ texte non textuel dans {row['filename']} : {field}")
        if not low <= len(value) <= high:
            raise SystemExit(f"Champ texte hors bornes dans {row['filename']} : {field} ({len(value)} caractères)")
        if CONTROL_RE.search(value):
            raise SystemExit(f"Caractère de contrôle dans {row['filename']} : {field}")
    if not isinstance(row.get("links", []), list):
        raise SystemExit(f"links doit être une liste : {row['filename']}")
    aliases = row.get("creatorAliases")
    if aliases is not None:
        if not isinstance(aliases, list) or not aliases or len(aliases) > 10:
            raise SystemExit(f"creatorAliases invalide dans {row['filename']}")
        for alias in aliases:
            if not isinstance(alias, str) or not 1 <= len(alias) <= 80 or CONTROL_RE.search(alias):
                raise SystemExit(f"alias de créateur invalide dans {row['filename']}")
        if len(set(aliases)) != len(aliases):
            raise SystemExit(f"alias de créateur en double dans {row['filename']}")

allowed_kinds = {"cc-page", "creator-profile", "preview-source", "creator-shop", "creator-downloads", "collection", "sfs-download"}
# Banned: ccsims.com is not an approved preview source.
BANNED_HOSTS = {"ccsims.com"}
# Approved preview image + source hosts: creator-owned pages only.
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

def host_matches(hostname, domains):
    host = (hostname or "").lower()
    return any(host == d or host.endswith("." + d) for d in domains)

def clean_url_problem(url: str) -> str:
    value = str(url or "")
    if not value or len(value) > 2000:
        return "longueur vide ou hors bornes"
    if any(ch.isspace() or ord(ch) < 32 for ch in value):
        return "espace ou caractère de contrôle"
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        return "adresse https attendue"
    if parsed.username or parsed.password:
        return "identifiants dans l’adresse"
    return ""

for row in rows:
    for link in row.get("links", []):
        if not isinstance(link, dict):
            raise SystemExit(f"Link is not an object in {row['filename']}")
        problem = clean_url_problem(link.get("url", ""))
        if problem:
            raise SystemExit(f"Unsafe or malformed link in {row['filename']}: {problem}")
        parsed = urlparse(str(link.get("url", "")))
        if link.get("kind") not in allowed_kinds:
            raise SystemExit(f"Unknown link kind in {row['filename']}: {link.get('kind')}")
        label = link.get("label")
        if not isinstance(label, str) or not label.strip() or len(label) > 80 or CONTROL_RE.search(label):
            raise SystemExit(f"Missing or invalid link label in {row['filename']}: {link.get('url')}")
        if host_matches(parsed.hostname, BANNED_HOSTS):
            raise SystemExit(f"Banned source host in {row['filename']}: {parsed.hostname}")
    sfs = row.get("sfs")
    sfs_links = [link for link in row.get("links", []) if link.get("kind") == "sfs-download"]
    if sfs is None:
        if sfs_links:
            raise SystemExit(f"Lien sfs-download sans champ sfs : {row['filename']}")
    else:
        if not isinstance(sfs, dict):
            raise SystemExit(f"Champ sfs non objet : {row['filename']}")
        if set(sfs) - {"id", "source", "url", "archive", "format"}:
            raise SystemExit(f"Clés sfs inattendues : {row['filename']}")
        sfs_id = str(sfs.get("id", ""))
        if not re.match(r"^[1-9][0-9]{0,9}$", sfs_id):
            raise SystemExit(f"Identifiant SFS invalide : {row['filename']}")
        if sfs.get("source") not in {"creator", "third-party"}:
            raise SystemExit(f"Provenance SFS invalide : {row['filename']}")
        expected_sfs_url = f"https://simfileshare.net/download/{sfs_id}/?dl"
        if sfs.get("url") != expected_sfs_url:
            raise SystemExit(f"Adresse SFS inattendue : {row['filename']}")
        if not isinstance(sfs.get("archive"), bool):
            raise SystemExit(f"Drapeau archive SFS invalide : {row['filename']}")
        if sfs["archive"]:
            if sfs.get("format") not in {"zip", "rar"}:
                raise SystemExit(f"Format d’archive SFS invalide : {row['filename']}")
        elif "format" in sfs:
            raise SystemExit(f"Format présent hors archive : {row['filename']}")
        if len(sfs_links) != 1 or sfs_links[0].get("url") != expected_sfs_url:
            raise SystemExit(f"Lien direct SFS absent ou différent : {row['filename']}")
    preview = row.get("previewUrl")
    if preview:
        problem = clean_url_problem(preview)
        if problem:
            raise SystemExit(f"Unsafe preview URL in {row['filename']}: {problem}")
        parsed = urlparse(str(preview))
        if host_matches(parsed.hostname, BANNED_HOSTS) or not host_matches(parsed.hostname, APPROVED_PREVIEW_HOSTS):
            raise SystemExit(f"Unapproved public preview host in {row['filename']}: {parsed.hostname}")
        if not row.get("previewAlt") or not row.get("previewCredit"):
            raise SystemExit(f"Preview missing alt text or credit: {row['filename']}")
        source_links = [link for link in row.get("links", []) if link.get("kind") in {"preview-source", "cc-page"}]
        if not source_links:
            raise SystemExit(f"Preview missing source or item-page link: {row['filename']}")

# Aperçus : l’index et les fiches disent la même chose, et un aperçu Tumblr suit la règle du nom.
INDEX_PATH = ASSETS / "preview-index.ndjson"
by_id = {row["id"]: row for row in rows}
index_rows = []
if INDEX_PATH.is_file():
    with INDEX_PATH.open(encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                index_rows.append(json.loads(line))
            except json.JSONDecodeError as exc:
                raise SystemExit(f"preview-index.ndjson:{line_no}: {exc}") from exc
index_by_id = {entry.get("itemId"): entry for entry in index_rows}
if len(index_by_id) != len(index_rows):
    raise SystemExit("Duplicate itemId in preview-index.ndjson")
for entry in index_rows:
    if not isinstance(entry, dict) or not ID_RE.match(str(entry.get("itemId", ""))):
        raise SystemExit(f"Invalid preview-index entry: {entry.get('itemId') if isinstance(entry, dict) else entry!r}")
    for field in ("sourcePage", "finalUrl", "imageUrl", "finalImage"):
        if entry.get(field):
            problem = clean_url_problem(entry[field])
            if problem:
                raise SystemExit(f"Invalid preview-index {field} for {entry.get('itemId')}: {problem}")


def url_slug(url):
    parts = [part for part in urlparse(str(url or "")).path.split("/") if part]
    return parts[-1] if parts else ""


for row in rows:
    preview = row.get("previewUrl")
    if not preview:
        continue
    entry = index_by_id.get(row["id"])
    if not entry:
        raise SystemExit(f"Preview missing from preview-index: {row['filename']}")
    if entry.get("imageUrl") != preview:
        raise SystemExit(f"Preview image differs from preview-index: {row['filename']}")
for entry in index_rows:
    item_id = entry.get("itemId")
    row = by_id.get(item_id)
    if entry.get("confidence") == "high" and entry.get("review") in ("accepted", "confirmed"):
        if not row or row.get("previewUrl") != entry.get("imageUrl"):
            raise SystemExit(f"Confirmed preview not in its record: {item_id} ({entry.get('sourcePage')})")
    # Règle de preview_match.py, pour les entrées qui portent le slug et les tags du billet.
    if entry.get("method") == "creator-post-match" and "postTags" in entry:
        post = {"title": entry.get("pageTitle") or "", "slug": entry.get("postSlug") or url_slug(entry.get("sourcePage")),
                "tags": entry.get("postTags") or []}
        if not row or not title_matches(row.get("title"), post):
            raise SystemExit(f"Preview match breaks the name rule: {item_id} ({entry.get('sourcePage')})")

for required in (ROOT / "index.html", ASSETS / "app.js", ASSETS / "styles.css", ROOT / "sw.js", ROOT / "manifest.webmanifest", ASSETS / "icon.svg", MANIFEST_PATH, ROOT / "robots.txt", ROOT / "sitemap.xml", ROOT / "signaler.html", ROOT / "confidentialite.html"):
    if not required.is_file() or required.stat().st_size == 0:
        raise SystemExit(f"Missing or empty site asset: {required.relative_to(ROOT)}")

previews = sum(bool(row.get("previewUrl")) for row in rows)
sfs_records = sum(bool(row.get("sfs")) for row in rows)
link_records = sum(bool(row.get("links")) for row in rows)
total_links = sum(len(row.get("links", [])) for row in rows)
creator_records = sum(any(link.get("kind") == "creator-profile" for link in row.get("links", [])) for row in rows)
tumblr_records = sum(any(link.get("kind") == "creator-profile" and ".tumblr.com" in link.get("url", "") for link in row.get("links", [])) for row in rows)
print(f"OK: {len(rows)} records; {previews} public previews; {sfs_records} SFS downloads; {link_records} records with links; {total_links} links; {creator_records} creator profiles; {tumblr_records} Tumblr destinations.")