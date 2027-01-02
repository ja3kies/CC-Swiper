#!/usr/bin/env python3
"""Contrôle avant push : refuse un fichier suivi qui contient une clé qui ressemble à un secret.

Motifs : github_pat_, ghp_ (et gho_/ghu_/ghs_/ghr_), fc- (Firecrawl), clés longues en
hexadécimal ou base64 dans un fichier de configuration. Sortie : chemin:ligne et type,
valeur masquée. Code de retour 1 si un secret est trouvé.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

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
        path = ROOT / rel
        try:
            data = path.read_bytes()
        except OSError:
            continue
        if is_binary(data):
            continue
        problems.extend(scan_text(rel, data.decode('utf-8', errors='replace')))
    return problems


def main() -> int:
    problems = scan_repo()
    if problems:
        print('Contrôle refusé : une clé ou un jeton ressemble à un secret dans un fichier suivi.', file=sys.stderr)
        for problem in problems[:50]:
            print(f'  {problem}', file=sys.stderr)
        if len(problems) > 50:
            print(f'  … et {len(problems) - 50} autres.', file=sys.stderr)
        print('Retire la valeur, change la clé chez le service concerné, puis relance le push.', file=sys.stderr)
        return 1
    print(f'Contrôle avant push : {len(tracked_files())} fichiers suivis, aucun secret détecté.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
