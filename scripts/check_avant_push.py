#!/usr/bin/env python3
"""Controles avant poussée : branche, preuves, tests, chiffres de la doc."""

import argparse
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def run(cmd, cwd=ROOT):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)


def check_branch():
    errors = []
    # Ancêtre commun avec main
    mb = run(["git", "merge-base", "main", "HEAD"])
    if mb.returncode != 0 or not mb.stdout.strip():
        errors.append("Pas d'ancêtre commun avec main.")
        return errors
    # Basée sur main : main doit être ancêtre de HEAD
    anc = run(["git", "merge-base", "--is-ancestor", "main", "HEAD"])
    if anc.returncode != 0:
        errors.append("La branche n'est pas basée sur main (main n'est pas ancêtre de HEAD).")
    return errors


def check_proof_tables():
    errors = []
    md_files = []
    for root, _, files in os.walk(ROOT):
        # ignorer .git, node_modules, archive
        if "/.git" in root or "/node_modules" in root or "/docs/archive" in root:
            continue
        for fn in files:
            if fn.endswith(".md"):
                md_files.append(os.path.join(root, fn))
    for path in md_files:
        try:
            with open(path, encoding="utf-8") as fh:
                for i, line in enumerate(fh, 1):
                    # Ne scanner que les lignes de tableau markdown
                    if not line.lstrip().startswith("|"):
                        continue
                    low = line.lower()
                    if re.search(r"\bconfirm[eé]s?\b", low):
                        if "http://" not in line and "https://" not in line:
                            rel = os.path.relpath(path, ROOT)
                            errors.append(
                                "Preuve sans URL : {}:{} : {}".format(
                                    rel, i, line.strip()[:120]
                                )
                            )
        except (OSError, UnicodeDecodeError):
            continue
    return errors


def real_counts():
    recs = []
    for f in sorted(glob.glob(os.path.join(ROOT, "assets", "catalogue-*.ndjson"))):
        with open(f, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if line:
                    recs.append(json.loads(line))
    creators = set(r.get("creator") for r in recs if r.get("creator"))
    profiles = 0
    cp_path = os.path.join(ROOT, "scripts", "creator-profiles.json")
    if os.path.exists(cp_path):
        with open(cp_path, encoding="utf-8") as fh:
            cp = json.load(fh)
        creators_dict = cp.get("creators", {})
        profiles = len(creators_dict) if isinstance(creators_dict, dict) else len(cp)
    return {
        "fiches": len(recs),
        "aperçus": sum(1 for r in recs if r.get("previewUrl")),
        "créateurs": len(creators),
        "profils": profiles,
    }


def check_doc_numbers():
    errors = []
    counts = real_counts()
    doc_files = ["README.md", "docs/PRD.md"]
    # Patterns ciblés sur les annonces de totaux
    patterns = [
        (r"catalogue (?:public )?de (\d[\d ]*) fiches", "fiches", counts["fiches"]),
        (r"(\d[\d ]*) (?:avec image|avec aperçu public)", "aperçus", counts["aperçus"]),
        (r"(\d[\d ]*) profils vérifiés", "profils", counts["profils"]),
        (r"(\d[\d ]*) créateurs (?:distincts|vérifiés)", "créateurs", counts["créateurs"]),
    ]
    for rel in doc_files:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
        for pat, concept, real in patterns:
            for m in re.finditer(pat, text, re.IGNORECASE):
                num = int(m.group(1).replace(" ", ""))
                if num != real:
                    errors.append(
                        "{} : {} annonce {} (réel : {}).".format(rel, concept, num, real)
                    )
    seen = set()
    uniq = []
    for e in errors:
        if e not in seen:
            seen.add(e)
            uniq.append(e)
    return uniq


def run_tests():
    errors = []
    # Node
    r = run(["node", "--test", "tests/*.test.mjs"], cwd=ROOT)
    # node --test avec glob : le shell doit expandre ; run sans shell ne glob pas. Utiliser shell.
    r = subprocess.run(
        "node --test tests/*.test.mjs", cwd=ROOT, shell=True, capture_output=True, text=True
    )
    if r.returncode != 0:
        errors.append("Tests Node en échec (code {}).".format(r.returncode))
    # Python
    r = subprocess.run(
        "python3 -m unittest discover -s scripts -p 'test_*.py'",
        cwd=ROOT, shell=True, capture_output=True, text=True,
    )
    if r.returncode != 0:
        errors.append("Tests Python en échec (code {}).".format(r.returncode))
    return errors


def main():
    parser = argparse.ArgumentParser(description="Contrôles avant poussée.")
    parser.add_argument("--check", action="store_true", help="Mode CI (vérification complète).")
    parser.add_argument("--no-tests", action="store_true", help="Ne pas lancer les tests.")
    parser.add_argument("--no-proof-scan", action="store_true", help="Ne pas scanner les preuves.")
    parser.add_argument("--no-doc-numbers", action="store_true", help="Ne pas vérifier les chiffres de la doc.")
    args = parser.parse_args()

    all_errors = []

    print("=== Branche ===")
    be = check_branch()
    for e in be:
        print("ERREUR:", e)
    all_errors.extend(be)

    if not args.no_proof_scan:
        print("=== Preuves ===")
        pe = check_proof_tables()
        for e in pe:
            print("ERREUR:", e)
        all_errors.extend(pe)

    if not args.no_doc_numbers:
        print("=== Chiffres de la doc ===")
        de = check_doc_numbers()
        for e in de:
            print("ERREUR:", e)
        all_errors.extend(de)

    if not args.no_tests:
        print("=== Tests ===")
        te = run_tests()
        for e in te:
            print("ERREUR:", e)
        all_errors.extend(te)

    print()
    if all_errors:
        print("ECHEC : {} erreur(s).".format(len(all_errors)))
        for e in all_errors:
            print(" -", e)
        sys.exit(1)
    else:
        print("OK : tous les controles passent.")
        sys.exit(0)


if __name__ == "__main__":
    main()
