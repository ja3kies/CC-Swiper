#!/usr/bin/env python3
"""Build-time creator previews for Oobega (creator-owned sources only).

- Removes banned ccsims.com previews and links (AI-generated covers).
- Attaches previews from approved creator pages:
  * SEOULSOUL -> seoul-soul.com CC posts (matched by collection number)
  * Tumblr creators -> their own posts (matched by title, legacy read API)
  * creator-owned sites already linked in the cards (Andirz, CeceSimsXO, POYOPOYO,
    Dhream) -> their pages or posts (matched by title or slug, same name rule)
- Updates assets/catalogue-*.ndjson and assets/preview-index.ndjson.
- Does not use image generation: images are the creators' own cover images.

Usage:
  python scripts/harvest_creator_previews.py             # fetch and update
  python scripts/harvest_creator_previews.py --dry-run   # report only
  python scripts/harvest_creator_previews.py --only-sites  # creator sites only (no Tumblr/SEOULSOUL)
"""
from __future__ import annotations

import argparse
import html
import json
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from pathlib import Path

from preview_match import base_title, norm, post_matches, title_matches, words

ROOT = Path(__file__).resolve().parent.parent
CATALOGUE_GLOB = "assets/catalogue-*.ndjson"
INDEX_PATH = "assets/preview-index.ndjson"

USER_AGENT = "OobegaPreviewBot/0.2 (static build enrichment; local project)"
BANNED_DOMAINS = {"ccsims.com"}
SEOUL_HOST = "seoul-soul.com"

# Plafond large : les gros blogs Tumblr (1 200 à 3 300 billets) cachent leurs anciens CC derrière les 500 premiers.
MAX_POSTS_PER_BLOG = 4000
REQUEST_TIMEOUT = 25.0
TUMBLR_PAUSE = 1.0  # un appel par seconde et par blog (Crawl-delay: 1 des blogs Tumblr)


def _retry_wait(exc, attempt):
    """Délai avant nouvel essai après une limite de débit (429/503)."""
    headers = getattr(exc, "headers", None)
    after = (headers.get("Retry-After") or "").strip() if headers else ""
    if after.isdigit():
        return min(float(after), 60.0)
    return min(8.0 * (2 ** attempt), 60.0)


def _get(url, timeout=REQUEST_TIMEOUT, retries=2):
    # Contexte TLS par défaut de urllib (vérification des certificats comprise) :
    # un contexte explicite casse la lecture derrière certains relais réseau locaux.
    last = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.status, resp.geturl(), resp.headers.get("Content-Type", ""), resp.read()
        except urllib.error.HTTPError as exc:
            last = exc
            if exc.code in (404, 410):
                return exc.code, url, "", b""  # page absente (robots.txt absent = accès permis)
            if exc.code in (429, 503) and attempt < retries:
                time.sleep(_retry_wait(exc, attempt))  # trop de demandes : attendre avant de réessayer
                continue
        except Exception as exc:
            last = exc
        if attempt < retries:
            time.sleep(1.0 * (attempt + 1))
    # Une lecture qui échoue est signalée dans le journal du workflow : on sait pourquoi une page manque.
    if last is not None:
        print(f"lecture impossible : {url} ({type(last).__name__}: {last})", flush=True)
    return None, url, "", b""


def _get_text(url, timeout=REQUEST_TIMEOUT, retries=2):
    status, _, _, body = _get(url, timeout=timeout, retries=retries)
    if status is None:
        return None
    return body.decode("utf-8", "replace")


def host_of(url):
    try:
        return (urllib.parse.urlsplit(str(url or "")).hostname or "").lower()
    except ValueError:
        return ""


def is_banned(url):
    host = host_of(url)
    return any(host == d or host.endswith("." + d) for d in BANNED_DOMAINS)


def compact(text):
    return norm(text).replace(" ", "")


# Sites possédés par les créateurs et déjà liés dans les fiches.
# sitemap : liste des pages du site ; path : motif d'URL à garder.
# links : pas de sitemap, on lit les pages déjà liées par les fiches (cc-page).
CREATOR_SITES = {
    "andirz.com": {"sitemap": "https://andirz.com/sitemap.xml", "path": r"/mod/"},
    "cecesimsxo.com": {"sitemap": "https://www.cecesimsxo.com/store-products-sitemap.xml", "path": r"/product-page/"},
    "ppoyyopoyo.wixsite.com": {
        "sitemap": "https://ppoyyopoyo.wixsite.com/pyopyosim/blog-posts-sitemap.xml",
        "path": r"/post/",
    },
    "dhreamcc.tumblr.com": {"links": True},
}


def site_key(host):
    host = (host or "").lower()
    return host[4:] if host.startswith("www.") else host


def record_sites(record):
    """Clés des sites créateurs liés par la fiche."""
    return {key for link in record.get("links") or []
            if (key := site_key(host_of(link.get("url")))) in CREATOR_SITES}


def cards_for_site(records, key):
    return [r for r in records if not r.get("previewUrl") and key in record_sites(r)]


def slug_of(url):
    parts = [part for part in urllib.parse.urlsplit(str(url or "")).path.split("/") if part]
    return parts[-1] if parts else ""

# --------------------------------------------------------------------------- #
# Sources
# --------------------------------------------------------------------------- #

def tumblr_blogs(record):
    """Blogs Tumblr du créateur de la fiche (sous-domaine ou www.tumblr.com/<nom>)."""
    blogs = []
    for link in record.get("links") or []:
        if link.get("kind") != "creator-profile":
            continue
        host = host_of(link.get("url"))
        blog = ""
        if host.endswith(".tumblr.com") and host not in ("www.tumblr.com", "tumblr.com"):
            blog = host.split(".")[0]
        elif host in ("www.tumblr.com", "tumblr.com"):
            # Profil ou billet : /<nom> ou /blog/view/<nom>/<id>. Les autres pages sont ignorées.
            parts = [p for p in urllib.parse.urlsplit(link.get("url")).path.split("/") if p]
            if len(parts) >= 3 and parts[0] == "blog" and parts[1] == "view":
                blog = parts[2]
            elif len(parts) == 1:
                blog = parts[0]
        if blog and blog not in blogs:
            blogs.append(blog)
    return blogs


def robots_allows(url):
    """True/False selon robots.txt ; None si le fichier est illisible (limite de débit).

    Tumblr répond parfois par une page HTML « Rate limit exceeded » (code 200) :
    ce n'est pas un robots.txt, donc on ne conclut pas et on réessaiera plus tard.
    """
    parts = urllib.parse.urlsplit(url)
    text = _get_text(f"{parts.scheme}://{parts.netloc}/robots.txt", retries=3)
    if text is None:
        return None
    head = text[:400].lower()
    if "<html" in head or "<!doctype" in head:
        return None
    rules = urllib.robotparser.RobotFileParser()
    rules.parse(text.splitlines())
    return rules.can_fetch(USER_AGENT, url)


def _tumblr_page(blog, start, attempts=3):
    """Une page de 50 billets ; réessaie si Tumblr coupe la réponse ou limite le débit."""
    url = f"https://{blog}.tumblr.com/api/read/json?num=50&start={start}"
    for attempt in range(attempts):
        txt = _get_text(url)
        if txt:
            match = re.search(r"var tumblr_api_read = (\{.*\});?\s*$", txt, re.S)
            if match:
                try:
                    return json.loads(match.group(1))
                except ValueError:
                    pass
        if attempt < attempts - 1:
            time.sleep(10.0 * (attempt + 1))
    return None


def fetch_tumblr_posts(blogs, max_posts=MAX_POSTS_PER_BLOG):
    out = {}
    for blog in blogs:
        posts = {}
        start = 0
        cut = False
        allowed = robots_allows(f"https://{blog}.tumblr.com/api/read/json")
        if allowed is None:
            print(f"tumblr {blog}: robots.txt illisible (limite de débit), à réessayer", flush=True)
            continue
        if not allowed:
            print(f"tumblr {blog}: refusé par robots.txt", flush=True)
            continue
        while start < max_posts:
            data = _tumblr_page(blog, start)
            if data is None:
                cut = True
                break
            batch = data.get("posts", [])
            if not batch:
                break
            for post in batch:
                pid = post.get("id")
                if pid in posts:
                    continue
                tumblelog = post.get("tumblelog")
                name = tumblelog.get("name") if isinstance(tumblelog, dict) else str(tumblelog or "")
                # Own posts only: never reblogs.
                if name and name.lower() != blog.lower():
                    continue
                if post.get("reblogged-from-name") or post.get("reblogged-root-name"):
                    continue
                body = post.get("regular-body") or ""
                title = post.get("regular-title") or ""
                if not title:
                    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
                    if h1:
                        title = re.sub(r"<[^>]+>", "", h1.group(1))
                if not title:
                    title = re.sub(r"<[^>]+>", " ", post.get("photo-caption") or "")
                title = html.unescape(re.sub(r"\s+", " ", title)).strip()
                photos = post.get("photos") or []
                image = post.get("photo-url-1280") or ""
                if not image and photos:
                    image = photos[0].get("photo-url-1280") or photos[0].get("photo-url-500") or ""
                if not image:
                    img = re.search(r'<img[^>]+src="(https://[^"]*media\.tumblr\.com[^"]*)"', body)
                    if img:
                        image = html.unescape(img.group(1))
                if not image or "media.tumblr.com" not in image:
                    continue
                posts[pid] = {
                    "blog": blog,
                    "url": post.get("url-with-slug") or post.get("url"),
                    "slug": post.get("slug") or "",
                    "title": title,
                    "tags": list(post.get("tags") or []),
                    "image": image,
                }
            total = int(data.get("posts-total") or 0)
            start += len(batch)
            if start >= total:
                break
            time.sleep(TUMBLR_PAUSE)
        out[blog] = list(posts.values())
        note = f" (interrompu à start={start})" if cut else ""
        print(f"tumblr {blog}: {len(out[blog])} posts{note}", flush=True)
        time.sleep(TUMBLR_PAUSE)
    return out


def meta_all(text, key):
    """Valeurs de content pour les balises meta property/name = key (les deux ordres d'attributs)."""
    values = []
    for tag in re.findall(r"<meta\b[^>]*>", text or "", re.I):
        if not re.search(r"(?:property|name)\s*=\s*[\"']" + re.escape(key) + r"[\"']", tag, re.I):
            continue
        found = re.search(r'content\s*=\s*"([^"]*)"', tag) or re.search(r"content\s*=\s*'([^']*)'", tag)
        if found:
            value = html.unescape(found.group(1)).strip()
            if value:
                values.append(value)
    return values


def meta_content(text, key):
    values = meta_all(text, key)
    return values[0] if values else None


def html_title(text):
    found = re.search(r"<title[^>]*>(.*?)</title>", text or "", re.S | re.I)
    if not found:
        return ""
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", found.group(1)))).strip()


def page_post(url, text):
    """Billet ou page produit : titre, slug, tags et image de partage (og:image)."""
    if not text:
        return None
    title = meta_content(text, "og:title") or html_title(text)
    image = meta_content(text, "og:image") or meta_content(text, "twitter:image")
    return {
        "url": url,
        "slug": slug_of(url),
        "title": title or "",
        "tags": meta_all(text, "article:tag"),
        "image": image,
    }


def _host_allowed(url, robots):
    """robots.txt une fois par hôte ; illisible (limite de débit) = pas de lecture ce passage."""
    host = host_of(url)
    if host not in robots:
        robots[host] = robots_allows(url)
    allowed = robots[host]
    if allowed is False:
        print(f"site {host}: refusé par robots.txt", flush=True)
    elif allowed is None:
        print(f"site {host}: robots.txt illisible, à réessayer", flush=True)
    return bool(allowed)


def fetch_creator_sites(records):
    """Pages des sites des créateurs déjà liés dans les fiches.

    Le nom du CC est d'abord cherché dans le slug de l'adresse (sans réseau) : seule une page
    qui passe la règle du nom est téléchargée, puis la règle est appliquée au vrai titre lu.
    """
    out = {}
    robots = {}
    for key in sorted(CREATOR_SITES):
        cards = cards_for_site(records, key)
        if not cards:
            continue
        site = CREATOR_SITES[key]
        if site.get("sitemap"):
            if not _host_allowed(site["sitemap"], robots):
                out[key] = []
                continue
            xml = _get_text(site["sitemap"]) or ""
            urls = [u for u in re.findall(r"<loc>([^<]+)</loc>", xml) if re.search(site["path"], u)]
        else:
            urls = sorted({link.get("url") for record in cards for link in record.get("links") or []
                           if site_key(host_of(link.get("url"))) == key and link.get("url")})
        posts = []
        for url in urls:
            if not any(title_matches(card.get("title"), {"slug": slug_of(url)}) for card in cards):
                continue
            if not _host_allowed(url, robots):
                continue
            post = page_post(url, _get_text(url, retries=1))
            if post and post.get("image"):
                posts.append(post)
            time.sleep(0.3)
        out[key] = posts
        print(f"site {key}: {len(posts)} pages retenues sur {len(urls)}", flush=True)
    return out


def match_creator_sites(records, site_posts):
    found = {}
    for key, posts in site_posts.items():
        if not posts:
            continue
        for record in cards_for_site(records, key):
            candidates = [p for p in posts if p.get("image") and title_matches(record.get("title"), p)]
            if candidates:
                candidates.sort(key=lambda p: len(p.get("slug") or ""))
                post = candidates[0]
                found[record["id"]] = {
                    "site": key,
                    "url": post.get("url"),
                    "image": post.get("image"),
                    "pageTitle": post.get("title") or None,
                    "slug": post.get("slug") or "",
                    "tags": list(post.get("tags") or []),
                    "domain": host_of(post.get("image")),
                }
    return found


def fetch_seoul_pages():
    """Fetch every SEOULSOUL CC post listed in the site sitemaps."""
    urls = []
    for index in (1, 2, 3):
        xml = _get_text(f"https://{SEOUL_HOST}/post-type-post-sitemap-{index}.xml")
        if xml:
            urls += re.findall(r"<loc>([^<]+)</loc>", xml)
    targets = []
    for url in urls:
        if re.search(r"/sims4-(?:cc|blender-ver|blender-hair)-\d{4}-\d{3}/?$", url):
            targets.append(url)
    pages = {}
    for i, url in enumerate(targets, 1):
        txt = _get_text(url)
        if txt:
            og = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']', txt)
            if not og:
                og = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']', txt)
            images = []
            for image in re.findall(r'<img[^>]+src=["\'](https://seoul-soul\.com/wp-content/uploads/[^"\']+)["\']', txt):
                base = image.rsplit("/", 1)[-1].lower()
                if any(x in base for x in ("logo", "favicon", "notice", "icon", "banner")):
                    continue
                if image not in images:
                    images.append(image)
            pages[url] = {"og": html.unescape(og.group(1)) if og else None, "images": images}
        if i % 20 == 0:
            print(f"seoul-soul {i}/{len(targets)}", flush=True)
        time.sleep(0.5)
    return pages


# --------------------------------------------------------------------------- #
# Matching
# --------------------------------------------------------------------------- #

def seoul_key(title):
    match = re.search(r"(20\d{2})\s*#\s*0*(\d+)", str(title or ""))
    if match:
        return match.group(1), int(match.group(2))
    match = re.search(r"collection\s+(20\d{2})\s*n°\s*0*(\d+)", str(title or ""))
    if match:
        return match.group(1), int(match.group(2))
    return None


def seoul_index(pages):
    primary, blender = {}, {}
    for url in pages:
        match = re.search(r"/sims4-cc-(\d{4})-(\d{3})/?$", url)
        if match:
            primary[(match.group(1), int(match.group(2)))] = url
            continue
        match = re.search(r"/sims4-blender-(?:ver|hair)-(\d{4})-(\d{3})/?$", url)
        if match:
            blender.setdefault((match.group(1), int(match.group(2))), url)
    return primary, blender


def match_seoul(records, pages):
    primary, blender = seoul_index(pages)
    found = {}
    for record in records:
        key = seoul_key(record.get("title"))
        if not key:
            continue
        url = primary.get(key) or blender.get(key)
        if not url:
            continue
        page = pages.get(url) or {}
        image = page.get("og") or (page.get("images") or [None])[0]
        if image:
            found[record["id"]] = {"url": url, "image": image, "images": page.get("images") or []}
    return found


def match_tumblr(records, tumblr_posts):
    found = {}
    for record in records:
        if record.get("previewUrl"):
            continue
        candidates = [p for blog in tumblr_blogs(record) for p in tumblr_posts.get(blog) or []
                      if title_matches(record.get("title"), p)]
        if candidates:
            candidates.sort(key=lambda p: len(p.get("slug") or ""))
            post = candidates[0]
            found[record["id"]] = {
                "url": post.get("url"),
                "image": post.get("image"),
                "pageTitle": post.get("title") or None,
                "slug": post.get("slug") or "",
                "tags": list(post.get("tags") or []),
                "domain": host_of(post.get("image")),
            }
    return found


# --------------------------------------------------------------------------- #
# Image check
# --------------------------------------------------------------------------- #

# Hôtes dont le CDN refuse les requêtes des centres de données (403, quel que soit l’en-tête) :
# l’image reste distante et c’est le navigateur de la personne qui la charge depuis le site du créateur.
REMOTE_ONLY_HOSTS = {"static.wixstatic.com"}


class ImageVerifier:
    def __init__(self):
        self.cache = {}

    def ok(self, url):
        if url in self.cache:
            return self.cache[url]
        host = host_of(url)
        if host and any(host == h or host.endswith("." + h) for h in REMOTE_ONLY_HOSTS):
            self.cache[url] = True
            return True
        status, final_url, ctype, body = _get(url, timeout=REQUEST_TIMEOUT, retries=1)
        good = False
        if status and body:
            kind = (ctype or "").lower().split(";")[0].strip()
            path = urllib.parse.urlsplit(final_url).path.lower()
            if kind.startswith("image/") or (kind in ("", "application/octet-stream") and
                                             path.endswith((".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"))):
                good = True
        self.cache[url] = good
        time.sleep(0.15)
        return good


# --------------------------------------------------------------------------- #
# Update
# --------------------------------------------------------------------------- #

def upsert_link(links, url, kind, label):
    for link in links:
        if link.get("kind") == kind and link.get("url") == url:
            return
    links.append({"label": label, "url": url, "kind": kind})


def main(argv=None):
    parser = argparse.ArgumentParser(description="Harvest creator-owned CC previews")
    parser.add_argument("--cache", help="JSON file with pre-fetched tumblr/seoul/site data")
    parser.add_argument("--only-sites", action="store_true", help="read creator sites only (no Tumblr, no SEOULSOUL)")
    parser.add_argument("--dry-run", action="store_true", help="report only, do not write files")
    args = parser.parse_args(argv)

    catalogue_paths = sorted(ROOT.glob(CATALOGUE_GLOB))
    lines_by_path = {}
    records = []
    for path in catalogue_paths:
        lines = []
        with path.open(encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line:
                    lines.append(line)
        lines_by_path[path] = lines
        records += [json.loads(line) for line in lines]

    if args.cache:
        data = json.loads(Path(args.cache).read_text(encoding="utf-8"))
        tumblr_posts = data.get("tumblr") or {}
        seoul_pages = data.get("seoul") or {}
        site_posts = data.get("sites") or {}
    else:
        if args.only_sites:
            tumblr_posts, seoul_pages = {}, {}
        else:
            tumblr_posts = fetch_tumblr_posts(sorted({b for r in records if not r.get("previewUrl") for b in tumblr_blogs(r)}))
            seoul_pages = fetch_seoul_pages()
        site_posts = fetch_creator_sites(records)

    # 1) remove banned ccsims previews and links
    removed_previews = 0
    removed_links = 0
    for record in records:
        links = record.get("links") or []
        kept = [link for link in links if not is_banned(link.get("url"))]
        removed_links += len(links) - len(kept)
        if "links" in record:
            record["links"] = kept
        if record.get("previewUrl") and is_banned(record["previewUrl"]):
            record.pop("previewUrl", None)
            record.pop("previewAlt", None)
            record.pop("previewCredit", None)
            removed_previews += 1

    # 2) match approved sources
    seoul_matches = match_seoul(records, seoul_pages)
    tumblr_matches = match_tumblr(records, tumblr_posts)
    site_matches = match_creator_sites(records, site_posts)
    verifier = ImageVerifier()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")

    index_entries = {}
    added_seoul = added_tumblr = added_site = 0
    skipped_verify = 0
    for record in records:
        source = None
        for kind_name, matches in (("seoul", seoul_matches), ("tumblr", tumblr_matches), ("site", site_matches)):
            if record["id"] in matches:
                source = (kind_name, matches[record["id"]])
                break
        if not source or record.get("previewUrl"):
            # existing valid previews (non-ccsims) stay untouched
            continue
        kind, match = source
        image = match.get("image")
        if not image:
            continue
        if not verifier.ok(image):
            skipped_verify += 1
            continue
        links = record.setdefault("links", [])
        if kind == "seoul":
            for link in links:
                if host_of(link.get("url")) == SEOUL_HOST or host_of(link.get("url")).endswith("." + SEOUL_HOST):
                    if link.get("kind") in ("collection", "cc-page"):
                        link["url"] = match["url"]
                        link["kind"] = "cc-page"
                        link["label"] = "Page du CC"
            upsert_link(links, match["url"], "cc-page", "Page du CC")
            upsert_link(links, match["url"], "preview-source", "Source de l’aperçu")
            credit = "SEOULSOUL — aperçu officiel"
            alt = f"{record['title']} — aperçu officiel"
            method = "post-match"
            domain = SEOUL_HOST
            page_title = None
            added_seoul += 1
        else:
            upsert_link(links, match["url"], "preview-source", "Source de l’aperçu")
            creator = record.get("creator") or "créateur"
            alt = f"{record['title']} — aperçu du créateur"
            method = "creator-post-match"
            page_title = match.get("pageTitle")
            if kind == "tumblr":
                credit = f"Tumblr — {creator}"
                domain = match.get("domain") or "tumblr.com"
                added_tumblr += 1
            else:
                credit = f"Site du créateur — {creator}"
                domain = match.get("domain") or match.get("site") or ""
                added_site += 1
        record["previewUrl"] = image
        record["previewAlt"] = alt
        record["previewCredit"] = credit
        index_entries[record["id"]] = {
            "itemId": record["id"],
            "sourcePage": match["url"],
            "finalUrl": match["url"],
            "imageUrl": image,
            "domain": domain,
            "method": method,
            "alt": alt,
            "pageTitle": page_title,
            # Slug et tags du billet : la validation refait la règle du nom sans réseau.
            **({"postSlug": match.get("slug") or None, "postTags": match.get("tags") or []} if kind in ("tumblr", "site") else {}),
            "credit": credit,
            "confidence": "high",
            "review": "confirmed",
            "candidateCount": len(match.get("images") or [image]),
            "checkedAt": now,
            "error": None,
            "ogCandidate": image,
            "finalImage": image,
        }

    # 3) preview index: drop ccsims entries, upsert new confirmed entries
    index_path = ROOT / INDEX_PATH
    old_index = {}
    if index_path.exists():
        with index_path.open(encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                entry = json.loads(line)
                if is_banned(entry.get("sourcePage")) or is_banned(entry.get("imageUrl")) or is_banned(entry.get("finalImage")):
                    continue
                old_index[entry["itemId"]] = entry
    for item_id, entry in index_entries.items():
        old_index[item_id] = entry

    public_previews = sum(bool(r.get("previewUrl")) for r in records)
    print(f"removed ccsims previews: {removed_previews}; removed ccsims links: {removed_links}")
    print(f"added seoul previews: {added_seoul}; added tumblr previews: {added_tumblr}; "
          f"added site previews: {added_site}; verify skipped: {skipped_verify}")
    print(f"public previews now: {public_previews}; index entries: {len(old_index)}")

    if args.dry_run:
        return 0

    by_id = {r["id"]: r for r in records}
    for path, lines in lines_by_path.items():
        out_lines = []
        for line in lines:
            record = json.loads(line)
            new = by_id[record["id"]]
            out_lines.append(line if new == record else json.dumps(new, ensure_ascii=False, separators=(",", ":")))
        path.write_text("\n".join(out_lines) + "\n", encoding="utf-8", newline="\n")

    with index_path.open("w", encoding="utf-8", newline="\n") as fh:
        for key in sorted(old_index):
            fh.write(json.dumps(old_index[key], ensure_ascii=False) + "\n")
    print("catalogue and preview index updated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
