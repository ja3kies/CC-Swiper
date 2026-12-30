# V32 : barre de recherche et onglets du header

- Bug : le menu de portée, invisible, couvrait le champ replié (clic perdu). Il n'apparaît qu'au focus, à droite.
- Texte d'aide entier (plus de « Chercher ur »).
- Suggestions : respectent la portée ; champ vide = recherches récentes (locales, effaçables) ; ligne « Voir tous les résultats ».
- Onglets : plus d'air entre les pastilles, vérifié de 860 à 1920 px.

## Régressions réparées (envoi Tabler + merge)
- Boutique plantait (`filtersOpen` non déclaré).
- Titre repassé sur 3 lignes.
- Icônes Tabler sans style de trait (taches pleines).
