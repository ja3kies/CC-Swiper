# Les 20 points de sécurité (28/12/2026, branche `cc-vault`)

Mise à jour du 30/12/2026 : lignes 4, 18 et 20.

Oobega est un site **statique** : pas de serveur, pas de compte, pas de base SQL, pas de cookie, pas de paiement.

| # | Point | Constat | Changé | Reste à faire |
|---|---|---|---|---|
| 1 | Connexion + hachage | Aucun compte | Rien | Seulement si tu veux des comptes (il faut un serveur) |
| 2 | Clés API côté serveur | Aucune clé à toi ; chaque utilisateur saisit la sienne, gardée chez lui | PBKDF2 porté à 600 000 tours pour le chiffrement facultatif | — |
| 3 | Base cloisonnée | IndexedDB, propre à chaque navigateur | Rien | Domaine à toi : sur `github.io` l'origine est partagée avec tes autres pages |
| 4 | HTTPS | Aucune adresse `http://` dans le code | `upgrade-insecure-requests`, HSTS dans `_headers` | Fait : `http://ja3kies.github.io/CC-Swiper/` renvoie 301 vers https (vérifié le 30/12/2026) |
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
| 17 | Paquets inutiles | Aucun sur `main` | Rien | Vieilles branches (`package.json`, Cargo, Gradle) : proposition de suppression faite le 30/12/2026, en attente de ta réponse |
| 18 | Clés dans Git | 235 commits au 28/12, 524 au 30/12 (toutes branches) : aucune clé trouvée par motifs (pas un outil spécialisé) | — | Activer Secret scanning sur GitHub |
| 19 | Clés à remplacer | **Aucune** | — | — |
| 20 | En-têtes | CSP en balise ; GitHub Pages refuse les en-têtes | `_headers` + `wrangler.jsonc` pour Cloudflare | Vérifiés le 30/12/2026 sur `oobega.ja3kies.workers.dev` : CSP (`frame-ancestors 'none'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`. GitHub Pages : HSTS seul. |

Limites : essais locaux dans Chrome uniquement. En-têtes et HTTPS vérifiés par `curl` le 30/12/2026 sur Cloudflare et GitHub Pages, pas par un test navigateur. Une extension du navigateur malveillante peut lire les données. Les images distantes voient l'adresse IP.
