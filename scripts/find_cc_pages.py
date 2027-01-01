#!/usr/bin/env python3
"""Find official CC pages for catalogue items lacking a cc-page link.

Reusable and resumable: state is stored in scripts/cc-pages-state.json.
Each run processes up to --limit items (default 50) and resumes where it stopped.

Usage:
  python scripts/find_cc_pages.py [--limit 50] [--offset 0] [--delay 2.0]
  python scripts/find_cc_pages.py --apply   # apply found links to catalogue
"""
from __future__ import annotations

import argparse
import json
import re
import time
import urllib.request
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
STATE_FILE = ROOT / "scripts" / "cc-pages-state.json"
FOUND_FILE = ROOT / "scripts" / "cc-pages-found.json"

ALLOWED_DOMAINS = {
    "patreon.com", "curseforge.com", "thesimsresource.com", "tumblr.com",
    "shoestopia.cc", "cecesimsxo.com", "eunosims.tistory.com", "serenity-cc.net",
    "sims4mods", "naver.com", "tistory.com",
}
AGGREGATOR_HINTS = [
    "musthavemods", "sims4mods.cc", "snootysims", "simsfinds", "modshost",
    "sims4pack", "wewantmods", "gamersplan", "sims4community", "sims4mod",
    "thesimscatalog", "sims4downloads", "modthesims",
]

COMMON_WORDS = {"sims", "hair", "the", "and", "for", "with", "pack", "set", "collection"}

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"


def load_catalogue():
    items = []
    for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            r = json.loads(line)
            links = r.get("links", [])
            if any(l.get("kind") == "cc-page" for l in links):
                continue
            items.append(r)
    return items


def load_state():
    if STATE_FILE.exists():
        try:
            return json.loads(STATE_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_state(state):
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def load_found():
    if FOUND_FILE.exists():
        try:
            return json.loads(FOUND_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []
    return []


def save_found(found):
    FOUND_FILE.write_text(json.dumps(found, ensure_ascii=False, indent=2), encoding="utf-8")


def clean_title(title):
    # Remove versions, sizes, #, .package, bracketed descriptions
    t = title or ""
    t = re.sub(r"\.package$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"#\d+", "", t)
    t = re.sub(r"\[[^\]]*\]", "", t)
    t = re.sub(r"\([^)]*\)", "", t)
    t = re.sub(r"\s+V\d+(\.\d+)?", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def guess_creator(record):
    creator = record.get("creator", "")
    if creator and creator != "Non identifié":
        return creator
    fn = record.get("filename", "")
    # bracket
    m = re.match(r"^\[([^\]]+)\]", fn)
    if m:
        return m.group(1).strip()
    # first token before _ or space or -
    m = re.match(r"^([^_\s\-]+)", fn)
    if m:
        tok = m.group(1).strip()
        if tok and not tok.isdigit():
            return tok
    return ""


def is_allowed_domain(url):
    try:
        host = urllib.parse.urlparse(url).netloc.lower()
    except Exception:
        return False
    for d in ALLOWED_DOMAINS:
        if d in host:
            return True
    return False


def is_aggregator(url):
    low = url.lower()
    return any(h in low for h in AGGREGATOR_HINTS)


def fetch_page(url, timeout=15):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = resp.read(200000)
            charset = resp.headers.get_content_charset() or "utf-8"
            return data.decode(charset, errors="replace")
    except Exception:
        return None


def significant_words(text):
    words = re.findall(r"[a-zA-ZÀ-ÿ0-9]+", text.lower())
    return [w for w in words if len(w) > 3 and w not in COMMON_WORDS]


def verify_page(content, creator, title):
    if not content:
        return False
    low = content.lower()
    creator_low = creator.lower() if creator else ""
    # creator must appear
    if creator_low and creator_low not in low:
        # try without spaces
        if creator_low.replace(" ", "") not in low.replace(" ", ""):
            return False
    # title or significant words
    title_low = title.lower()
    if title_low and title_low in low:
        return True
    sig = significant_words(title)
    if not sig:
        return bool(creator_low and creator_low in low)
    hits = sum(1 for w in sig if w in low)
    return hits >= max(1, len(sig) // 2)


def find_outgoing_aggregator(content):
    if not content:
        return []
    # find hrefs
    urls = re.findall(r'href=["\']([^"\']+)["\']', content)
    out = []
    for u in urls:
        if u.startswith("http") and is_allowed_domain(u) and not is_aggregator(u):
            out.append(u)
    # dedupe
    seen = set()
    res = []
    for u in out:
        if u not in seen:
            seen.add(u)
            res.append(u)
    return res


def search_ddgs(query, max_results=5):
    try:
        from ddgs import DDGS
    except ImportError:
        from duckduckgo_search import DDGS
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=max_results))
        return results
    except Exception as e:
        return []


def process_item(record, state, found, delay):
    rid = record["id"]
    if rid in state:
        return state[rid]
    creator = guess_creator(record)
    title = record.get("title", "")
    cleaned = clean_title(title)

    result = {"id": rid, "status": "miss", "url": "", "reason": "", "creator_used": creator, "query": ""}

    # Query 1: creator + cleaned title + sims 4
    queries = []
    if creator:
        queries.append(f"{creator} {cleaned} sims 4")
    queries.append(f"{cleaned} sims 4 cc")

    all_results = []
    for q in queries:
        result["query"] = q
        r = search_ddgs(q, max_results=5)
        all_results.extend(r)
        time.sleep(delay)
        if r:
            break

    # Evaluate candidates
    candidate_urls = []
    for r in all_results:
        url = r.get("href") or r.get("url") or ""
        title_r = r.get("title", "")
        if not url:
            continue
        # allowed domain directly
        if is_allowed_domain(url) and not is_aggregator(url):
            candidate_urls.append((url, title_r, r.get("body", "")))
        elif is_aggregator(url):
            # fetch and find outgoing
            content = fetch_page(url)
            outgoing = find_outgoing_aggregator(content)
            for ou in outgoing:
                candidate_urls.append((ou, title_r, ""))

    # Dedupe candidates
    seen = set()
    uniq = []
    for u, t, b in candidate_urls:
        if u not in seen:
            seen.add(u)
            uniq.append((u, t, b))

    # Verify each candidate
    found_url = ""
    for url, t_r, body in uniq:
        # quick check: url contains creator or title hints
        content = fetch_page(url)
        if content is None:
            # can't fetch; accept if domain allowed and title matches loosely
            if is_allowed_domain(url):
                # accept based on search result title
                if creator and creator.lower() in (t_r + " " + body).lower():
                    found_url = url
                    break
            continue
        if verify_page(content, creator, title):
            # also check creator name in url or page
            found_url = url
            break

    if found_url:
        # Strip query params (language, etc.)
        found_url = found_url.split('?')[0]
        result["status"] = "found"
        result["url"] = found_url
        result["reason"] = "verified"
        # add to found list
        entry = {"creator": creator, "piece": cleaned, "url": found_url, "source": "ddgs-search"}
        # avoid dup
        if not any(f.get("url") == found_url and f.get("creator") == creator and f.get("piece") == cleaned for f in found):
            found.append(entry)
        save_found(found)
    else:
        result["status"] = "miss"
        result["reason"] = "no verified candidate"

    state[rid] = result
    save_state(state)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=50)
    parser.add_argument("--offset", type=int, default=0)
    parser.add_argument("--delay", type=float, default=2.0)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    if args.apply:
        apply_found()
        return

    items = load_catalogue()
    state = load_state()
    found = load_found()

    # filter to unprocessed
    todo = [it for it in items if it["id"] not in state]
    # apply offset/limit
    batch = todo[args.offset:args.offset + args.limit]

    print(f"Total items without cc-page: {len(items)}")
    print(f"Already processed: {len(state)}")
    print(f"Remaining: {len(todo)}")
    print(f"This batch: {len(batch)}")

    t0 = time.time()
    found_count = 0
    miss_count = 0
    for i, rec in enumerate(batch):
        res = process_item(rec, state, found, args.delay)
        if res["status"] == "found":
            found_count += 1
        else:
            miss_count += 1
        if (i + 1) % 5 == 0:
            elapsed = time.time() - t0
            print(f"  {i+1}/{len(batch)} done, found={found_count}, miss={miss_count}, elapsed={elapsed:.1f}s")

    elapsed = time.time() - t0
    print(f"\nBatch done: {len(batch)} items in {elapsed:.1f}s ({elapsed/max(1,len(batch)):.2f}s/item)")
    print(f"Found: {found_count}, Miss: {miss_count}, Rate: {found_count/max(1,len(batch))*100:.1f}%")


def apply_found():
    """Apply found links to catalogue NDJSON files by id."""
    state = load_state()
    # build id->url map
    url_by_id = {}
    for rid, res in state.items():
        if res.get("status") == "found" and res.get("url"):
            url_by_id[rid] = res["url"]

    total = 0
    for path in sorted(ASSETS.glob("catalogue-[0-9][0-9].ndjson")):
        lines = path.read_text(encoding="utf-8").splitlines()
        changed = 0
        for idx, line in enumerate(lines):
            if not line.strip():
                continue
            rec = json.loads(line)
            rid = rec.get("id")
            if rid in url_by_id:
                url = url_by_id[rid]
                links = rec.setdefault("links", [])
                if not any(l.get("kind") == "cc-page" for l in links):
                    links.insert(0, {"label": "Page du CC", "url": url, "kind": "cc-page"})
                    lines[idx] = json.dumps(rec, ensure_ascii=False, separators=(",", ":"))
                    changed += 1
                    total += 1
        if changed:
            path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="")
    print(f"Applied {total} cc-page links to catalogue")


if __name__ == "__main__":
    main()
