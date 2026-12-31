# Diagnostic — extension « Garder dans Oobega » (v0.2.0)

## Ce qui marche

- **Manifest V3**, content script injecté sur les sites cibles, Shadow DOM fermé pour l'UI.
- **Envoi unitaire** : `sendSingle` ouvre `#/ajouter?...` avec les métadonnées lues sur la page.
- **Envoi en lot** : détection de liens d'items sur la page, sélection par case à cocher, envoi via `postMessage` vers l'onglet Oobega.
- **Métadonnées** : titre (og:title, h1, title), créateur (JSON-LD, meta author, URL), image (og:image), avatar, description, URL source Pinterest.
- **Classification de page** : `pageKind()` distingue item / creator / other par site.

## Ce qui est fragile

- **Sélecteurs par site** : `pageKind`, `isItemUrl`, `creatorFromUrl`, `findCreatorPage` reposent sur des motifs d'URL et des classes CSS génériques (`[class*="author"] a`). Les vrais sites changent de structure ; les sélecteurs peuvent ne rien trouver.
- **Tumblr (SPA)** : la navigation est côté client. Le content script ne se ré-exécute pas toujours au changement de page ; le panneau garde l'état de la première page.
- **CurseForge / Nexus (SPA + chargement différé)** : les métadonnées arrivent après le rendu ; `readPage()` peut être appelé trop tôt.
- **Pinterest (lazy loading, iframes)** : les images et liens sont chargés au défilement ; `collectLinks()` ne voit que ce qui est déjà dans le DOM.
- **Permissions** : le manifest demande l'injection sur beaucoup de domaines. Chaque nouveau site demande une mise à jour du manifest et une réinstallation.
- **CSP** : certaines pages bloquent les scripts injectés ou les iframes ; le Shadow DOM et `window.open` restent possibles, mais des sites très stricts peuvent casser l'UI.
- **Sécurité** : l'extension fait confiance au DOM de la page pour le titre, l'image et l'URL. Une page malveillante peut envoyer des données trompeuses dans le coffre. L'utilisateur valide toujours dans Oobega, mais la vérification humaine est le seul garde-fou.
- **Pas de tests automatisés** : rien n'est vérifié hors navigateur.

## Ce qui manque pour une v1 publiable

- Chrome Web Store / Edge Add-ons / AMO : icônes, politique de confidentialité, captures d'écran, compte développeur.
- Gestion des erreurs visible : aujourd'hui, si rien n'est détecté, le panneau affiche « Créateur non détecté » sans explication ni action.
- Re-détection au changement de page (SPA) : écouter `popstate` / `MutationObserver`.
- Délai de lecture pour les pages dynamiques (attendre que le contenu soit là).
- Icône de l'extension et badge.
- Traduction EN/FR de l'UI de l'extension (actuellement français uniquement).
- Politique de mise à jour et numéro de version cohérent avec l'app.