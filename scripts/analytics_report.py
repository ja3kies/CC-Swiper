#!/usr/bin/env python3
"""Lit les compteurs d’audience agrégés du Worker (Cloudflare Analytics Engine).

Aucune donnée personnelle : la table ne contient que le jour, l’événement, la page et la langue affichée.
Les compteurs sont échantillonnés par Cloudflare ; SUM(_sample_interval) donne une estimation.

Variables : CLOUDFLARE_ACCOUNT_ID et CLOUDFLARE_API_TOKEN (jeton avec la permission
« Account Analytics: Read »). Le jeton GitHub existant du déploiement suffit s’il a cette permission.

Usage : python3 scripts/analytics_report.py [--days 7] [--markdown]
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request

DATASET = "oobega_events"
ACCOUNT_ENV = "CLOUDFLARE_ACCOUNT_ID"
TOKEN_ENV = "CLOUDFLARE_API_TOKEN"
SQL_URL = "https://api.cloudflare.com/client/v4/accounts/{account}/analytics_engine/sql"


def build_sql(days: int) -> str:
    days = max(1, min(90, int(days)))
    return (
        "SELECT blob1 AS event, blob2 AS route, blob3 AS lang, SUM(_sample_interval) AS hits "
        f"FROM {DATASET} WHERE timestamp >= NOW() - INTERVAL '{days}' DAY "
        "GROUP BY event, route, lang ORDER BY hits DESC LIMIT 50"
    )


def query(days: int = 7, account: str = "", token: str = "", opener=urllib.request.urlopen, timeout: int = 30) -> list[dict]:
    if not account or not token:
        raise ValueError(f"{ACCOUNT_ENV} et {TOKEN_ENV} sont requis pour lire les compteurs.")
    request = urllib.request.Request(
        SQL_URL.format(account=account), data=build_sql(days).encode("utf-8"), method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "text/plain"},
    )
    try:
        with opener(request, timeout=timeout) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = ""
        try:
            detail = error.read().decode("utf-8", "replace")[:300]
        except Exception:  # corps illisible
            pass
        raise ValueError(f"API Cloudflare : HTTP {error.code} {detail}".strip()) from error
    except json.JSONDecodeError as error:
        raise ValueError("Réponse de l’API Cloudflare illisible.") from error
    errors = payload.get("errors") if isinstance(payload, dict) else None
    if errors:
        raise ValueError("API Cloudflare : " + "; ".join(str(item.get("message", item)) for item in errors))
    rows = payload.get("data") if isinstance(payload, dict) else None
    if not isinstance(rows, list):
        raise ValueError("Réponse inattendue de l’API Cloudflare (champ data absent).")
    out = []
    for row in rows:
        try:
            hits = int(float(row.get("hits", 0)))
        except (AttributeError, TypeError, ValueError):
            hits = 0
        out.append({
            "event": str(row.get("event", ""))[:40],
            "route": str(row.get("route", ""))[:40],
            "lang": str(row.get("lang", ""))[:8],
            "hits": hits,
        })
    return out


def markdown(rows: list[dict], days: int) -> str:
    if not rows:
        return f"Aucun événement enregistré depuis {days} jour(s).\n"
    lines = [
        f"### Audience Oobega — {days} derniers jours",
        "", "| Événement | Page | Langue | Vue |", "| --- | --- | --- | ---: |",
    ]
    for row in rows:
        lines.append(f"| {row['event']} | {row['route']} | {row.get('lang', '')} | {row['hits']} |")
    lines += ["", "Compteurs agrégés sans cookie ni adresse IP conservée (Cloudflare Analytics Engine)."]
    return "\n".join(lines) + "\n"


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Audience agrégée d’Oobega (sans cookie).")
    parser.add_argument("--days", type=int, default=7, help="nombre de jours (1 à 90)")
    parser.add_argument("--markdown", action="store_true", help="sortie en tableau Markdown")
    args = parser.parse_args(argv)
    try:
        rows = query(args.days, account=os.environ.get(ACCOUNT_ENV, ""), token=os.environ.get(TOKEN_ENV, ""))
    except (ValueError, OSError) as error:
        print(f"Erreur : {error}", file=sys.stderr)
        return 1
    if args.markdown:
        print(markdown(rows, args.days))
    elif rows:
        for row in rows:
            print(f"{row['event']:12} {row['route']:12} {row.get('lang', ''):5} {row['hits']}")
    else:
        print(f"Aucun événement enregistré depuis {args.days} jour(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
