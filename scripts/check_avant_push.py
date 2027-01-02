#!/usr/bin/env python3
"""Contrôles obligatoires avant de pousser une branche Oobega.

Lance les tests Python et Node, puis les contrôles de données et de fichiers générés.
Sans Playwright : le test de fumée et le contraste restent en CI.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def commands():
    node = "node"
    tests = [str(path.relative_to(ROOT)) for path in sorted((ROOT / "tests").glob("*.test.mjs"))]
    result = [
        ("Tests Python", [sys.executable, "-m", "unittest", "discover", "-s", "scripts", "-p", "test_*.py"], ROOT),
        ("Tests Node", [node, "--test", *tests], ROOT) if tests else ("Tests Node", None, ROOT),
        ("Validation du catalogue", [sys.executable, "scripts/validate_catalogue.py"], ROOT),
        ("Manifeste", [sys.executable, "scripts/build_catalogue_manifest.py", "--check"], ROOT),
        ("Index de recherche", [sys.executable, "scripts/build_search_index.py", "--check"], ROOT),
        ("Pages SEO", [sys.executable, "scripts/build_seo.py", "--check"], ROOT),
        ("Cache des aperçus", [sys.executable, "scripts/cache_previews.py", "--check"], ROOT),
        ("Preuves SFS", [sys.executable, "scripts/check_sfs_proofs.py"], ROOT),
        ("Couverture SFS", [sys.executable, "scripts/sfs_coverage.py"], ROOT),
    ]
    return result


def main() -> int:
    failed = []
    for label, command, cwd in commands():
        print(f"== {label} ==")
        if command is None:
            print("aucun test trouvé")
            failed.append(label)
            continue
        result = subprocess.run(command, cwd=cwd)
        if result.returncode != 0:
            failed.append(label)
            print(f"ÉCHEC : {label} (code {result.returncode})")
            break
    if failed:
        print(f"Contrôles avant poussée en échec : {', '.join(failed)}")
        return 1
    print("Tous les contrôles avant poussée sont au vert.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
