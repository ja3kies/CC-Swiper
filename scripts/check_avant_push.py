#!/usr/bin/env python3
"""Controles avant poussée : branche, preuves, tests, chiffres de la doc."""

from __future__ import annotations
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


def _git_ref_exists(ref):
    r = run(["git", "rev-parse", "--verify", ref])
    return r.returncode == 0


def check_branch():
    errors = []
    # Choisir la référence : origin/main si elle existe, sinon main local
    if _git_ref_exists("origin/main"):
        ref = "origin/main"
        # Vérifier que main local est à jour
        if _git_ref_exists("main"):
            local_sha = run(["git", "rev-parse", "main"]).stdout.strip()
            remote_sha = run(["git", "rev-parse", "origin/main"]).stdout.strip()
            if local_sha != remote_sha:
                errors.append(
                    "La branche locale 'main' est périmée : elle diffère de 'origin/main'. "
                    "Faites 'git fetch' puis mettez à jour 'main'."
                )
    elif _git_ref_exists("main"):
        ref = "main"
    else:
        errors.append("Ni 'main' ni 'origin/main' n'existe.")
        return errors

    # Ancêtre commun
    mb = run(["git", "merge-base", ref, "HEAD"])
    if mb.returncode != 0 or not mb.stdout.strip():
        errors.append("Pas d'ancêtre commun avec {}.".format(ref))
        return errors
    # Basée sur main : ref doit être ancêtre de HEAD
    anc = run(["git", "merge-base", "--is-ancestor", ref, "HEAD"])
    if anc.returncode != 0:
        errors.append(
            "La branche n'est pas basée sur {} ({} n'est pas ancêtre de HEAD).".format(
                ref, ref
            )
        )
    return errors


def check_branch_name():
    errors = []
    r = run(["git", "rev-parse", "--abbrev-ref", "HEAD"])
    name = r.stdout.strip()
    if name in ("main", "master", "HEAD"):
        return errors
    prefixes = ("feat/", "chore/", "fix/", "docs/")
    if not any(name.startswith(p) for p in prefixes):
        errors.append(
            "Nom de branche sans préfixe reconnu (feat/, chore/, fix/, docs/) : {}.".format(
                name
            )
        )
    return errors


def parse_markdown_tables(text):
    """Retourne la liste des tableaux, chacun = (header, [rows])."""
    tables = []
    lines = text.splitlines()
    i = 0
    n = len(lines)
    while i < n:
        if lines[i].strip().startswith("|"):
            block = []
            while i < n and lines[i].strip().startswith("|"):
                block.append(lines[i])
                i += 1
            if len(block) >= 2:
                header = [c.strip() for c in block[0].strip().strip("|").split("|")]
                sep = block[1].strip()
                if re.match(r"^\|[\s\-:|]+\|$", sep):
                    rows = []
                    for row_line in block[2:]:
                        cells = [c.strip() for c in row_line.strip().strip("|").split("|")]
                        rows.append(cells)
                    tables.append((header, rows))
        else:
            i += 1
    return tables


def find_proof_column(header):
    for idx, h in enumerate(header):
        if "preuve" in h.lower():
            return idx
    return None


def check_proof_content(text, filename, require_proof_column=False):
    """Vérifie un texte Markdown et retourne la liste des erreurs de preuve."""
    errors = []
    tables = parse_markdown_tables(text)
    for header, rows in tables:
        proof_idx = find_proof_column(header)
        if proof_idx is None:
            if require_proof_column:
                errors.append(
                    "{} : tableau sans colonne Preuve.".format(filename)
                )
            continue
        for row in rows:
            # compléter la ligne si besoin
            while len(row) < len(header):
                row.append("")
            line_text = " ".join(row)
            is_confirmed = bool(
                re.search(r"\bconfirm[eé]s?\b", line_text.lower())
            )
            proof_cell = row[proof_idx] if proof_idx < len(row) else ""
            has_url = "http://" in proof_cell or "https://" in proof_cell
            if is_confirmed and not has_url:
                errors.append(
                    "{} : ligne confirmée sans URL dans la colonne Preuve.".format(
                        filename
                    )
                )
    # Cas spécial : fichier prefixes-preuves.md doit avoir au moins un tableau
    # avec colonne Preuve. Si aucun tableau n'a de colonne Preuve, erreur.
    if require_proof_column:
        has_proof = any(
            find_proof_column(h) is not None for h, _ in tables
        )
        if tables and not has_proof:
            errors.append(
                "{} : aucun tableau avec colonne Preuve.".format(filename)
            )
    return errors


def check_proof_tables():
    errors = []
    md_files = []
    for root, _, files in os.walk(ROOT):
        if "/.git" in root or "/node_modules" in root or "/docs/archive" in root:
            continue
        for fn in files:
            if fn.endswith(".md"):
                md_files.append(os.path.join(root, fn))
    for path in md_files:
        rel = os.path.relpath(path, ROOT)
        require = (rel == "scripts/prefixes-preuves.md")
        try:
            with open(path, encoding="utf-8") as fh:
                text = fh.read()
        except (OSError, UnicodeDecodeError):
            continue
        file_errors = check_proof_content(text, rel, require_proof_column=require)
        errors.extend(file_errors)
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


#!/usr/bin/env python3
"""Contrôle avant push : refuse un fichier suivi qui contient une clé qui ressemble à un secret.

Motifs : github_pat_, ghp_ (et gho_/ghu_/ghs_/ghr_), fc- (Firecrawl), clés longues en
hexadécimal ou base64 dans un fichier de configuration, action de workflow non épinglée
par un SHA de 40 caractères, npx sans version exacte. Sortie : chemin:ligne et type,
valeur masquée. Code de retour 1 si un secret est trouvé.
"""
import re
import subprocess
import sys
from pathlib import Path


TOKEN_PATTERNS = [
    ('GitHub token', re.compile(r'(?<![A-Za-z0-9_])(?:github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})')),
    ('Firecrawl key', re.compile(r'(?<![A-Za-z0-9])fc-[A-Za-z0-9]{20,}')),
]
HEX_PATTERN = re.compile(r'(?<![A-Za-z0-9])[A-Fa-f0-9]{32,}(?![A-Za-z0-9])')
BASE64_PATTERN = re.compile(
    r'(?<![A-Za-z0-9+/])(?=[A-Za-z0-9+/]*[A-Z])(?=[A-Za-z0-9+/]*[a-z])(?=[A-Za-z0-9+/]*[0-9])'
    r'[A-Za-z0-9+/]{40,}={0,2}(?![A-Za-z0-9+/=])'
)
CONFIG_SUFFIXES = {'.json', '.jsonc', '.yml', '.yaml', '.toml', '.ini', '.cfg', '.conf', '.env'}
CONFIG_NAMES = {'.env', 'wrangler.jsonc'}
# Fichiers de données volumineux ou générés : pas des fichiers de configuration.
CONFIG_SKIP = (
    'assets/catalogue-', 'assets/catalogue-manifest.json', 'assets/preview-cache.json',
    'assets/search-index.json', 'assets/creator-pages.json', 'scripts/cc-pages',
    'scripts/creator-profiles.json',
)
# Empreintes d’actions GitHub épinglées et hachages déclarés : pas des clés.
SAFE_LINE = re.compile(
    r'\buses:\s|\bsha256\b|\bintegrity\b|\bhash\b|git\+https://github\.com/[^\s"\']+#[0-9a-f]{40}',
    re.IGNORECASE,
)
WORKFLOW_PATH = re.compile(r'^\.github/workflows/[^/]+\.ya?ml$')
USES_LINE = re.compile(r'^\s*(?:-\s*)?uses:\s*([^\s#]+)')
NPX_CALL = re.compile(r'\bnpx\b([^\n]*)')
PINNED_ACTION = re.compile(r'@[0-9a-f]{40}$')
FIXED_VERSION = re.compile(r'^(@[^/\s]+/[^@\s]+|[^@\s]+)@(\d+\.\d+\.\d+(?:[-+][^\s]+)?)$')
NPX_FLAGS_WITH_VALUE = {'--package', '-p'}


def is_workflow(rel: str) -> bool:
    return bool(WORKFLOW_PATH.match(rel))


def scan_workflow_line(line: str) -> list[str]:
    problems = []
    used = USES_LINE.match(line)
    if used:
        value = used.group(1)
        if not value.startswith('./') and not value.startswith('docker://') and not PINNED_ACTION.search(value):
            problems.append(f'action non épinglée par un SHA de 40 caractères ({value})')
    for call in NPX_CALL.finditer(line):
        tokens = call.group(1).strip().split()
        package = ''
        skip = False
        for token in tokens:
            if skip:
                skip = False
                continue
            if token in ('--yes', '-y', '--no-install', '--quiet', '-q'):
                continue
            if token.startswith('-'):
                if token in NPX_FLAGS_WITH_VALUE:
                    skip = True
                continue
            package = token
            break
        if package and not FIXED_VERSION.match(package):
            problems.append(f'npx sans version exacte ({package})')
    return problems


def is_config(rel: str) -> bool:
    if rel.startswith(CONFIG_SKIP):
        return False
    path = Path(rel)
    return path.name in CONFIG_NAMES or path.name.startswith('.env') or path.suffix.lower() in CONFIG_SUFFIXES


def is_binary(data: bytes) -> bool:
    return b'\x00' in data[:4096]


def mask(value: str) -> str:
    if len(value) <= 8:
        return '*' * len(value)
    return f'{value[:3]}…{value[-2:]} ({len(value)} caractères)'


def scan_text(rel: str, text: str) -> list[str]:
    problems = []
    config = is_config(rel)
    for number, line in enumerate(text.splitlines(), 1):
        for label, pattern in TOKEN_PATTERNS:
            for match in pattern.finditer(line):
                problems.append(f'{rel}:{number} : {label} ({mask(match.group(0))})')
        if is_workflow(rel):
            for message in scan_workflow_line(line):
                problems.append(f'{rel}:{number} : {message}')
        if not config or SAFE_LINE.search(line):
            continue
        for label, pattern in [('clé hexadécimale longue', HEX_PATTERN), ('clé base64 longue', BASE64_PATTERN)]:
            for match in pattern.finditer(line):
                problems.append(f'{rel}:{number} : {label} ({mask(match.group(0))})')
    return problems


def tracked_files() -> list[str]:
    output = subprocess.run(
        ['git', 'ls-files', '-z'], cwd=ROOT, check=True, capture_output=True
    ).stdout.decode('utf-8')
    return [name for name in output.split('\0') if name]


def scan_repo() -> list[str]:
    problems = []
    for rel in tracked_files():
        path = os.path.join(ROOT, rel)
        try:
            with open(path, "rb") as fh:
                data = fh.read()
        except OSError:
            continue
        if is_binary(data):
            continue
        problems.extend(scan_text(rel, data.decode('utf-8', errors='replace')))
    return problems

def main():
    parser = argparse.ArgumentParser(description="Contrôles avant poussée.")
    parser.add_argument("--check", action="store_true", help="Mode CI (vérification complète).")
    parser.add_argument("--no-tests", action="store_true", help="Ne pas lancer les tests.")
    parser.add_argument("--no-proof-scan", action="store_true", help="Ne pas scanner les preuves.")
    parser.add_argument("--no-doc-numbers", action="store_true", help="Ne pas vérifier les chiffres de la doc.")
    args = parser.parse_args()

    all_errors = []

    # Scan de secrets (branche fix/jetons-chiffres)
    print("=== Secrets ===")
    secret_problems = scan_repo()
    for p in secret_problems:
        print("ERREUR:", p)
    all_errors.extend(secret_problems)

    print("=== Branche ===")
    be = check_branch()
    for e in be:
        print("ERREUR:", e)
    all_errors.extend(be)
    bne = check_branch_name()
    for e in bne:
        print("ERREUR:", e)
    all_errors.extend(bne)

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
