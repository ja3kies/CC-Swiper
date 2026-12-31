# Oobega v3 — plan (audit du 28/12/2026)

Ordre : bugs d'abord, puis confort, puis nouveautés. Aucune fonction simulée.

## Ce que chaque point devient
| # | Demande | Décision |
|---|---|---|
| 2 | Extension TSR (Firefox, Chrome) | Extension « Garder dans Oobega » : envoie adresse, titre, image, créateur. **Ne saute ni l'attente ni les publicités de TSR et ne télécharge rien** : cela priverait les créateurs de revenus et enfreint les règles de TSR. |
| 3 | Profil Nexus dans Oobega | Fiche en fenêtre, puis bouton vers Nexus. Même chose pour CurseForge. |
| 4 | Animations recherche et navigation | Pastille qui glisse, champ qui s'ouvre, suggestions en direct. Idées reprises de VinUI (MIT), réécrites en CSS/JS simple, ou en Code React si c'est plus utile. |
| 5 | Cabine précise | Type de pièce deviné par les mots du titre (haut, bas, chapeau, bijou…). Sourcils, barbe et tatouages écartés. Pièce précédente/suivante, comme un « look » à composer (cf. LookBuilder). |
| 6 | Images coupées ; boutons de sites | Image entière. Un bouton par site, nommé, sous le bouton du coffre. |
| 7 | Créateurs et liens | Avatar Tumblr (adresse publique), icônes de sites, recherche web si aucun lien. 3 pages par CC, ajout et retrait. Bug de la vignette perdue corrigé. |
| 8 | Navigation | Doublons retirés, texte visible au survol. |
| 9 | Épingle → page | Lecture de la note, de l'extrait et du titre ; propositions du catalogue ; bouton extension sur Pinterest. |
| 10 | « Téléchargés » flou | Devient « À installer », avec explication. |
| 11 | Retour de recherche ; partage | Indicateur de recherche et nombre de résultats. Partage d'une **liste de liens** ; pas d'hébergement des fichiers d'autrui (droits des créateurs, et pas de serveur). |
| 12 | Panier | Icône sur chaque fiche, liste de courses avec liens de téléchargement. |
| 13 | Jetons | Mot de passe facultatif (AES-GCM, PBKDF2) ; en-têtes de sécurité pour Cloudflare. |
| 14 | Vider les vignettes | Bouton dédié. |
| 15 | Ordre des images | Page du créateur d'abord, vignette du jeu ensuite. |

## Limites
- Un site web ne peut pas lire Patreon, Tumblr ou Pinterest à ta place (le navigateur l'interdit) : trouver seul la page d'un CC ou sa couverture passe par l'extension ou par un lien de recherche.
- Patreon n'offre pas d'adresse publique pour la photo de profil : initiale affichée.
- Extension non essayée sur les vrais sites.
