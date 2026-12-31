# Mesure d'audience

## Problème
Savoir quelles pages servent, sans cookie, sans traceur et sans bannière.

## Comportement attendu
- `POST /api/event` sur le Worker : événement (`page_view`, `search`, `detail_open`, `favorite`, `error`), page grossière (`decouvrir`, `boutique`, `cabine`, `createurs`, `vault`, `mods`, `connexions`, `item`, `autre`), langue affichée (`fr`, `en`, `es`, `ko`, `ru`, `zh`, `autre`).
- Corps 2 Ko maximum, origine vérifiée, liste fermée.
- Jamais de recherche écrite, d'identifiant de pièce, d'adresse IP ni de cookie dans la donnée.
- Rien n'est envoyé si « Ne pas me pister » ou GPC.
- Analytics Engine (`oobega_events`), lu par `scripts/analytics_report.py` ou le workflow `Audience agrégée`.

## Limites
- Cloudflare échantillonne les compteurs (`SUM(_sample_interval)` donne une estimation).
- La langue affichée n'est mesurée que depuis la PR #46 (fusionnée ; Worker à jour après poussée sur `main`).

## Critères de test
- `tests/analytics.test.mjs`, `tests/relay.test.mjs`, `scripts/test_analytics_report.py`.

## État
En place.
