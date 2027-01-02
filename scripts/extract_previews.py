#!/usr/bin/env python3
"""Build-time preview candidate extraction for Oobega.

Static, allowlisted, rate-limited enrichment (RULES.md addendum #30, #45-50).
The frontend never scrapes: it consumes the validated static index written here.

- stdlib only, no dependencies
- honest User-Agent, robots.txt honoured, per-domain rate limit, bounded pilot
- og:image is a CANDIDATE, not proof (#32): logo-like images and weak title
  matches stay "needs-review" and are never attached silently (#48)
- failures are recorded as explicit error states and never break the catalogue (#47)

Usage:
  python scripts/extract_previews.py --limit 24            # bounded pilot
  python scripts/extract_previews.py --dry-run --limit 5
  python scripts/test_extract_previews.py                  # fixture tests (#49)
"""
from __future__ import annotations

import argparse
import json
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOGUE_GLOB = "assets/catalogue-*.ndjson"
DEFAULT_OUT = "assets/preview-index.ndjson"

USER_AGENT = "OobegaPreviewBot/0.1 (static build enrichment; local project)"
# Creator-owned pages only. ccsims.com is banned (AI-generated cover images).
ALLOWED_DOMAINS = {
    "curseforge.com",
    "seoul-soul.com",
    "patreon.com",
    "tumblr.com",
    "cecesimsxo.com",
    "wixsite.com",
    "kijiko-catfood.com",
    "thesimsresource.com",
    "blogger.googleusercontent.com",
    "redheadsims-cc.com",
}
BANNED_DOMAINS = {"ccsims.com", "sims4mods.cc", "img.sims4mods.cc"}
MIN_INTERVAL_SECONDS = 1.0  # per-domain politeness delay
REQUEST_TIMEOUT = 15.0
MAX_TRANSIENT_RETRIES = 1

IMG_URL_EXT = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif")
BAD_IMAGE_RE = re.compile(
    r"(logo|avatar|banner|icon|sprite|favicon|gravatar|placeholder|blank|emoji|share|social|teaser)", re.I
)
TRANSIENT_ERRORS = (urllib.error.URLError, TimeoutError, ConnectionError)


class ExtractError(Exception):
    """Failure state carried into the output record's `error` field."""

    def __init__(self, kind: str, detail: str = ""):
        super().__init__(f"{kind}: {detail}" if detail else kind)
        self.kind = kind
        self.detail = detail


class PageParser(HTMLParser):
    """Collect OpenGraph tags, <title> and image candidates (incl. lazy attrs)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.title = ""
        self.images = []  # list of dicts: url, alt, source
        self._in_title = False
        self._current_img = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "meta":
            key = (a.get("property") or a.get("name") or "").strip().lower()
            content = a.get("content")
            if key and content and key.startswith("og:"):
                self.meta.setdefault(key, content.strip())
        elif tag == "img":
            src = a.get("src") or a.get("data-src") or a.get("data-lazy-src")
            cands = []
            if src:
                cands.append((src, "src"))
            srcset = a.get("srcset") or a.get("data-srcset")
            if srcset:
                # take the largest candidate from srcset
                parts = [p.strip().split(" ")[0] for p in srcset.split(",") if p.strip()]
                if parts:
                    cands.append((parts[-1], "srcset"))
            for url, source in cands:
                url = url.strip()
                if url and not url.startswith("data:"):
                    self.images.append({"url": url, "alt": (a.get("alt") or "").strip(), "source": source})

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


# --------------------------------------------------------------------------- #
# network layer
# --------------------------------------------------------------------------- #

class Fetcher:
    """Single-request fetcher: honest UA, timeouts, per-domain rate limit."""

    def __init__(self, timeout=REQUEST_TIMEOUT, min_interval=MIN_INTERVAL_SECONDS,
                 allow_local=False, ssl_context=None):
        self.timeout = timeout
        self.min_interval = min_interval
        self.allow_local = allow_local
        self.ssl_context = ssl_context or ssl.create_default_context()
        self._last_request = {}
        self._robots = {}
        self._blocked_hosts = set()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPSHandler(context=self.ssl_context)
        )

    # -- politeness -------------------------------------------------------- #
    def _throttle(self, domain):
        now = time.monotonic()
        last = self._last_request.get(domain, 0)
        wait = self.min_interval - (now - last)
        if wait > 0:
            time.sleep(wait)
        self._last_request[domain] = time.monotonic()

    # -- allowlist --------------------------------------------------------- #
    def check_allowed(self, url):
        try:
            parts = urllib.parse.urlsplit(url)
        except ValueError as exc:
            raise ExtractError("malformed-url", str(exc)) from exc
        if parts.scheme not in ("http", "https"):
            raise ExtractError("malformed-url", f"scheme {parts.scheme!r}")
        if not parts.hostname:
            raise ExtractError("malformed-url", "missing host")
        local = parts.hostname in ("127.0.0.1", "localhost", "::1")
        host = parts.hostname.lower()
        if any(host == d or host.endswith("." + d) for d in BANNED_DOMAINS):
            raise ExtractError("banned-source", host)
        if local:
            if not self.allow_local:
                raise ExtractError("not-allowlisted", parts.hostname)
        elif not any(parts.hostname.lower() == d or parts.hostname.lower().endswith("." + d)
                     for d in ALLOWED_DOMAINS):
            raise ExtractError("not-allowlisted", parts.hostname)

    # -- robots ------------------------------------------------------------ #
    def robots_allows(self, url):
        parts = urllib.parse.urlsplit(url)
        host = parts.hostname.lower()
        if host in self._blocked_hosts:
            raise ExtractError("blocked", "host refuses this agent")
        if host in self._robots:
            return self._robots[host]
        rp = urllib.robotparser.RobotFileParser()
        robots_url = f"{parts.scheme}://{parts.netloc}/robots.txt"
        if host in self._blocked_hosts:
            raise ExtractError("blocked", "host refuses this agent")
        try:
            self._throttle(host)
            req = urllib.request.Request(robots_url, headers={"User-Agent": USER_AGENT})
            with self.opener.open(req, timeout=self.timeout) as resp:
                rp.parse(resp.read(65536).decode("utf-8", "replace").splitlines())
            allowed = True if rp.can_fetch(USER_AGENT, url) else False
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 403, 429, 451):
                # robots.txt itself is gated: the host blocks our agent (#29)
                self._blocked_hosts.add(host)
                raise ExtractError("blocked", f"robots.txt {exc.code}") from exc
            # 404 on robots.txt: no rules declared -> allowed
            allowed = exc.code == 404
        except ExtractError:
            raise
        except Exception:
            allowed = True  # unreachable robots.txt: standard etiquette is to proceed
        self._robots[host] = allowed
        return allowed

    # -- request ----------------------------------------------------------- #
    def get(self, url, want="any", retries=MAX_TRANSIENT_RETRIES):
        """Return (status, final_url, content_type, body_bytes)."""
        self.check_allowed(url)
        parts = urllib.parse.urlsplit(url)
        host = parts.hostname.lower()
        last_exc = None
        for attempt in range(retries + 1):
            self._throttle(host)
            req = urllib.request.Request(url, headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,image/*,*/*;q=0.8" if want == "any" else "text/html",
            })
            try:
                with self.opener.open(req, timeout=self.timeout) as resp:
                    body = resp.read(600000)
                    return resp.status, resp.geturl(), resp.headers.get("Content-Type", ""), body
            except urllib.error.HTTPError as exc:
                if exc.code in (401, 403, 429, 451):
                    self._blocked_hosts.add(host)
                    raise ExtractError("blocked", str(exc.code)) from exc
                if exc.code in (404, 410):
                    raise ExtractError("http_404", str(exc.code)) from exc
                if exc.code >= 500:
                    last_exc = exc
                else:
                    raise ExtractError("http_error", str(exc.code)) from exc
            except TRANSIENT_ERRORS as exc:
                last_exc = exc
            if attempt < retries:
                time.sleep(0.5 * (attempt + 1))
        if isinstance(last_exc, TimeoutError) or "timed out" in str(last_exc).lower():
            raise ExtractError("timeout", str(last_exc)) from last_exc
        raise ExtractError("network", str(last_exc)) from last_exc


# --------------------------------------------------------------------------- #
# extraction logic
# --------------------------------------------------------------------------- #

def parse_page(html_bytes, base_url):
    parser = PageParser()
    try:
        parser.feed(html_bytes.decode("utf-8", "replace"))
    except Exception:
        # A malformed page must not break the run (#47)
        pass
    resolved = []
    seen = set()
    og_abs = None
    if parser.meta.get("og:image"):
        try:
            og_abs = urllib.parse.urljoin(base_url, parser.meta["og:image"].strip())
        except ValueError:
            og_abs = None
        if og_abs and og_abs.startswith(("http://", "https://")):
            resolved.append({"url": og_abs, "alt": parser.meta.get("og:image:alt", "").strip(),
                             "source": "og:image"})
            seen.add(og_abs)
    for img in parser.images:
        try:
            absolute = urllib.parse.urljoin(base_url, img["url"])
        except ValueError:
            continue
        if not absolute.startswith(("http://", "https://")):
            continue
        if absolute in seen:
            continue
        seen.add(absolute)
        resolved.append({"url": absolute, "alt": img["alt"], "source": img["source"]})
    return {
        "og_image": parser.meta.get("og:image", "").strip() or None,
        "og_image_alt": parser.meta.get("og:image:alt", "").strip() or None,
        "og_title": parser.meta.get("og:title", "").strip() or None,
        "title": parser.title.strip() or None,
        "images": resolved,
    }


def normalize_tokens(text):
    if not text:
        return set()
    text = text.lower()
    text = re.sub(r"[\[\](_)#×x/\\|,.;:!?'\"`´]+", " ", text)
    tokens = set(re.findall(r"[a-z0-9]{2,}", text))
    # normalize numbers: "017" == "17"
    return {t.lstrip("0") or t for t in tokens if t.lstrip("0") or t == "0"}


def looks_like_logo(url):
    return bool(BAD_IMAGE_RE.search(urllib.parse.urlsplit(url).path))


def corroborate(item, page):
    """Do the page title/URL tokens support the item identity? (#32)"""
    page_tokens = set()
    for text in (page.get("title"), page.get("og_title"), page.get("source_page", "")):
        page_tokens |= normalize_tokens(text)
    item_tokens = normalize_tokens(item.get("title")) | normalize_tokens(item.get("filename"))
    creator = normalize_tokens(item.get("creator"))
    if not item_tokens:
        return 0.0
    overlap = item_tokens & page_tokens
    score = len(overlap) / max(1, len(item_tokens))
    if creator and creator & page_tokens:
        score += 0.2
    return min(score, 1.0)


def choose_candidate(item, page, source_page, existing_preview=None):
    """Pick the best candidate with explicit confidence and review status."""
    domain = urllib.parse.urlsplit(source_page).hostname or ""
    og_abs = None
    if page.get("og_image"):
        try:
            og_abs = urllib.parse.urljoin(source_page, page["og_image"])
        except ValueError:
            og_abs = None
        if not og_abs.startswith(("http://", "https://")):
            og_abs = None
    base = {
        "sourcePage": source_page,
        "domain": domain,
        "pageTitle": page.get("og_title") or page.get("title"),
        "candidateCount": len(page["images"]),
        "imageUrl": None,
        "method": None,
        "alt": None,
        "credit": item.get("creator"),
        "confidence": None,
        "review": "none",
        "ogCandidate": og_abs,  # what og:image pointed at, even when not chosen (#32)
    }

    # 1) existing catalogue preview confirmed present on the page (validation)
    if existing_preview:
        for img in page["images"]:
            if img["url"] == existing_preview or img["url"].split("?")[0] == existing_preview.split("?")[0]:
                base.update({
                    "imageUrl": existing_preview,
                    "method": "gallery-match",
                    "alt": item.get("previewAlt") or page.get("og_image_alt") or img["alt"] or None,
                    "confidence": "high",
                    "review": "confirmed",
                })
                return base

    # 2) og:image candidate (never proof, #32)
    if og_abs:
        logo_like = looks_like_logo(og_abs)
        score = corroborate(item, {**page, "source_page": source_page})
        if logo_like:
            confidence, review = "low", "needs-review"
        elif score >= 0.45:
            confidence, review = "high", "accepted"
        else:
            confidence, review = "medium", "needs-review"
        base.update({
            "imageUrl": og_abs,
            "method": "og:image",
            "alt": page.get("og_image_alt") or item.get("previewAlt"),
            "confidence": confidence,
            "review": review,
        })
        return base

    # 3) first non-logo content image as weak fallback candidate
    for img in page["images"]:
        if not looks_like_logo(img["url"]):
            score = corroborate(item, {**page, "source_page": source_page})
            base.update({
                "imageUrl": img["url"],
                "method": "content-image",
                "alt": img["alt"] or item.get("previewAlt"),
                "confidence": "medium" if score >= 0.45 else "low",
                "review": "needs-review",
            })
            return base

    base["error"] = "no-image"
    return base


def verify_image(fetcher, url):
    """Confirm the candidate URL actually serves an image (#49 non-image, 404)."""
    status, final_url, content_type, body = fetcher.get(url)
    ctype = (content_type or "").lower().split(";")[0].strip()
    path = urllib.parse.urlsplit(final_url).path.lower()
    if ctype.startswith("image/"):
        pass  # definitive: serves an image
    elif ctype in ("", "application/octet-stream", "binary") and path.endswith(IMG_URL_EXT):
        pass  # generic content-type: extension is the only signal available
    else:
        raise ExtractError("non-image", ctype or "unknown content-type")
    if not body:
        raise ExtractError("empty-image", final_url)
    return final_url


def extract_record(item, fetcher, page_cache, verify=True, now=None):
    """Extract one catalogue record into an index entry (never raises)."""
    checked_at = (now or datetime.now(timezone.utc)).isoformat(timespec="seconds")
    entry = {
        "itemId": item.get("id"),
        "sourcePage": None,
        "finalUrl": None,
        "imageUrl": None,
        "domain": None,
        "method": None,
        "alt": None,
        "pageTitle": None,
        "credit": item.get("creator"),
        "confidence": None,
        "review": "none",
        "candidateCount": 0,
        "checkedAt": checked_at,
        "error": None,
        "ogCandidate": None,
    }

    # try item pages first, then the creator's own shop, downloads, collection or profile
    links = item.get("links") or []
    source_pages = []
    for kind in ("cc-page", "creator-downloads", "collection", "creator-shop",
                 "preview-source", "creator-profile"):
        for link in links:
            url = link.get("url")
            if link.get("kind") == kind and url and url not in source_pages:
                source_pages.append(url)
    if not source_pages:
        entry["error"] = "no-source-page"
        return entry

    last_error = None
    for source_page in source_pages:
        entry["sourcePage"] = source_page
        entry["domain"] = (urllib.parse.urlsplit(source_page).hostname or "").lower() or None
        try:
            fetcher.check_allowed(source_page)
            if not fetcher.robots_allows(source_page):
                raise ExtractError("robots-disallowed", source_page)
            if source_page in page_cache:
                page, final_url = page_cache[source_page]
            else:
                status, final_url, ctype, body = fetcher.get(source_page, want="html")
                if not (ctype or "").startswith("text/html") and "html" not in (ctype or ""):
                    raise ExtractError("non-html", ctype)
                page = parse_page(body, final_url)
                page_cache[source_page] = (page, final_url)
            entry["finalUrl"] = final_url
            chosen = choose_candidate(item, page, source_page,
                                      existing_preview=item.get("previewUrl"))
            entry.update({k: chosen[k] for k in
                          ("imageUrl", "domain", "method", "alt", "pageTitle",
                           "candidateCount", "confidence", "review", "ogCandidate")})
            entry["error"] = None
            if entry["imageUrl"] is None:
                last_error = chosen.get("error") or "no-image"
                entry["error"] = last_error
                continue
            if verify:
                entry["finalImage"] = verify_image(fetcher, entry["imageUrl"])
            else:
                entry["finalImage"] = entry["imageUrl"]
            return entry
        except ExtractError as exc:
            last_error = exc.kind
            entry["error"] = exc.kind
            entry["errorDetail"] = exc.detail[:200]
            entry["confidence"] = None
            entry["review"] = "none"
            continue
        except Exception as exc:  # never let a parse bug kill the run (#47)
            entry["error"] = "internal"
            entry["errorDetail"] = f"{type(exc).__name__}: {exc}"[:200]
            entry["confidence"] = None
            entry["review"] = "none"
            continue
    if entry.get("error") is None:
        entry["error"] = last_error or "no-image"
    return entry


# --------------------------------------------------------------------------- #
# catalogue / index I/O
# --------------------------------------------------------------------------- #

def load_catalogue(root=ROOT):
    records = []
    for path in sorted(root.glob(CATALOGUE_GLOB)):
        with path.open(encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line:
                    records.append(json.loads(line))
    return records


def load_index(path):
    entries = {}
    p = Path(path)
    if p.exists():
        with p.open(encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line:
                    e = json.loads(line)
                    entries[e["itemId"]] = e
    return entries


def save_index(entries, path):
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("w", encoding="utf-8", newline="\n") as fh:
        for key in sorted(entries):
            fh.write(json.dumps(entries[key], ensure_ascii=False) + "\n")


def select_pilot(records, limit):
    """Bounded pilot (#33): representative sample across creator sources.

    Priority: item or creator pages without preview (missing-preview work), then
    preview-source validations, then pages with preview (link validation). Keeps
    at most a few identical blocked domains so the pilot stays small.
    """
    kinds_order = ("cc-page", "creator-downloads", "collection", "creator-shop",
                   "preview-source", "creator-profile")

    def kinds(rec, kind):
        return [l for l in (rec.get("links") or []) if l.get("kind") == kind and l.get("url")]

    def pages_of(rec):
        return [l["url"] for k in kinds_order for l in kinds(rec, k)]

    no_preview = [r for r in records if not r.get("previewUrl") and pages_of(r)]
    with_preview = [r for r in records if r.get("previewUrl") and pages_of(r)]
    preview_src = [r for r in records if kinds(r, "preview-source") and r.get("previewUrl")
                   and r not in with_preview]

    selected, seen_pages, per_domain = [], set(), {}

    def take(recs, cap_per_domain=None):
        for rec in recs:
            if len(selected) >= limit:
                return
            pages = pages_of(rec)
            page = pages[0] if pages else None
            if not page or page in seen_pages:
                continue
            host = (urllib.parse.urlsplit(page).hostname or "").lower()
            if cap_per_domain and per_domain.get(host, 0) >= cap_per_domain:
                continue
            seen_pages.add(page)
            per_domain[host] = per_domain.get(host, 0) + 1
            selected.append(rec)

    take(no_preview, cap_per_domain=6)      # missing previews across creator pages
    take(preview_src, cap_per_domain=16)    # gallery validation sample
    take(with_preview, cap_per_domain=6)    # link validation
    take(no_preview)                        # fill remaining budget
    return selected


# --------------------------------------------------------------------------- #
# CLI
# --------------------------------------------------------------------------- #

def main(argv=None):
    ap = argparse.ArgumentParser(description="Oobega build-time preview extraction (bounded pilot)")
    ap.add_argument("--limit", type=int, default=24, help="max source pages (default 24)")
    ap.add_argument("--out", default=str(ROOT / DEFAULT_OUT))
    ap.add_argument("--dry-run", action="store_true", help="do not write the index")
    ap.add_argument("--no-verify", action="store_true", help="skip image verification fetches")
    ap.add_argument("--refresh", action="store_true", help="re-extract even if cached successfully")
    ap.add_argument("--allow-local", action="store_true", help=argparse.SUPPRESS)
    ap.add_argument("--timeout", type=float, default=REQUEST_TIMEOUT)
    args = ap.parse_args(argv)

    records = load_catalogue()
    pilot = select_pilot(records, args.limit)
    entries = load_index(args.out)

    print(f"catalogue: {len(records)} records | pilot: {len(pilot)} source pages | "
          f"index: {len(entries)} cached entries")

    fetcher = Fetcher(timeout=args.timeout, allow_local=args.allow_local)
    page_cache = {}
    stats = {"ok": 0, "cached": 0, "error": 0}

    for i, item in enumerate(pilot, 1):
        cached = entries.get(item["id"])
        if cached and not args.refresh and cached.get("error") is None:
            stats["cached"] += 1
            continue
        entry = extract_record(item, fetcher, page_cache, verify=not args.no_verify)
        entries[item["id"]] = entry
        status = "ERR " + entry["error"] if entry["error"] else \
                 f"{entry['method']} [{entry['confidence']}/{entry['review']}]"
        print(f"[{i}/{len(pilot)}] {item['id']} {status} :: {(entry.get('sourcePage') or '')[:70]}")
        stats["error" if entry["error"] else "ok"] += 1

    if not args.dry_run:
        save_index(entries, args.out)
        print(f"wrote {args.out} ({len(entries)} entries)")

    by_domain = {}
    for e in entries.values():
        d = e.get("domain") or "none"
        by_domain.setdefault(d, {"found": 0, "errors": 0, "accepted": 0, "needs-review": 0, "confirmed": 0})
        if e.get("imageUrl"):
            by_domain[d]["found"] += 1
        if e.get("error"):
            by_domain[d]["errors"] += 1
        rev = e.get("review")
        if rev in ("accepted", "needs-review", "confirmed"):
            by_domain[d][rev] += 1
    print("summary:", json.dumps({"run": stats, "by_domain": by_domain}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
