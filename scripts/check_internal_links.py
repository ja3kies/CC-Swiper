#!/usr/bin/env python3
"""Internal link checker for CC-Swiper (GitHub Pages site).

Vendored logic based on opreto/visual-regression core/links.js, adapted for
CC-Swiper's two specifics:
  1. Absolute URLs use the /CC-Swiper/ prefix (GitHub Pages project site).
     Strip it before resolving against the repo root.
  2. Hash routes (#/createurs?name=...) are SPA routes, not file anchors.
     Skip anchor verification for them; only verify the base page exists.

Writes output/links.json in the format enforce.js expects:
  { checked, files, brokenCount, broken: [{source, target, reason}], error? }

Exit code 0 if no broken links, 1 otherwise.
"""

import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse, unquote

SITE_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".")
OUTPUT_DIR = Path("output")
INTERNAL_HOSTS = {"ja3kies.github.io"}
BASE_PREFIX = "/CC-Swiper"


def walk_html(root):
    out = []
    for p in root.rglob("*.html"):
        out.append(p)
    return sorted(out)


def extract_targets(html):
    cleaned = re.sub(r"<script\b[^>]*>.*?</script>", "", html, flags=re.S | re.I)
    cleaned = re.sub(r"<style\b[^>]*>.*?</style>", "", cleaned, flags=re.S | re.I)
    targets = []
    for m in re.finditer(r'\b(?:href|src)\s*=\s*("([^"]*)"|\'([^\']*)\')', cleaned, re.I):
        val = (m.group(2) if m.group(2) is not None else m.group(3)).strip()
        if not val or re.search(r"[{}]", val) or "${" in val:
            continue
        targets.append(val)
    return targets


def anchors_for(path):
    try:
        html = path.read_text(encoding="utf-8", errors="replace")
    except Exception:
        return set()
    return set(m.group(2) or m.group(3) for m in re.finditer(r'\b(?:id|name)\s*=\s*("([^"]*)"|\'([^\']*)\')', html, re.I) if (m.group(2) or m.group(3)).strip())


_anchor_cache = {}


def get_anchors(path):
    if path not in _anchor_cache:
        _anchor_cache[path] = anchors_for(path)
    return _anchor_cache[path]


def classify(raw, file_dir_rel):
    val = raw.strip()
    if not val:
        return None
    if val.startswith("#"):
        return ("anchor-self", "", val[1:]) if False else ("skip", None, None)
    # non-http schemes
    scheme = re.match(r"^([a-z][a-z0-9+.\-]*):", val, re.I)
    if scheme and scheme.group(1).lower() not in ("http", "https") and not val.startswith("//"):
        return ("skip", None, None)

    host = None
    pathname = val
    hash_part = ""

    if re.match(r"^https?://", val, re.I) or val.startswith("//"):
        try:
            u = urlparse(val if not val.startswith("//") else "https:" + val)
        except Exception:
            return ("skip", None, None)
        host = u.netloc
        pathname = u.path
        hash_part = u.fragment
        if host not in INTERNAL_HOSTS:
            return ("external", None, None)
    else:
        # relative or root-relative
        hash_idx = val.find("#")
        if hash_idx >= 0:
            hash_part = val[hash_idx + 1:]
            pathname = val[:hash_idx]
        q_idx = pathname.find("?")
        if q_idx >= 0:
            pathname = pathname[:q_idx]
        if pathname == "":
            if hash_part:
                return ("anchor-self", None, hash_part)
            return ("skip", None, None)
        if not pathname.startswith("/"):
            pathname = os.path.normpath(os.path.join(file_dir_rel, pathname))
            # ensure leading /
            if not pathname.startswith("/"):
                pathname = "/" + pathname
        # normalize
        pathname = "/" + os.path.normpath(pathname.lstrip("/")) if not pathname.startswith("/") else pathname

    pathname = pathname.split("?")[0]
    # strip /CC-Swiper prefix
    if pathname.startswith(BASE_PREFIX + "/") or pathname == BASE_PREFIX:
        pathname = pathname[len(BASE_PREFIX):] or "/"
    return ("internal", pathname, hash_part)


def resolve_site_path(site_dir, p):
    clean = unquote(p)
    if clean.endswith("/"):
        candidates = [site_dir / clean.lstrip("/") / "index.html"]
    else:
        full = site_dir / clean.lstrip("/")
        candidates = [full, full / "index.html", Path(str(full) + ".html")]
    for c in candidates:
        try:
            if c.is_file():
                return c
        except Exception:
            pass
    return None


def main():
    site_dir = SITE_DIR.resolve()
    html_files = walk_html(site_dir)

    broken = []
    seen = set()
    checked = 0

    for f in html_files:
        rel_file = "/" + f.relative_to(site_dir).as_posix()
        file_dir_rel = os.path.dirname(rel_file)
        try:
            html = f.read_text(encoding="utf-8", errors="replace")
        except Exception as e:
            broken.append({"source": rel_file, "target": rel_file, "reason": f"unreadable file: {e}"})
            continue

        for raw in extract_targets(html):
            result = classify(raw, file_dir_rel)
            if result is None:
                continue
            kind, path_val, hash_val = result
            if kind in ("skip", "external"):
                continue
            if kind == "anchor-self":
                if hash_val and not hash_val.startswith("/"):
                    if hash_val not in get_anchors(f):
                        key = f"{rel_file}|{raw}|missing anchor #{hash_val}"
                        if key not in seen:
                            seen.add(key)
                            broken.append({"source": rel_file, "target": raw, "reason": f"missing anchor #{hash_val}"})
                continue

            # internal
            checked += 1
            target = resolve_site_path(site_dir, path_val)
            if not target:
                key = f"{rel_file}|{raw}|target not found: {path_val}"
                if key not in seen:
                    seen.add(key)
                    broken.append({"source": rel_file, "target": raw, "reason": f"target not found: {path_val}"})
                continue
            # hash check: skip SPA routes (hash starts with /), verify normal anchors
            if hash_val and not hash_val.startswith("/") and not hash_val.startswith("?"):
                # strip query from hash
                h = hash_val.split("?")[0]
                if h and h not in get_anchors(target):
                    key = f"{rel_file}|{raw}|missing anchor #{h} in {path_val}"
                    if key not in seen:
                        seen.add(key)
                        broken.append({"source": rel_file, "target": raw, "reason": f"missing anchor #{h} in {path_val}"})

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    report = {
        "checked": checked,
        "files": len(html_files),
        "brokenCount": len(broken),
        "broken": broken,
    }
    (OUTPUT_DIR / "links.json").write_text(json.dumps(report, indent=2))

    if broken:
        print(f"[links] {len(broken)} broken internal link(s):")
        for b in broken[:50]:
            print(f"  {b['source']}  ->  {b['target']}  ({b['reason']})")
        if len(broken) > 50:
            print(f"  ...and {len(broken) - 50} more")
        sys.exit(1)
    print(f"[links] OK — checked {checked} internal links, 0 broken")
    sys.exit(0)


if __name__ == "__main__":
    main()
