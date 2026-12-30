# Avant un lancement sur un vrai domaine

Oobega est une application locale d’abord. Le site est fait de fichiers statiques : il n’y a ni compte, ni serveur, ni base de données.

## Ce que voit un visiteur sur le domaine

- Il voit le catalogue partagé : **Découvrir**, **Boutique**, **Créateurs**, **La cabine**.
- Son coffre, ses Mods, son panier et « Dans ton jeu » sont **vides au départ**. Ils restent dans son navigateur.
- Tes propres données locales (ton coffre, tes Mods, ce qui est installé chez toi) n’apparaissent jamais chez un visiteur.
- Aucun contenu personnel n’est écrit dans les fichiers du site : tout ce qui est public vient de `assets/catalogue-*.ndjson`.

## Changer l’adresse du site

L’adresse publique est dans `site.config.json`. Pour la changer partout d’un seul coup :

```bash
python3 scripts/set_domain.py https://ton-domaine.fr/
```

Le script met à jour :

- `site.config.json` ;
- `index.html` : adresse canonique, `og:url`, `og:image`, `twitter:image`, lien d’aide au démarrage ;
- `robots.txt` : adresse du plan du site ;
- `worker.js` : `SITE` (contrôle d’origine du relais Cloudflare) ;
- `extension/content.js` : `APP` (adresse ouverte par l’extension) ;
- puis il régénère `catalogue/`, `sitemap.xml` et `llms.txt` (`scripts/build_seo.py` lit `site.config.json`).

Ensuite :

1. Lancer `node --test tests/*.test.mjs` : un test vérifie que tous les fichiers portent la même adresse.
2. Redéployer le site (GitHub Pages ou Cloudflare). Le Worker Cloudflare (`worker.js`) se déploie seul à chaque changement sur `main` : les secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` sont déjà dans les réglages GitHub (Secrets and variables → Actions). Sans eux, `.github/workflows/deploy-worker.yml` saute le déploiement sans échouer.
3. Si le Worker change d’adresse, la mettre à jour dans `RELAY` (`assets/js/core/page-meta.js`, aujourd’hui `https://oobega.ja3kies.workers.dev`) et dans `SITE` (`worker.js`) si le domaine du site change. Un test vérifie que `RELAY` est en https, sur `*.workers.dev`, et que la CSP l’autorise.
4. Recharger l’extension « Garder dans Oobega » dans le navigateur.
5. Déclarer le sitemap dans Search Console et Bing.

## Points à trancher avant le lancement

- **CurseForge** : la clé est personnelle et leurs conditions demandent un accord avant un produit public.
- **Images distantes** : les aperçus viennent des sites des créateurs. Une demande de retrait passe par `signaler.html`.
- **Hébergement** : GitHub Pages ne pose pas les en-têtes de `_headers` (sécurité renforcée, sauf HSTS) ; Cloudflare les applique (vérifié le 30/12/2026 sur `oobega.ja3kies.workers.dev`).
- **Sauvegarde des données** : le domaine change d’origine, donc les données locales de l’ancienne adresse (coffre, Mods) ne suivent pas automatiquement dans le navigateur. Prévenir les premiers testeurs.
