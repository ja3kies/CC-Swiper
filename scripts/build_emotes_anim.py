#!/usr/bin/env python3
"""Variantes animées de deux émoticônes Oobega (micro-animations).

- emote-error-spin.svg : le plumbob de la mascotte tourne sur lui-même.
- emote-refresh-spin.svg : la boucle de chargement tenue dans les mains tourne.

Les SVG de référence (oobega-emotes) ne changent pas : le script lit emote-error.svg et
emote-refresh.svg, enveloppe les tracés du plumbob (ou de la boucle) dans un groupe qui
tourne autour de son centre, et écrit les variantes « -spin ». Le dessin reste identique :
mêmes tracés, mêmes couleurs, même ordre. Le site affiche la variante animée avec
<picture> seulement si « réduire les animations » n'est pas actif ; sinon il garde l'image fixe.

Usage :
  python3 scripts/build_emotes_anim.py           # écrit les variantes
  python3 scripts/build_emotes_anim.py --check   # vérifie sans écrire (code 1 si écart)
"""
from __future__ import annotations

import argparse
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EMOTES = ROOT / "assets" / "brand" / "emotes"

# Indices des <path> (0 = premier) mesurés sur les SVG de référence ; pivot = centre de la
# boîte englobante de ces tracés, en unités du viewBox. L'empreinte sha256 empêche de
# régénérer sur un dessin qui aurait changé (les indices ne voudraient plus rien dire).
VARIANTS = {
    "error": {
        "source": "emote-error.svg",
        "output": "emote-error-spin.svg",
        "sha256": "252a4f6b94b8260ed99f05f3764edcc487848cca3b8e36528d1d9a51d9f64b04",
        "paths": [3, 7, 21, 34, 55, 59, 64, 70, 71, 73, 77, 84, 93],  # plumbob (losange vert)
        "pivot": (998.7, 263.6),
        "duration": "2.8s",
        "what": "plumbob",
    },
    "refresh": {
        "source": "emote-refresh.svg",
        "output": "emote-refresh-spin.svg",
        "sha256": "70c333511680171ac5961608a9afdf64cd1f9aded3ed93a0ec061c4cfc606ca8",
        "paths": [8, 9, 14, 17, 30, 31, 57, 60, 64, 69, 71, 76],  # boucle à deux flèches
        "pivot": (944.4, 935.8),
        "duration": "1.4s",
        "what": "boucle de chargement",
    },
}

PATH_RE = re.compile(r"<path\b[^>]*?/>")
OPEN_RE = re.compile(r"<svg\b[^>]*>")


def style(duration):
    return (f"<style>.emote-spin{{animation:emote-spin {duration} linear infinite}}"
            f"@keyframes emote-spin{{to{{transform:rotate(360deg)}}}}</style>")


def build(key, source_text):
    """Texte SVG animé à partir du SVG de référence (lève ValueError si le dessin a changé)."""
    variant = VARIANTS[key]
    digest = hashlib.sha256(source_text.encode("utf-8")).hexdigest()
    if digest != variant["sha256"]:
        raise ValueError(f"{variant['source']} a changé (sha256 {digest[:12]}…) : revérifier les indices des tracés")
    paths = list(PATH_RE.finditer(source_text))
    if not paths or max(variant["paths"]) >= len(paths):
        raise ValueError(f"{variant['source']} : indice de tracé hors limite")
    cx, cy = variant["pivot"]
    wrappers = (
        f'<g transform="translate({cx} {cy})"><g class="emote-spin">'
        f'<g transform="translate(-{cx} -{cy})">', "</g></g></g>"
    )
    selected = set(variant["paths"])
    out, cursor = [], 0
    for index, match in enumerate(paths):
        out.append(source_text[cursor:match.start()])
        out.append(wrappers[0] + match.group(0) + wrappers[1] if index in selected else match.group(0))
        cursor = match.end()
    out.append(source_text[cursor:])
    text = "".join(out)
    opening = OPEN_RE.search(text)
    return text[:opening.end()] + "\n" + style(variant["duration"]) + text[opening.end():]


def main(argv=None):
    parser = argparse.ArgumentParser(description="Variantes animées des émoticônes (plumbob, boucle)")
    parser.add_argument("--check", action="store_true", help="vérifier sans écrire")
    args = parser.parse_args(argv)
    stale = 0
    for key, variant in VARIANTS.items():
        source = (EMOTES / variant["source"]).read_text(encoding="utf-8")
        try:
            target = build(key, source)
        except ValueError as exc:
            print(f"ERREUR : {exc}")
            return 1
        path = EMOTES / variant["output"]
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != target:
                print(f"À refaire : {variant['output']} (lancer python3 scripts/build_emotes_anim.py)")
                stale += 1
            else:
                print(f"OK : {variant['output']} ({variant['what']} qui tourne, {len(variant['paths'])} tracés)")
            continue
        path.write_text(target, encoding="utf-8", newline="\n")
        print(f"Écrit : {variant['output']} ({variant['what']} qui tourne, {len(variant['paths'])} tracés)")
    return 1 if stale else 0


if __name__ == "__main__":
    raise SystemExit(main())
