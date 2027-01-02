#!/usr/bin/env python3
"""Applique les aperçus créateurs restants (8 fiches) depuis un fichier JSON.

Usage : python3 scripts/apply_creator_previews.py --input fiches_restantes.json
Le fichier JSON contient pour chaque fiche : createur, nom, adresse_page, adresse_image,
confiance ("haute"/"moyenne"), phrase_texte (optionnel).

Tous les aperçus sont posés avec method: creator-post-match.
Confiance haute -> review: confirmed ; moyenne -> review: needs-review.
"""
from __future__ import annotations

import argparse
import json
import re
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def norm(s):
    return re.sub(r"\s+", " ", str(s or "").lower().replace("#", "")).strip()


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    args = parser.parse_args(argv)
    fiches = json.loads(Path(args.input).read_text(encoding="utf-8"))
    if not isinstance(fiches, list):
        raise SystemExit("Le fichier doit contenir une liste de fiches.")

    # Mapping cleaned entries (no-creator-preview) -> itemId
    cleaned = []
    for line in (ASSETS / "preview-index.ndjson").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        o = json.loads(line)
        if o.get("error") == "no-creator-preview":
            cleaned.append(o)

    def find_item(f):
        cn = f["createur"].lower()
        fn = norm(f["nom"])
        for c in cleaned:
            cr = (c.get("credit") or "").lower()
            if cn not in cr:
                continue
            alt_title = norm((c.get("alt") or "").split("—")[0])
            if alt_title == fn or norm(f["nom"]) in alt_title or alt_title in norm(f["nom"]):
                return c["itemId"]
        return None

    item_to_fiche = {}
    for f in fiches:
        iid = find_item(f)
        if iid is None:
            print(f"NON ASSOCIE : {f['createur']} / {f['nom']}")
            continue
        item_to_fiche[iid] = f
        print(f"ASSOCIE : {f['createur']} / {f['nom']} -> {iid}")

    if not item_to_fiche:
        raise SystemExit("Aucune fiche associee.")

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")

    # Update preview-index.ndjson
    index_lines = (ASSETS / "preview-index.ndjson").read_text(encoding="utf-8").splitlines()
    new_index = []
    for line in index_lines:
        if not line.strip():
            continue
        o = json.loads(line)
        iid = o.get("itemId")
        if iid in item_to_fiche:
            f = item_to_fiche[iid]
            conf = f["confiance"]
            conf_en = "high" if conf == "haute" else "medium"
            review = "confirmed" if conf == "haute" else "needs-review"
            platform = f.get("plateforme") or ("Tumblr" if "tumblr.com" in f["adresse_page"] else ("Patreon" if "patreon.com" in f["adresse_page"] else "CurseForge"))
            creator = f["createur"]
            nom = f["nom"]
            image = f["adresse_image"]
            page = f["adresse_page"]
            domain = urllib.parse.urlparse(image).hostname
            credit = f"{platform} — {creator}"
            alt = " ".join(w.capitalize() for w in nom.split()) + " — aperçu du créateur"
            o["sourcePage"] = page
            o["finalUrl"] = page
            o["imageUrl"] = image
            o["domain"] = domain
            o["method"] = "creator-post-match"
            o["alt"] = alt
            o["pageTitle"] = None
            o["credit"] = credit
            o["confidence"] = conf_en
            o["review"] = review
            o["candidateCount"] = 1
            o["checkedAt"] = now
            o["error"] = None
            o["errorDetail"] = None
            o["ogCandidate"] = image
            o["finalImage"] = image
            phrase = f.get("phrase_texte")
            if phrase:
                o["proofPhrase"] = phrase
            else:
                o.pop("proofPhrase", None)
        new_index.append(json.dumps(o, ensure_ascii=False))
    (ASSETS / "preview-index.ndjson").write_text("\n".join(new_index) + "\n", encoding="utf-8")

    # Update catalogue files
    for cat in ["catalogue-01.ndjson", "catalogue-06.ndjson"]:
        path = ASSETS / cat
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        changed = 0
        for line in lines:
            if not line.strip():
                continue
            o = json.loads(line)
            iid = o.get("id")
            if iid in item_to_fiche:
                f = item_to_fiche[iid]
                platform = f.get("plateforme") or ("Tumblr" if "tumblr.com" in f["adresse_page"] else ("Patreon" if "patreon.com" in f["adresse_page"] else "CurseForge"))
                creator = f["createur"]
                nom = f["nom"]
                image = f["adresse_image"]
                o["previewUrl"] = image
                alt = " ".join(w.capitalize() for w in nom.split()) + " — aperçu du créateur"
                o["previewAlt"] = alt
                o["previewCredit"] = f"{platform} — {creator}"
                out.append(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
                changed += 1
            else:
                out.append(line)
        path.write_text("\n".join(out) + "\n", encoding="utf-8")
        print(f"{cat}: {changed} mis a jour")

    print("Termine. Lancer ensuite : python3 scripts/cache_previews.py && python3 scripts/build_catalogue_manifest.py && python3 scripts/build_seo.py")


if __name__ == "__main__":
    raise SystemExit(main())