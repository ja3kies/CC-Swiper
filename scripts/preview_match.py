"""Règle de correspondance entre le titre d’un CC et un billet Tumblr.

Partagée par le ramassage (scripts/harvest_creator_previews.py) et par la validation
(scripts/validate_catalogue.py) : une seule règle, un seul endroit.
"""
from __future__ import annotations

import re
import unicodedata

# Le nom du CC doit ouvrir le titre ou le slug du billet (après un court préfixe du créateur),
# ou remplir un tag. Un billet fourre-tout qui cite le CC au milieu de trente autres ne compte pas :
# son image montre la collection, pas ce CC. Les nombres du nom restent : « FHair 18 » n’est pas « FHair 026 ».
MATCH_ANCHOR = 40


def norm(text):
    text = unicodedata.normalize("NFKD", str(text or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def words(text):
    # « AdelaHair » et « Adela Hair » doivent se trouver.
    return norm(re.sub(r"(?<=[a-z])(?=[A-Z])", " ", str(text or "")))


def base_title(title):
    title = re.sub(r"\s*—.*$", "", str(title or ""))
    title = re.sub(r"\s+V\d+[A-Za-z]?\b.*$", "", title)
    return title.strip()


def post_matches(base, post):
    """base : titre du CC déjà passé par words(base_title(...)) ; post : title, slug, tags du billet."""
    phrase = re.compile(r"\b" + r" ?".join(map(re.escape, base.split())) + r"\b")
    for field in (words(post.get("title")), words(post.get("slug"))):
        found = phrase.search(field)
        if found and found.start() <= MATCH_ANCHOR:
            return True
    tags = post.get("tags") or []
    if isinstance(tags, str):
        tags = [tags]
    return any(phrase.search(words(tag)) for tag in tags if tag)


def title_matches(record_title, post):
    """Vrai si le billet est celui du CC : nom entier au début du titre ou du slug, ou dans un tag."""
    base = words(base_title(record_title))
    if len(base.replace(" ", "")) < 5:
        return False  # nom trop court pour être sûr
    return post_matches(base, post)
