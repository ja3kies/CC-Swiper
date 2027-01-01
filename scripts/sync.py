#!/usr/bin/env python3
"""Remet tout d’aplomb : données propagées, manifeste, version du cache. Relançable sans risque."""
import hashlib
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def shell_files():
    """Fichiers dont un changement doit renouveler le cache hors ligne."""
    patterns = ("*.html", "manifest.webmanifest", "assets/*.js", "assets/*.css", "assets/*.json",
                "assets/js/**/*.js")
    return sorted({p for pattern in patterns for p in ROOT.glob(pattern)})


def cache_version(sw_text):
    digest = hashlib.sha256()
    # La ligne CACHE est exclue, sinon la version changerait à chaque passage.
    digest.update(re.sub(r"const CACHE = '[^']*';", "", sw_text.replace("\r\n", "\n")).encode())
    for path in shell_files():
        data = path.read_bytes()
        if path.suffix != ".woff":
            data = data.replace(b"\r\n", b"\n")
        digest.update(path.relative_to(ROOT).as_posix().encode() + data)
    return f"oobega-v{int(digest.hexdigest()[:12], 16)}"


def main():
    for name in ("merge_catalogue_duplicates", "merge_creators", "apply_creator_prefixes", "apply_title_fixes", "enrich_creator_profiles", "apply_cc_pages", "build_catalogue_manifest", "build_search_index", "build_seo"):
        subprocess.run([sys.executable, str(ROOT / "scripts" / f"{name}.py")], check=True, cwd=ROOT)
    sw = ROOT / "sw.js"
    text = sw.read_bytes().decode("utf-8")
    new = re.sub(r"const CACHE = '[^']*';", f"const CACHE = '{cache_version(text)}';", text, count=1)
    if new != text:
        sw.write_bytes(new.encode("utf-8"))


if __name__ == "__main__":
    main()
