# Plan V14 — Contrôle du site en ligne (30/12/2026)

## But
Attraper vite une régression qui arrive en ligne : mauvaise version servie, fichier préchargé pour rien, erreur de console, page vide.

## Ajouté
1. **`scripts/check_live.py --wait SECONDES`** : même contrôle qu’avant (manifeste + `CACHE` sur GitHub Pages et Cloudflare), mais il réessaie toutes les 10 s pendant le délai au lieu de sortir tout de suite. Sans option, il se comporte comme avant.
2. **`tests/live.mjs`** : test navigateur sur le site public (Playwright + Chromium).
   - Étapes : versions en ligne, accueil, rien d’inutile téléchargé, cache du service worker, boutique complète, fiche, créateurs, aucune erreur.
   - Échecs : manifeste ou cache différent du dépôt, `preview-index.ndjson` demandé, avertissement Chromium « preloaded … but not used », préchargement jamais lu, erreur de page ou de console (les images externes coupées ne comptent pas), réponse locale en erreur, service worker non prêt en 30 s.
   - Réglages : `LIVE_URL` (adresse visée, GitHub Pages par défaut), `PLAYWRIGHT_DIR` (dossier de Playwright).
3. **Workflow `Site en ligne`** (`.github/workflows/live-check.yml`) : sur `push` vers `main` et à la main. Il suit le dernier `main` (la synchronisation automatique peut pousser juste après), fait trois essais de 180 s, puis lance `tests/live.mjs`. Un nouveau push annule l’ancien passage (`concurrency`). Chromium sans tête est gardé en cache comme pour le test de fumée.
4. **Tests** : `scripts/test_check_live.py` (contrôle et attente), gardes dans `tests/site_audit.test.mjs` (préchargements lus par le site, workflow complet).

## Vérifié
- Passage réel du 30/12/2026 : travail 52646027154 réussi en 1 minute environ (essai 1 : GitHub Pages et Cloudflare à jour ; `tests/live.mjs` : 8 étapes OK). Le détail reste dans l’onglet Actions → `Site en ligne`.

## Non traité
Surveillance en continu (cron) : le workflow part après une poussée et à la main seulement.
