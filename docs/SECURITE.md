# Sécurité — audits et points de contrôle

Ce document rassemble les deux revues de sécurité du site. Il remplace `docs/SECURITY-AUDIT.md` et `docs/SECURITY-CHECK-20.md`.

## Audit de sécurité — 27/12/2026

Posture : attaquant qui contrôle un lien, une sauvegarde, une archive, un nom de fichier ou un mod. Revue faite par un seul agent ; ce n’est pas un audit indépendant.

| # | Attaque | Gravité | État |
|---|---|---|---|
| 1 | Sauvegarde piégée (`{"toString":1}`) : l’application plantait à chaque ouverture | Haute | Corrigé, reproduit puis retesté |
| 2 | « Bombe » ZIP de 0,3 Mo gonflée à 300 Mo avant d’être refusée (même risque dans le cache du jeu) | Haute | Corrigé : arrêt à la taille annoncée, 1 Go max |
| 3 | Le service worker effaçait les caches des autres sites de `ja3kies.github.io` | Moyenne | Corrigé |
| 4 | Mod `.ts4script` hostile : du code s’exécute avec le jeu | Haute | Avertissement avant installation ; impossible à analyser ici |
| 5 | Nom de fichier maquillé par caractères invisibles | Faible | Refusé |
| 6 | Cache hors ligne qui grossit avec des adresses `?…` | Faible | Corrigé |
| 7 | HTML injecté par une collection importée | — | Déjà bloqué (échappement + Trusted Types), retesté |
| 8 | Faux domaines (`pinterest.com.evil.io`, `curseforge.com@evil.io`) | — | Déjà rejetés |

### Reste ouvert

- **Origine partagée.** Tous les sites `ja3kies.github.io/*` partagent le même stockage : une page d’un autre de tes dépôts (ou une faille dedans) peut lire les jetons, le coffre et l’accès au dossier Mods d’Oobega. Remède : un nom de domaine réservé à Oobega.
- Les jetons sont toujours chiffrés dans le navigateur avec le mot de passe de l’utilisateur (PBKDF2 SHA-256 600 000 tours, AES-GCM 256). Une fois le coffre déverrouillé, une extension malveillante peut encore les lire pendant la session.
- Une image distante (couverture d’un favori) révèle ton adresse IP à son hébergeur.

### Vitesse

Recalcul de la bibliothèque : environ 55 ms → 10 ms (Node) grâce à la mise en mémoire des adresses et textes analysés.

## Les 20 points de sécurité — 28/12/2026 (mis à jour le 30/12/2026)

Mise à jour du 30/12/2026 : lignes 4, 17, 18 et 20.

Oobega est un site **statique** : pas de serveur, pas de compte, pas de base SQL, pas de cookie, pas de paiement.

| # | Point | Constat | Changé | Reste à faire |
|---|---|---|---|---|
| 1 | Connexion + hachage | Aucun compte | Rien | Seulement si tu veux des comptes (il faut un serveur) |
| 2 | Clés API côté serveur | Aucune clé à toi ; chaque utilisateur saisit la sienne, gardée chez lui | Chiffrement par défaut, sans stockage en clair ; PBKDF2 SHA-256 600 000 tours, AES-GCM 256 ; mot de passe jamais enregistré | — |
| 3 | Base cloisonnée | IndexedDB, propre à chaque navigateur | Rien | Domaine à toi : sur `github.io` l'origine est partagée avec tes autres pages |
| 4 | HTTPS | Aucune adresse `http://` dans le code | `upgrade-insecure-requests`, HSTS dans `_headers` | Fait : `http://ja3kies.github.io/Oobega/` renvoie 301 vers https (vérifié le 30/12/2026) |
| 5 | Validation serveur | Pas de serveur ; données validées à l'entrée (liens, sauvegarde) | Longueurs max ; avertissement sur formulaire prérempli de l'extérieur | — |
| 6 | XSS | Gabarits échappés, Trusted Types, CSP | Essais d'attaque : aucun code exécuté | — |
| 7 | Injection SQL | Pas de SQL | Rien | — |
| 8 | Essais de connexion | Pas de connexion. Une limite locale ne gêne pas une attaque hors ligne | 600 000 tours ; 8 caractères min. | Choisir un mot de passe long |
| 9 | CSRF | Aucune requête à session. Seule entrée externe : `#/ajouter`, qui n'ajoute rien sans clic | Avertissement ; l'extension ignore les faux clics | — |
| 10 | Cookies | Aucun cookie | Rien | — |
| 11 | Liens de réinitialisation | Aucun | Rien | — |
| 12 | Fichiers envoyés | Aucun envoi ; types filtrés ; coffre 200 Mo, ZIP 1 Go | Plafond 500 Mo à l'installation directe | — |
| 13 | Pages admin | Aucune | Rien | — |
| 14 | Prix | Aucun | Rien | — |
| 15 | Mode debug | Pas de mode debug ni source maps | Rien | — |
| 16 | Paquets à risque | Zéro paquet sur `main` | Actions GitHub épinglées par empreinte | — |
| 17 | Paquets inutiles | Aucun sur `main` | Rien | Fait le 30/12/2026 : 7 vieilles branches supprimées (`master`, `feat/*`, `feature/*`, `fix/*`, `rebuild/*`, `refonte-decouvrir-desktop`) ; il reste `main` et `previews/auto` (workflow d'aperçus) |
| 18 | Clés dans Git | 235 commits au 28/12, 524 au 30/12 (toutes branches) : aucune clé trouvée par motifs (pas un outil spécialisé) | — | Fait : scan des secrets actif sur le dépôt public (liste des alertes interrogée le 30/12/2026 : aucune alerte) |
| 19 | Clés à remplacer | **Aucune** | — | — |
| 20 | En-têtes | CSP en balise ; GitHub Pages refuse les en-têtes | `_headers` + `wrangler.jsonc` pour Cloudflare | Vérifiés le 30/12/2026 sur `oobega.ja3kies.workers.dev` : CSP (`frame-ancestors 'none'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`. GitHub Pages : HSTS seul. |

Limites : essais locaux dans Chrome uniquement. En-têtes et HTTPS vérifiés par `curl` le 30/12/2026 sur Cloudflare et GitHub Pages, pas par un test navigateur. Une extension du navigateur malveillante peut lire les données. Les images distantes voient l'adresse IP.
