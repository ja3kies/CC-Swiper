import KO from './i18n-ko.js';
import RU from './i18n-ru.js';
import ZH from './i18n-zh.js';
import ES from './i18n-es.js';

// Interface multilingue : la langue suit celle du navigateur, sauf choix manuel.
// Le français est la langue source. Les textes affichés sont traduits au rendu.
const SUPPORTED = ['fr', 'en', 'ko', 'ru', 'zh', 'es'];
const FALLBACK = 'en';
const STORAGE_KEY = 'oobega.lang';
const SKIP = 'script, style, noscript, textarea, code, .card-title, .poster-name, .path, .byline-creator, #detailTitle, [data-i18n-skip]';
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

export function detectLanguage(languages) {
  const list = Array.isArray(languages) ? languages : [languages];
  for (const tag of list) {
    const code = String(tag || '').toLowerCase().split('-')[0];
    if (SUPPORTED.includes(code)) return code;
  }
  return FALLBACK;
}

// « fr-FR » et « fr » désignent la même langue : on garde la principale.
export const isSupported = (code) => SUPPORTED.includes(String(code || '').toLowerCase().split('-')[0]);

let lang = 'fr';
export const getLang = () => lang;

/* Dictionnaire exact français → anglais (textes visibles et attributs). */
const EN = {
  // En-tête, navigation, pied de page
  'Aller au contenu': 'Skip to content',
  'Langue': 'Language',
  'Choisis la langue de l’interface. Les titres et noms des CC ne sont pas traduits.': 'Choose the language of the interface. CC titles and creator names are not translated.',
  'Passer au thème sombre': 'Switch to dark theme',
  'Passer au thème clair': 'Switch to light theme',
  'Découvrir': 'Discover',
  'Boutique': 'Shop',
  'Le catalogue public : aperçus, créateurs et liens vers les pages d’origine.': 'The public catalogue: previews, creators and links to the original pages.',
  'Cabine': 'Fitting room',
  'La cabine': 'Fitting room',
  'Créateurs': 'Creators',
  'Chaque créateur du catalogue, ses CC et ses pages.': 'Every creator in the catalogue, their CC and their pages.',
  'Mon coffre': 'My vault',
  'Tes liens, tes favoris et tes fichiers, gardés au même endroit.': 'Your links, favorites and files, kept in one place.',
  'Mes Mods': 'My Mods',
  'Installe, désactive ou retire tes fichiers sans quitter le navigateur.': 'Install, disable or remove your files without leaving the browser.',
  'Connexions': 'Connections',
  'Réglages': 'Settings',
  'Mode sombre': 'Dark mode',
  'Apparence': 'Appearance',
  'Choisis la couleur d’accent du site. Le changement s’applique tout de suite.': 'Choose the site accent color. The change applies right away.',
  'Violet et lime': 'Violet and lime',
  'Bleu roi et ambre': 'Royal blue and amber',
  'Framboise et menthe': 'Raspberry and mint',
  'Bouton': 'Button',
  'Pastille': 'Badge',
  'Rayons': 'Sections',
  'Navigation principale': 'Main navigation',
  'Chercher un CC…': 'Search for CC…',
  'Chercher dans le catalogue': 'Search the catalogue',
  'Chercher': 'Search',
  'Suggestions': 'Suggestions',
  'Recherches récentes': 'Recent searches',
  'Effacer': 'Clear',
  'Voir tous les résultats': 'See all results',
  'Ouvrir le panier': 'Open cart',
  'Connexions et réglages': 'Connections and settings',
  'Créer un Sim': 'Create a Sim',
  'Construire et acheter': 'Build & Buy',
  'Tous les CC': 'All CC',
  'CAS et poses': 'CAS & Poses',
  'Ouverture du coffre…': 'Opening your vault…',
  'Toujours rien ? Recharge la page. Si tu as ouvert le fichier par double-clic, passe par le site en ligne : un navigateur ne lance pas l’application depuis un dossier.': 'Still nothing? Reload the page. If you opened the file by double-clicking, use the online site: a browser cannot start the app from a folder.',
  'Trouve, range et installe tes CC Sims 4. Tout reste dans ton navigateur.': 'Find, sort and install your Sims 4 CC. Everything stays in your browser.',
  'Liens de pied de page': 'Footer links',
  'Explorer': 'Explore',
  'Catalogue complet': 'Full catalogue',
  'Infos': 'Info',
  'Confidentialité': 'Privacy',
  'Retrait et signalement': 'Removal and reporting',
  'Les créations appartiennent à leurs créateurs. Oobega est un projet libre, sans lien avec Electronic Arts.': 'Creations belong to their creators. Oobega is a free project, not linked to Electronic Arts.',
  // Dialogues
  'Fermer la fiche': 'Close details',
  'Ajouter un lien': 'Add a link',
  'Ce formulaire a été rempli de l’extérieur. Vérifie l’adresse avant d’ajouter.': 'This form was filled from outside. Check the address before adding.',
  'Adresse': 'Address',
  'Patreon, Boosty, CurseForge, Tumblr…': 'Patreon, Boosty, CurseForge, Tumblr…',
  'Nom': 'Name',
  'facultatif': 'optional',
  'facultative': 'optional',
  'Créateur': 'Creator',
  'Page du créateur': 'Creator page',
  'Image': 'Image',
  'Description': 'Description',
  'Note': 'Note',
  'pour une épingle, colle ici la page du CC si tu la connais': 'for a pin, paste the CC page here if you know it',
  'Ajouter plusieurs liens à la fois': 'Add several links at once',
  'Adresses, une par ligne': 'Addresses, one per line',
  'Préparer ces liens': 'Prepare these links',
  'Annuler': 'Cancel',
  'Ajouter au coffre': 'Add to vault',
  'Ajouter plusieurs liens': 'Add several links',
  'Fermer': 'Close',
  'Ajouter les liens': 'Add links',
  'Créateur inconnu': 'Unknown creator',
  'Ajouter sa page (Patreon, Tumblr…)': 'Add their page (Patreon, Tumblr…)',
  'Ajouter la page': 'Add page',
  // Partage natif et ajout rapide d’une page de créateur
  'Ajouter à Oobega': 'Add to Oobega',
  'Vérifie le lien partagé, puis ajoute-le d’un bouton. Tout reste sur ton appareil.': 'Check the shared link, then add it with one button. Everything stays on your device.',
  'Ajouter sa page': 'Add their page',
  'Lecture de la page…': 'Reading the page…',
  'Page non lisible par le site. Le lien reste reconnu par son adresse.': 'The site cannot read this page. The link is still recognised by its address.',
  'Sans titre': 'Untitled',
  'Qu’est-ce que ce lien ?': 'What is this link?',
  'Page de créateur': 'Creator page',
  'Le profil public de la créatrice ou du créateur.': 'The public profile of the creator.',
  'Une pièce à ranger dans ton coffre.': 'An item to keep in your vault.',
  'Nom du créateur': 'Creator name',
  'Indique le nom du créateur.': 'Enter the creator name.',
  'Ajouter cette page': 'Add this page',
  'Ajouter ce CC à mon coffre': 'Add this CC to my vault',
  'Aucun lien trouvé dans ce partage. Colle une adresse pour l’ajouter.': 'No link found in this share. Paste an address to add it.',
  'Corriger la graphie du nom': 'Fix the spelling of the name',
  'Nouvelle graphie du nom': 'New spelling of the name',
  'Même nom seulement : change la casse, les accents ou les espaces.': 'Same name only: change the case, accents or spaces.',
  'Corriger le nom': 'Fix name',
  'Nouvelle collection': 'New collection',
  'Soirée d’été': 'Summer party',
  'Créer la collection': 'Create collection',
  'Mon panier': 'My cart',
  'Fermer le panier': 'Close cart',
  // Accueil / Découvrir
  'Moins de fouille,': 'Less digging,',
  'Moins de': 'Less',
  'fouille,': 'digging,',
  'plus de style.': 'more style.',
  'Tes liens et tes fichiers restent sur ton appareil.': 'Your links and files stay on your device.',
  'Parcours le catalogue, ouvre la page du créateur et télécharge ce qui te plaît. Oobega retient tes liens et installe tes fichiers dans le dossier Mods. Tout reste sur ton appareil.': 'Browse the catalogue, open the creator’s page and download what you like. Oobega keeps your links and installs your files into the Mods folder. Everything stays on your device.',
  'Trouver un CC': 'Find a CC',
  'Recherches courantes': 'Common searches',
  'CC Sims 4 · La loge Oobega': 'Sims 4 CC · The Oobega Lodge',
  'Le catalogue en chiffres': 'The catalogue in numbers',
  'créateurs': 'creators',
  'rayons': 'sections',
  'pièce': 'item',
  'pièces': 'items',
  'Tous les kits': 'All kits',
  'Filtrer par kit': 'Filter by kit',
  'Date récente': 'Most recent date',
  'Afficher trois autres pièces': 'Show three other items',
  'Afficher d’autres pièces': 'Show other items',
  'Toutes les pièces avec image': 'All items with an image',
  'Pas encore d’aperçu à montrer.': 'No preview to show yet.',
  'Voir le catalogue': 'See the catalogue',
  'Raccourcis': 'Shortcuts',
  'Ouvrir Mes Mods': 'Open My Mods',
  'Vois ce qui est vraiment installé, avec les vignettes du jeu.': 'See what is really installed, with the game thumbnails.',
  'Importer tes pins Pinterest via Raindrop': 'Import your Pinterest pins via Raindrop',
  'Tes pins Pinterest, unies dans Raindrop.': 'Your Pinterest pins, united in Raindrop.',
  'Ajouter un lien repéré': 'Add a link you spotted',
  'Colle l’adresse d’une page de CC ou d’une épingle.': 'Paste the address of a CC page or a pin.',
  'À télécharger': 'To download',
  'Voir tout à télécharger': 'See everything to download',
  'Ajoutés récemment': 'Recently added',
  'Voir tout le coffre': 'See the whole vault',
  'Tendance': 'Trending',
  'Voir la sélection Tendance': 'See the Trending selection',
  'Une pièce par créateur parmi les plus présents, avec aperçu.': 'One item per creator among the most present, with a preview.',
  'Les rayons': 'Sections',
  'Tout le catalogue': 'The whole catalogue',
  'Créateurs à découvrir': 'Creators to discover',
  'Tous les créateurs': 'All creators',
  'Sans créateur': 'No creator',
  'dans ton jeu': 'in your game',
  'Essayer une tenue': 'Try an outfit',
  'Ouvrir mon coffre': 'Open my vault',
  'Voir mes Mods': 'See my Mods',
  // Boutique et filtres
  'Sources': 'Sources',
  'Catalogue': 'Catalogue',
  'The Sims Resource': 'The Sims Resource',
  'Filtrer et trier': 'Filter and sort',
  'Filtres et tri': 'Filters and sort',
  'Affiner': 'Refine',
  'Parcourir le catalogue': 'Browse the catalogue',
  'Chercher une pièce ou un créateur': 'Search for an item or creator',
  'Raccourcis catalogue': 'Catalogue shortcuts',
  'Type de contenu': 'Content type',
  'Tous les types de contenu': 'All content types',
  'Plus précis': 'Narrow it down',
  'Tous les styles': 'All styles',
  'Toutes les pièces': 'All items',
  'Dans ton jeu ou ton coffre': 'In your game or vault',
  'Aperçus d’abord': 'Previews first',
  'Les aperçus passent devant pour comparer les pièces plus vite.': 'Items with previews come first so you can compare them faster.',
  'Filtres': 'Filters',
  'Pièce et créateur': 'Item and creator',
  'État et tri': 'Status and sort',
  'Tout effacer': 'Clear all',
  'Losanges d’état :': 'Status diamonds:',
  'Vignette jeu': 'Game thumbnail',
  'dans tout le catalogue': 'in the whole catalogue',
  'images d’abord': 'images first',
  'tri : nom': 'sort: name',
  'tri : créateur': 'sort: creator',
  'Recherche': 'Search',
  'Robe, cheveux, créateur': 'Dress, hair, creator',
  'Rayon': 'Section',
  'Tous les rayons': 'All sections',
  'Sous-rayon': 'Subsection',
  'Tous les sous-rayons': 'All subsections',
  'Type de pièce': 'Item type',
  'Tous les types': 'All types',
  'Où elle en est': 'Where it stands',
  'Peu importe': 'Any',
  'Trier par': 'Sort by',
  'Images d’abord': 'Images first',
  'Avec une image': 'With an image',
  'Les créateurs les plus présents d’abord, avec aperçu': 'Most present creators first, with a preview',
  'Effacer les filtres': 'Clear filters',
  'Public': 'Audience',
  'Tous': 'All',
  'Résultats proches de « ': 'Close matches for “',
  'Rien dans ce rayon': 'Nothing in this section',
  'Aucune pièce ne correspond à ces filtres.': 'No item matches these filters.',
  'Résultats': 'Results',
  'Sur Patreon': 'On Patreon',
  'Sur Tumblr': 'On Tumblr',
  'Sur CurseForge': 'On CurseForge',
  'Sans page connue': 'No known page',
  'Toutes les catégories': 'All categories',
  'Catégorie': 'Category',
  'Chercher sur Nexus Mods': 'Search on Nexus Mods',
  'Chercher sur CurseForge': 'Search on CurseForge',
  'Page précédente': 'Previous page',
  'Page suivante': 'Next page',
  'Essaie un autre mot-clé.': 'Try another keyword.',
  'Lecture publique de Nexus Mods. Les fichiers se téléchargent sur leur site, avec ton compte.': 'Public read of Nexus Mods. Files are downloaded on their site, with your account.',
  'Recherche publique. Les liens de fichiers par API sont réservés aux comptes Premium : le téléchargement se fait sur leur site.': 'Public search. File links by API are for Premium accounts: downloads happen on their site.',
  'The Sims Resource n’a pas d’API publique': 'The Sims Resource has no public API',
  'Oobega ne copie pas son catalogue. Parcours TSR sur son site, puis colle ici l’adresse d’une pièce : le titre et le numéro sont lus dans l’adresse, et la fiche garde le lien d’origine.': 'Oobega does not copy its catalogue. Browse TSR on its site, then paste an item address here: the title and number are read from the address, and the entry keeps the original link.',
  'Parcourir TSR': 'Browse TSR',
  'Coller une adresse TSR': 'Paste a TSR address',
  'Tes pièces TSR': 'Your TSR items',
  'Page TSR': 'TSR page',
  'Recherche sur CurseForge…': 'Searching CurseForge…',
  'Recherche sur Nexus Mods…': 'Searching Nexus Mods…',
  'Connecte ta clé CurseForge': 'Connect your CurseForge key',
  'CurseForge demande une clé personnelle, gratuite, créée dans leur console développeur. Elle reste dans ce navigateur.': 'CurseForge asks for a free personal key, created in their developer console. It stays in this browser.',
  'Ajouter ma clé CurseForge': 'Add my CurseForge key',
  'Recherche dans le catalogue Sims 4 avec ta propre clé. Les conditions de CurseForge interdisent de stocker ses données : seule l’adresse des pièces enregistrées est conservée.': 'Search the Sims 4 catalogue with your own key. CurseForge terms forbid storing its data: only the address of saved items is kept.',
  'Recherche impossible': 'Search failed',
  'Réessayer': 'Try again',
  'Ouvrir le site': 'Open the site',
  'Aucun résultat': 'No result',
  'Dans ton coffre': 'In your vault',
  'Ajouter à mon coffre': 'Add to my vault',
  'Profil du créateur': 'Creator profile',
  'Fichier présent dans tes Mods': 'File present in your Mods',
  'Adresse de pièce illisible.': 'Unreadable item address.',
  'Ajouté à ton coffre.': 'Added to your vault.',
  // Créateurs
  'Chercher un créateur': 'Search for a creator',
  'Dans ton jeu': 'In your game',
  'Filtrer par site': 'Filter by site',
  'Tous les sites': 'All sites',
  'Plus de pièces': 'Most items',
  'Nom (A → Z)': 'Name (A → Z)',
  'Installés d’abord': 'Installed first',
  'Touche un créateur pour voir ses CC et ajouter ses pages.': 'Tap a creator to see their CC and add their pages.',
  'Touche un créateur pour voir ses CC et ajouter ses pages. Sur ordinateur, le clic droit ouvre l’ajout rapide d’un lien.': 'Tap a creator to see their CC and add their pages. On a computer, right-click opens quick link adding.',
  'Chargement des créateurs…': 'Loading creators…',
  'À vérifier': 'To review',
  'Les propositions incertaines attendent ta confirmation.': 'Uncertain suggestions wait for your confirmation.',
  'Doublon possible': 'Possible duplicate',
  'Écarter': 'Dismiss',
  'Ouvrir la fiche': 'Open details',
  'Aucun créateur dans ton jeu': 'No creator in your game',
  'Installe des pièces ou connecte ton dossier Mods pour savoir ce qui est dans ton jeu.': 'Install items or connect your Mods folder to know what is in your game.',
  'Aucun créateur trouvé': 'No creator found',
  'Change la recherche ou le filtre de site.': 'Change the search or the site filter.',
  'Voir tous les créateurs': 'See all creators',
  'Chercher dans ses CC': 'Search their CC',
  'Trier': 'Sort',
  'Ses pages': 'Their pages',
  'Ajouter une page': 'Add a page',
  'Adresse de la page (Patreon, Tumblr…)': 'Page address (Patreon, Tumblr…)',
  'Créateur introuvable': 'Creator not found',
  'Ce nom n’est pas dans le catalogue.': 'This name is not in the catalogue.',
  'Chercher sa page sur le web': 'Search for their page on the web',
  'Modifier le créateur': 'Edit creator',
  'Retirer la page': 'Remove page',
  'Aucune page ajoutée par toi. Une page ajoutée ici sert à tous ses CC qui n’ont pas la leur.': 'No page added by you. A page added here is used by all their CC that have none of their own.',
  'Ses CC': 'Their CC',
  'Aucune pièce trouvée': 'No item found',
  'Essaie un autre mot ou efface la recherche.': 'Try another word or clear the search.',
  'Effacer la recherche': 'Clear search',
  'Aucune pièce pour ce public': 'No item for this audience',
  'Choisis « Tous » pour voir toutes ses pièces.': 'Choose “All” to see all their items.',
  'Voir toutes ses pièces': 'See all their items',
  // Coffre
  'Importer depuis Raindrop': 'Import from Raindrop',
  'Vues': 'Views',
  'Chercher dans mon coffre': 'Search my vault',
  'Ajout récent': 'Recently added',
  'Créer une collection': 'Create a collection',
  'Copier la liste à partager': 'Copy the list to share',
  'Supprimer la collection': 'Delete collection',
  'Tout': 'All',
  'Inspirations': 'Inspirations',
  'À installer': 'To install',
  'Installés': 'Installed',
  'Favoris': 'Favorites',
  'Tout ce que tu as gardé, ajouté ou installé.': 'Everything you kept, added or installed.',
  'Des images repérées dont on ne connaît pas encore la page de téléchargement.': 'Images you spotted whose download page is not known yet.',
  'La page est connue, il te manque le fichier.': 'The page is known, you still need the file.',
  'Tu as le fichier, mais le jeu ne le charge pas encore : mets-le dans tes Mods ou réactive-le.': 'You have the file, but the game does not load it yet: put it in your Mods or enable it again.',
  'Présent et actif dans ton dossier Mods.': 'Present and active in your Mods folder.',
  'Tes cœurs.': 'Your hearts.',
  'Ton coffre est vide': 'Your vault is empty',
  'Ajoute un lien, mets une pièce en favori ou connecte ton dossier Mods.': 'Add a link, favorite an item or connect your Mods folder.',
  'Aucune inspiration': 'No inspiration',
  'Une épingle sans page de CC connue arrive ici.': 'A pin without a known CC page lands here.',
  'Rien à télécharger': 'Nothing to download',
  'Les pièces enregistrées dont la page est connue, mais sans fichier, apparaissent ici.': 'Saved items with a known page but no file appear here.',
  'Aucun fichier en attente': 'No pending file',
  'Les fichiers téléchargés ou désactivés, pas installés, apparaissent ici.': 'Downloaded or disabled files that are not installed appear here.',
  'Rien d’installé repéré': 'Nothing installed found',
  'Connecte ton dossier Mods pour savoir ce qui est dans ton jeu.': 'Connect your Mods folder to know what is in your game.',
  'Aucun favori': 'No favorite',
  'Touche le cœur d’une pièce pour la garder sous la main.': 'Tap the heart on an item to keep it handy.',
  'Collection vide': 'Empty collection',
  'Ouvre une pièce et ajoute-la à cette collection.': 'Open an item and add it to this collection.',
  'Rien dans cette vue ne correspond à ta recherche.': 'Nothing in this view matches your search.',
  'Voir la suite': 'Show more',
  'Recherche…': 'Searching…',
  // Fiche détail
  'Page du CC': 'CC page',
  'Boutique du créateur': 'Creator shop',
  'Téléchargements du créateur': 'Creator downloads',
  'Source de l’image': 'Image source',
  'Collection d’origine': 'Original collection',
  'Vignette de ton jeu': 'Thumbnail from your game',
  'Télécharger depuis mon coffre': 'Download from my vault',
  'Télécharger depuis mes Mods': 'Download from my Mods',
  'Installer dans mes Mods': 'Install in my Mods',
  'Image : ': 'Image: ',
  'Pas d’image disponible pour cette pièce.': 'No image available for this item.',
  'oui': 'yes',
  'non': 'no',
  'Ce CC est désactivé : le jeu ne le charge pas.': 'This CC is disabled: the game does not load it.',
  'Chercher ce CC chez': 'Search this CC on',
  'Voir la page de': 'See the page of',
  'Retirer des favoris': 'Remove from favorites',
  'Ajouter aux favoris': 'Add to favorites',
  'Retirer du panier': 'Remove from cart',
  'Ajouter au panier': 'Add to cart',
  'Fiche non vérifiée : le titre et le créateur sont des pistes tirées du nom de fichier.': 'Unverified entry: the title and creator are guesses from the file name.',
  'page ajoutée par toi': 'page added by you',
  'Lier à une page proche :': 'Link to a nearby page:',
  'Lier cette page à ce CC': 'Link this page to this CC',
  'Ce CC est aussi sur un autre site ?': 'This CC is also on another site?',
  'Tu as trouvé la page de ce CC ?': 'Did you find the page of this CC?',
  'Lier cette page': 'Link this page',
  'Chercher sur le web': 'Search the web',
  'Épingle Pinterest': 'Pinterest pin',
  'Source': 'Source',
  'Fichiers': 'Files',
  'téléchargements': 'downloads',
  'retiré': 'removed',
  'désactivé': 'disabled',
  'actif': 'active',
  'Réactiver': 'Enable',
  'Désactiver': 'Disable',
  'Retirer de Mods': 'Remove from Mods',
  'Plusieurs copies de ce nom sont dans tes Mods.': 'Several copies of this name are in your Mods.',
  'Télécharger ce fichier': 'Download this file',
  'Retirer du coffre': 'Remove from vault',
  'Ajouter un fichier au coffre': 'Add a file to the vault',
  'Collections': 'Collections',
  'Signaler cette fiche (lien mort, erreur, retrait)': 'Report this entry (dead link, error, removal)',
  'Mes notes': 'My notes',
  'Version, pack requis, idée de tenue': 'Version, required pack, outfit idea',
  'Du même créateur': 'More from this creator',
  'Pages et liens': 'Pages and links',
  'Supprimer ce lien du coffre': 'Delete this link from the vault',
  'Aucune image disponible': 'No image available',
  // Mes Mods
  'Une opération est déjà en cours.': 'An operation is already running.',
  'Opération impossible': 'Operation failed',
  'Connecte d’abord ton dossier de téléchargements dans Mes Mods.': 'First connect your Downloads folder in My Mods.',
  'Connecte d’abord ton dossier Mods.': 'First connect your Mods folder.',
  'Accès au dossier refusé par le navigateur.': 'Folder access refused by the browser.',
  'Lecture des fichiers': 'Reading files',
  'Chercher un fichier': 'Search for a file',
  'Réinitialiser': 'Reset',
  'Aucun fichier concerné.': 'No file concerned.',
  'Action annulée.': 'Action undone.',
  'Aucun doublon trouvé.': 'No duplicate found.',
  'Comparaison des contenus': 'Comparing contents',
  'Installation': 'Installation',
  'Plafond de 500 Mo par fichier': 'Limit of 500 MB per file',
  'Un fichier dépasse 500 Mo': 'A file is over 500 MB',
  'Installer des fichiers': 'Install files',
  'Dépose des .package, .ts4script ou .zip ici, ou choisis-les. Ils vont dans Mods/': 'Drop .package, .ts4script or .zip files here, or choose them. They go to Mods/',
  'Choisir des fichiers': 'Choose files',
  'Lecture seule.': 'Read only.',
  'Autoriser les modifications': 'Allow changes',
  'Utilise Chrome ou Edge sur ordinateur pour modifier.': 'Use Chrome or Edge on a computer to make changes.',
  'Actualiser': 'Refresh',
  'Chercher les doublons': 'Look for duplicates',
  'Changer de dossier': 'Change folder',
  'Suivre un dossier de téléchargements': 'Follow a Downloads folder',
  'Ferme le jeu avant de déplacer des fichiers. Tu utilises Sims 4 Mod Manager ? C’est le même dossier : évite d’agir avec les deux en même temps, puis actualise.': 'Close the game before moving files. You use Sims 4 Mod Manager? It is the same folder: avoid acting with both at once, then refresh.',
  'Doublons': 'Duplicates',
  'Contenu identique': 'Identical content',
  'Retirer cette copie': 'Remove this copy',
  'à garder': 'keep',
  'Même nom, contenu différent : vérifie la version': 'Same name, different content: check the version',
  'Dossiers': 'Folders',
  'Désactivés': 'Disabled',
  'Trop profonds pour le jeu': 'Too deep for the game',
  'Illisibles': 'Unreadable',
  'Dossier': 'Folder',
  'fichier sélectionné': 'file selected',
  'fichiers sélectionnés': 'files selected',
  'Aucun fichier ici': 'No file here',
  'Aucun fichier ne correspond.': 'No file matches.',
  'Ce dossier ne contient ni .package ni .ts4script.': 'This folder contains neither .package nor .ts4script.',
  'Dans les téléchargements': 'In Downloads',
  'Installer dans Mods': 'Install in Mods',
  'Dernières actions': 'Latest actions',
  'annulé': 'undone',
  'Installé': 'Installed',
  'Réactivé': 'Enabled',
  'Retiré': 'Removed',
  'trop profond': 'too deep',
  'Aucun fichier sélectionné': 'No file selected',
  'Tout sélectionner': 'Select all',
  'Tout désélectionner': 'Deselect all',
  'Montre-nous ton dossier Mods': 'Show us your Mods folder',
  'Oobega lit tes fichiers sur cet ordinateur et n’envoie rien. Il ne modifie un fichier que si tu le demandes.': 'Oobega reads your files on this computer and sends nothing. It changes a file only when you ask.',
  'Ce navigateur permet seulement de lire le dossier. Pour installer ou désactiver, utilise Chrome ou Edge sur ordinateur.': 'This browser can only read the folder. To install or disable, use Chrome or Edge on a computer.',
  'Choisir mon dossier Mods': 'Choose my Mods folder',
  'Lire mon dossier Mods': 'Read my Mods folder',
  'Windows : ': 'Windows: ',
  'macOS : ': 'macOS: ',
  'Le navigateur ne peut pas le trouver seul : tu le choisis une fois.': 'The browser cannot find it alone: you choose it once.',
  // Cabine
  'Haut et bas': 'Top and bottom',
  'Robe ou ensemble': 'Dress or outfit',
  'Pièces affichées': 'Items shown',
  'Pièces précédentes': 'Previous pieces',
  'Pièces suivantes': 'Next pieces',
  'Type de tenue': 'Outfit type',
  'Garder': 'Keep',
  'Gardée': 'Kept',
  'Garder cette pièce au prochain tirage': 'Keep this item for the next draw',
  'Ne plus garder cette pièce au prochain tirage': 'Stop keeping this item for the next draw',
  'choix': 'choices',
  'Tenue mise au panier.': 'Outfit added to cart.',
  'Tenue gardée dans tes collections.': 'Outfit kept in your collections.',
  'Tirer une autre tenue': 'Draw another outfit',
  'Mettre la tenue au panier': 'Add the outfit to cart',
  'Garder cette tenue en collection': 'Keep this outfit as a collection',
  'Tire un look complet en un clic, ou compose-le pièce par pièce.': 'Draw a full look in one click, or build it piece by piece.',
  'Le type de chaque pièce est deviné d’après son nom : une erreur reste possible.': 'Each item type is guessed from its name: a mistake is still possible.',
  'Aucune pièce marquée': 'No item marked',
  'ici.': 'here.',
  // Connexions et réglages
  'Mes données': 'My data',
  'Protection des jetons': 'Token protection',
  'Jeton de test': 'Test token',
  'Clé API': 'API key',
  'Non connecté': 'Not connected',
  'Non importé': 'Not imported',
  'Chiffrer mes jetons': 'Encrypt my tokens',
  'En clair': 'Plain text',
  'Enregistrer la clé': 'Save key',
  'Nouveau mot de passe (': 'New password (',
  'caractères minimum)': 'characters minimum)',
  'Un mot de passe chiffre ton jeton Raindrop et ta clé CurseForge dans ce navigateur. Il n’est enregistré nulle part : oublié, il faut déconnecter puis ressaisir les jetons.': 'A password encrypts your Raindrop token and CurseForge key in this browser. It is stored nowhere: if forgotten, disconnect and enter the tokens again.',
  'Verrouiller': 'Lock',
  'Déverrouiller': 'Unlock',
  'Mot de passe': 'Password',
  'Mot de passe requis': 'Password required',
  'À chiffrer': 'To encrypt',
  'Choisir un mot de passe': 'Choose a password',
  'Chiffrer tes jetons en clair': 'Encrypt your plain-text tokens',
  'Déverrouiller tes jetons': 'Unlock your tokens',
  'Choisis un mot de passe avant d’enregistrer un jeton ou une clé.': 'Choose a password before you save a token or key.',
  'Des jetons sont enregistrés en clair. Choisis un mot de passe pour les chiffrer maintenant.': 'Some tokens are stored in plain text. Choose a password to encrypt them now.',
  'Entre ton mot de passe pour utiliser tes jetons. Il n’est enregistré nulle part.': 'Enter your password to use your tokens. It is stored nowhere.',
  'Choisis d’abord un mot de passe pour chiffrer tes jetons.': 'Choose a password first to encrypt your tokens.',
  '8 caractères au minimum.': '8 characters minimum.',
  'Mot de passe incorrect.': 'Incorrect password.',
  'Aucun jeton à déverrouiller.': 'No token to unlock.',
  'Jeton inconnu.': 'Unknown token.',
  'Mot de passe requis.': 'Password required.',
  'Mot de passe non saisi.': 'Password not entered.',
  'Effacer mes données': 'Erase my data',
  'Efface de ce navigateur tes jetons, favoris, notes, liens, collections et ton coffre de fichiers. Ton dossier Mods n’est pas touché.': 'Erases from this browser your tokens, favorites, notes, links, collections and file vault. Your Mods folder is not touched.',
  'Exporter la sauvegarde': 'Export backup',
  'Restaurer une sauvegarde': 'Restore a backup',
  'Favoris, notes, liens, collections, panier et pages de créateurs. La restauration ajoute à ce qui existe, sans rien effacer.': 'Favorites, notes, links, collections, cart and creator pages. Restoring adds to what exists, without erasing anything.',
  'Vignettes du jeu': 'Game thumbnails',
  'Importer le cache': 'Import cache',
  'Mise à jour récente': 'Recent update',
  'Même dossier': 'Same folder',
  'Pour lire une page collée à la main, Oobega passe par son relais Cloudflare, qui reçoit seulement l’adresse de la page. Sans relais, il utilise un lecteur public (Microlink, AllOrigins, CodeTabs).': 'To read a page pasted by hand, Oobega uses its Cloudflare relay, which only receives the page address. Without the relay, it uses a public reader (Microlink, AllOrigins, CodeTabs).',
  'Sans compte': 'No account',
  'Tout reste dans ce navigateur. Oobega n’a ni compte ni serveur.': 'Everything stays in this browser. Oobega has no account and no server.',
  'S4MM n’a pas d’API. Oobega lit le même dossier Mods, reconnaît les fichiers désactivés (.off, .disabled) et ne change rien sans ta demande. Actualise « Mes Mods » après avoir utilisé S4MM.': 'S4MM has no API. Oobega reads the same Mods folder, recognises disabled files (.off, .disabled) and changes nothing without your request. Refresh “My Mods” after using S4MM.',
  ', crée une application puis copie son « test token ». Il ne donne accès qu’à ton compte.': ', create an app then copy its “test token”. It only gives access to your account.',
  '. Ne la partage pas.': '. Do not share it.',
  ', à côté du dossier Mods, contient les images que le jeu a déjà créées. Elles illustrent tes CC installés quand leur identifiant correspond ; toutes n’ont pas d’image.': ', next to the Mods folder, holds the images the game already made. They show your installed CC when their identifier matches; not all have an image.',
  'les intégrations Raindrop': 'Raindrop integrations',
  'Dans': 'In',
  'Source connue': 'Known source',
  'Page de CC connue': 'Known CC page',
  'Dans mon coffre': 'In my vault',
  'En ligne': 'Online',
  'Enregistré': 'Saved',
  'Chez le créateur': 'At the creator’s',
  'Sans source': 'No source',
  'Téléchargé': 'Downloaded',
  'Téléchargée': 'Downloaded',
  'Installée': 'Installed',
  'Impossible de joindre Nexus Mods. Le service est indisponible, ou il refuse les appels directs depuis un navigateur (CORS).': 'Cannot reach Nexus Mods. The service is down, or it refuses direct calls from a browser (CORS).',
  // Catégories, sous-rayons, types, publics
  'Cheveux': 'Hair',
  'Cheveux, pilosité & cils': 'Hair, body hair & lashes',
  'Vêtements': 'Clothing',
  'Vêtements · bas': 'Clothing · bottoms',
  'Vêtements · ensembles': 'Clothing · outfits',
  'Vêtements · haut': 'Clothing · tops',
  'Vêtements · lingerie': 'Clothing · lingerie',
  'Chaussures': 'Shoes',
  'Maquillage': 'Makeup',
  'Maquillage & cils': 'Makeup & lashes',
  'Accessoires': 'Accessories',
  'Yeux & sourcils': 'Eyes & eyebrows',
  'Coiffure': 'Hair',
  'Couvre-chef': 'Headwear',
  'Lunettes': 'Glasses',
  'Bijou': 'Jewellery',
  'Haut': 'Top',
  'Bas': 'Bottom',
  'Sac, écharpe ou ceinture': 'Bag, scarf or belt',
  'Femme': 'Female',
  'Homme': 'Male',
  'Enfant': 'Child',
  'Peau, visage & morphologie': 'Skin, face & body',
  'Décoration, ingrédients & objets': 'Decor, ingredients & objects',
  'Mobilier & décoration': 'Furniture & decor',
  'Scripts & systèmes': 'Scripts & systems',
  'Mods de gameplay': 'Gameplay mods',
  'À examiner': 'To review',
  'Aucune page connue': 'No known page',
  'Pas encore chez moi': 'Not in my game yet',
  'Téléchargements': 'Downloads',
  'Le fichier': 'The file',
  'Ton panier est vide. Touche l’icône panier d’une pièce.': 'Your cart is empty. Tap the cart icon on an item.',
  'À créer dans la': 'To create in the',
  'The Sims Resource et Pinterest': 'The Sims Resource and Pinterest',
  'Enregistre tes épingles Pinterest dans une collection Raindrop, puis importe-les. Une épingle reste une inspiration tant que la page du CC n’est pas connue. Pour qu’elle soit reliée automatiquement, colle l’adresse de la page dans la note du favori.': 'Save your Pinterest pins in a Raindrop collection, then import them. A pin stays an inspiration until the CC page is known. To link it automatically, paste the page address in the favorite’s note.',
  'Ni TSR ni Pinterest ne permettent à un site comme celui-ci de lire leurs catalogues. Ajoute leurs adresses : Oobega lit le titre, l’image, le créateur et sa photo sur la page publique, ou passe par Raindrop.': 'Neither TSR nor Pinterest lets a site like this read their catalogues. Add their addresses: Oobega reads the title, image, creator and photo on the public page, or goes through Raindrop.',
  'Déconnecter': 'Disconnect',
  'Connecter': 'Connect',
  'Connecté': 'Connected',
  'Sauvegarde': 'Backup',
  'Vignettes du jeu (cache)': 'Game thumbnails (cache)',
  'Choisir un fichier': 'Choose a file',
  'Fichier': 'File',
  'Supprimer': 'Delete',
  'Valider': 'Confirm',
  // Divers
  'Page introuvable : retour à l’accueil.': 'Page not found: back to home.',
  'Cette pièce n’existe plus dans le catalogue.': 'This item is no longer in the catalogue.',
  'Portée de la recherche': 'Search scope',
  'Portée de la recherche : tous les CC, Build & Buy, CAS et poses, ou poses seules': 'Search scope: all CC, Build & Buy, CAS and poses, or poses only',
  'Légende des losanges d’état': 'State diamond legend',
  'Aucun fichier rangé ici pour ce CC.': 'No file stored here for this CC.',
  // Mon Mods : comparaison du dossier
  "Comparer mon dossier Mods": "Compare my Mods folder",
  "Colle les noms de tes fichiers .package ou choisis-les. Seuls les noms sont lus et gardés dans ce navigateur.": "Paste the names of your .package files or choose them. Only the names are read and kept in this browser.",
  "Noms des fichiers, un par ligne": "File names, one per line",
  "Ex. creator_hair.package creator_dress.package": "E.g. creator_hair.package creator_dress.package",
  "Comparer la liste": "Compare the list",
  "Choisir plusieurs fichiers": "Choose several files",
  "ou dépose tes fichiers .package ici": "or drop your .package files here",
  "Retirer l’import et recommencer": "Remove the import and start again",
  "Voir le post officiel": "See the official post",
  "Possédée": "Owned",
  "Manquante": "Missing",
  "Aucune fiche catalogue reconnue.": "No catalogue entry found.",
  "Toutes les fiches du catalogue sont dans cet import.": "All catalogue entries are in this import.",
  "Aucun nom de fichier en double.": "No duplicate file name.",
  "Aucun kit identifié dans les fiches du catalogue.": "No kit found in catalogue entries.",
  "Pas de fiche correspondante dans le catalogue": "No matching catalogue entry",
  "Tous les fichiers ont une fiche correspondante.": "Every file has a matching entry.",
  "Aucun import. Tes fichiers restent sur ton appareil.": "No import. Your files stay on your device.",
  "Aucun nom de fichier .package dans cet import.": "No .package file name in this import.",
  "Import retiré de ce navigateur.": "Import removed from this browser.",
  'Revue locale': 'Local review',
  'Élément à corriger': 'Element to review',
  'Outil de revue visuelle': 'Visual review tool',
  'Outils de revue': 'Review tools',
  'Élément sélectionné': 'Selected element',
  'Notes enregistrées sur cette page': 'Notes saved on this page',
  'Fermer la revue visuelle': 'Close visual review',
  'Clique ou tabule vers un élément pour le sélectionner. Alt + Maj + R active ou ferme cet outil.': 'Click or tab to select an element. Alt + Shift + R opens or closes this tool.',
  'Sélectionner': 'Select',
  'Entourer': 'Circle',
  'Pointer': 'Point',
  'Sélecteur CSS': 'CSS selector',
  'Décris le changement souhaité…': 'Describe the change you want…',
  'Enregistrer la note': 'Save note',
  'Copier pour l’agent': 'Copy for the agent',
  'Notes de cette page': 'Notes on this page',
  'Aucune note enregistrée sur cette page.': 'No notes saved on this page.',
  'Sélectionne un élément avant d’enregistrer.': 'Select an element before saving.',
  'Ajoute une note avant de l’enregistrer.': 'Add a note before saving it.',
  'Le stockage local est indisponible.': 'Local storage is unavailable.',
  'Note enregistrée dans ce navigateur.': 'Note saved in this browser.',
  'Bloc Markdown copié.': 'Markdown copied.',
  'Copie refusée par le navigateur.': 'The browser blocked copying.',
  'Note supprimée.': 'Note deleted.',
  'Repère ajouté.': 'Marker added.',
  'Capturer la zone': 'Capture this area',
  'Télécharger la capture de zone': 'Download area capture',
  'La capture d’écran n’est pas disponible dans ce navigateur.': 'Screen capture is not available in this browser.',
  'Choisis l’onglet du site pour capturer la zone.': 'Choose the site tab to capture the area.',
  'Capture prête. Enregistre la note pour la garder sur cette page.': 'Capture ready. Save the note to keep it on this page.',
  'Capture refusée par le navigateur.': 'The browser denied screen capture.',
  'La capture a échoué.': 'Capture failed.',
  'Dessine le repère. Flèches pour déplacer le point, Entrée pour choisir le début puis la fin.': 'Draw the marker. Use arrow keys to move the point, then Enter to choose its start and end.',};

const DICTS = { en: EN, ko: KO, ru: RU, zh: ZH, es: ES };

const num = (raw) => Number(String(raw).replace(/[\u00a0\u202f\s,.]/g, ''));
// Zéro prend le pluriel en anglais (« 0 items ») : seul 1 est au singulier.
const plural = (raw, one, other) => `${raw.trim()} ${num(raw) === 1 ? one : other}`;
const ruPlural3 = (raw, one, few, many) => {
  const nn = num(raw);
  if (nn % 10 === 1 && nn % 100 !== 11) return one;
  if (nn % 10 >= 2 && nn % 10 <= 4 && (nn % 100 < 12 || nn % 100 > 14)) return few;
  return many;
};
const ruPlural = (n) => ruPlural3(n, 'предмет', 'предмета', 'предметов');

/* Règles pour les textes qui contiennent un nombre, un nom ou une variable. */
const RULES_EN = [
  [/^([\d\u00a0\u202f ,.]+) pièces?$/, (m, n) => plural(n, 'item', 'items')],
  [/^([\d\u00a0\u202f ,.]+) créateurs?$/, (m, n) => plural(n, 'creator', 'creators')],
  [/^([\d\u00a0\u202f ,.]+) fichiers?$/, (m, n) => plural(n, 'file', 'files')],
  [/^([\d\u00a0\u202f ,.]+) résultats?$/, (m, n) => plural(n, 'result', 'results')],
  [/^([\d\u00a0\u202f ,.]+) téléchargements?$/, (m, n) => plural(n, 'download', 'downloads')],
  [/^([\d\u00a0\u202f ,.]+) choix$/, (m, n) => `${n.trim()} choices`],
  [/^([\d\u00a0\u202f ,.]+) dans ton jeu$/, (m, n) => `${n.trim()} in your game`],
  [/^([\d\u00a0\u202f ,.]+) pièces? dans ton coffre$/, (m, n) => `${plural(n, 'item', 'items')} in your vault`],
  [/^, ([\d\u00a0\u202f ,.]+) pièces? à télécharger\.$/, (m, n) => `, ${plural(n, 'item', 'items')} to download.`],
  [/^Voir ([\d\u00a0\u202f ,.]+) de plus$/, (m, n) => `Show ${n.trim()} more`],
  [/^Filtrer et trier \((\d+)\)$/, (m, n) => `Filter and sort (${n})`],
  [/^(.+?) résultats? pour « (.+) »$/, (m, n, q) => `${plural(n, 'result', 'results')} for “${q}”`],
  [/^Résultats proches de « (.+) » : (.+)$/, (m, q, rest) => `Close matches for “${q}”: ${rest}`],
  [/^dans (.+)$/, (m, where) => `in ${where}`],
  [/^Image : (.+)$/, (m, credit) => `Image: ${credit}`],
  [/^(.+?) — aperçu officiel$/, (m, who) => `${who} — official preview`],
  [/^Ouvrir le panier \(.+\)$/, () => 'Open cart'],
  [/^Ajouter aux favoris : (.+)$/, (m, t) => `Add to favorites: ${t}`],
  [/^Retirer des favoris : (.+)$/, (m, t) => `Remove from favorites: ${t}`],
  [/^Ajouter au panier : (.+)$/, (m, t) => `Add to cart: ${t}`],
  [/^Retirer du panier : (.+)$/, (m, t) => `Remove from cart: ${t}`],
  [/^Ouvrir la fiche de (.+)$/, (m, t) => `Open the details of ${t}`],
  [/^Télécharger sur (.+)$/, (m, s) => `Download on ${s}`],
  [/^Chercher sur (.+)$/, (m, s) => `Search on ${s}`],
  [/^Chercher dans le catalogue(.+)?$/, () => 'Search the catalogue'],
  [/^Chercher ce CC chez (.+)$/, (m, c) => `Search this CC on ${c}`],
  [/^Voir la page de (.+)$/, (m, c) => `See the page of ${c}`],
  [/^Télécharger (.+)$/, (m, t) => `Download ${t}`],
  [/^Retirer la page (.+) de ce CC$/, (m, s) => `Remove the ${s} page from this CC`],
  [/^Retirer la page (.+) de ce créateur$/, (m, s) => `Remove the ${s} page from this creator`],
  [/^Retirer (.+) de Mods$/, (m, t) => `Remove ${t} from Mods`],
  [/^Retirer (.+) du coffre$/, (m, t) => `Remove ${t} from the vault`],
  [/^Retirer les liens sélectionnés de la collection$/, () => 'Remove selected links from the collection'],
  [/^Réactiver (.+)$/, (m, t) => `Enable ${t}`],
  [/^Désactiver (.+)$/, (m, t) => `Disable ${t}`],
  [/^Annuler : (.+)$/, (m, t) => `Undo: ${t}`],
  [/^Confirmer (.+)$/, (m, t) => `Confirm ${t}`],
  [/^Sélectionner (.+)$/, (m, t) => `Select ${t}`],
  [/^Lier : (.+)$/, (m, t) => `Link: ${t}`],
  [/^Retirer de la collection : (.+)$/, (m, t) => `Remove from collection: ${t}`],
  [/^Ajouter à la collection : (.+)$/, (m, t) => `Add to collection: ${t}`],
  [/^Page (.+) liée à ce CC\.$/, (m, s) => `${s} page linked to this CC.`],
  [/^Pièce ajoutée à « (.+) »\.$/, (m, t) => `Item added to “${t}”.`],
  [/^Pièce retirée de « (.+) »\.$/, (m, t) => `Item removed from “${t}”.`],
  [/^Collection « (.+) » créée\.$/, (m, t) => `Collection “${t}” created.`],
  [/^Pièce ajoutée au panier : « (.+) »\.$/, (m, t) => `Item added to cart: “${t}”.`],
  [/^Pièce retirée du panier : « (.+) »\.$/, (m, t) => `Item removed from cart: “${t}”.`],
  [/^Nom corrigé sur (\d+) fiche\(s\)\.$/, (m, n) => `Name fixed on ${n} item(s).`],
  [/^(Profil du créateur|Page du CC|Boutique du créateur|Téléchargements du créateur|Source de l’image|Collection d’origine|Source) : (.+)$/, (m, kind, site) => `${translate(kind, 'en') || kind}: ${site}`],
  [/^Nouveau mot de passe \((\d+) caractères minimum\)$/, (m, n) => `New password (${n} characters minimum)`],
  [/^(.+) · Oobega$/, (m, title) => `${translate(title, 'en') || title} · Oobega`],
  [/^(.+) précédent$/, (m, label) => `Previous ${translate(label, 'en') || label}`],
  [/^(.+) suivant$/, (m, label) => `Next ${translate(label, 'en') || label}`],
  [/^Rien trouvé pour « (.+) »\.$/, (m, q) => `No result for “${q}”.`],
  [/^(.+?) : (.+)$/, null], // garde-fou : jamais traduit par cette règle
];
RULES_EN.pop();

/* Règles espagnol. */
const RULES_ES = [
  [/^([\d\u00a0\u202f ,.]+) pièces?$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'pieza' : 'piezas'}`],
  [/^([\d\u00a0\u202f ,.]+) créateurs?$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'creador' : 'creadores'}`],
  [/^([\d\u00a0\u202f ,.]+) fichiers?$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'archivo' : 'archivos'}`],
  [/^([\d\u00a0\u202f ,.]+) résultats?$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'resultado' : 'resultados'}`],
  [/^([\d\u00a0\u202f ,.]+) téléchargements?$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'descarga' : 'descargas'}`],
  [/^([\d\u00a0\u202f ,.]+) choix$/, (m, n) => `${n.trim()} opciones`],
  [/^([\d\u00a0\u202f ,.]+) dans ton jeu$/, (m, n) => `${n.trim()} en tu juego`],
  [/^([\d\u00a0\u202f ,.]+) pièces? dans ton coffre$/, (m, n) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'pieza' : 'piezas'} en tu baúl`],
  [/^, ([\d\u00a0\u202f ,.]+) pièces? à télécharger\.$/, (m, n) => `, ${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'pieza' : 'piezas'} para descargar.`],
  [/^Voir ([\d\u00a0\u202f ,.]+) de plus$/, (m, n) => `Ver ${n.trim()} más`],
  [/^Filtrer et trier \((\d+)\)$/, (m, n) => `Filtrar y ordenar (${n})`],
  [/^(.+?) résultats? pour « (.+) »$/, (m, n, q) => `${n.trim()} ${Number(String(n).replace(/[\u00a0\u202f\s,]/g, '')) === 1 ? 'resultado' : 'resultados'} para “${q}”`],
  [/^Résultats proches de « (.+) » : (.+)$/, (m, q, rest) => `Resultados cercanos a “${q}”: ${rest}`],
  [/^dans (.+)$/, (m, where) => `en ${where}`],
  [/^Image : (.+)$/, (m, credit) => `Imagen: ${credit}`],
  [/^(.+?) — aperçu officiel$/, (m, who) => `${who} — vista previa oficial`],
  [/^Ouvrir le panier \(.+\)$/, () => 'Abrir carrito'],
  [/^Ajouter aux favoris : (.+)$/, (m, t) => `Añadir a favoritos: ${t}`],
  [/^Retirer des favoris : (.+)$/, (m, t) => `Quitar de favoritos: ${t}`],
  [/^Ajouter au panier : (.+)$/, (m, t) => `Añadir al carrito: ${t}`],
  [/^Retirer du panier : (.+)$/, (m, t) => `Quitar del carrito: ${t}`],
  [/^Ouvrir la fiche de (.+)$/, (m, t) => `Abrir la ficha de ${t}`],
  [/^Télécharger sur (.+)$/, (m, s) => `Descargar en ${s}`],
  [/^Chercher sur (.+)$/, (m, s) => `Buscar en ${s}`],
  [/^Chercher dans le catalogue(.+)?$/, () => 'Buscar en el catálogo'],
  [/^Chercher ce CC chez (.+)$/, (m, c) => `Buscar este CC en ${c}`],
  [/^Voir la page de (.+)$/, (m, c) => `Ver la página de ${c}`],
  [/^Télécharger (.+)$/, (m, t) => `Descargar ${t}`],
  [/^Retirer la page (.+) de ce CC$/, (m, s) => `Quitar la página ${s} de este CC`],
  [/^Retirer la page (.+) de ce créateur$/, (m, s) => `Quitar la página ${s} de este creador`],
  [/^Retirer (.+) de Mods$/, (m, t) => `Quitar ${t} de Mods`],
  [/^Retirer (.+) du coffre$/, (m, t) => `Quitar ${t} del baúl`],
  [/^Retirer les liens sélectionnés de la collection$/, () => 'Quitar los enlaces seleccionados de la colección'],
  [/^Réactiver (.+)$/, (m, t) => `Reactivar ${t}`],
  [/^Désactiver (.+)$/, (m, t) => `Desactivar ${t}`],
  [/^Annuler : (.+)$/, (m, t) => `Cancelar: ${t}`],
  [/^Confirmer (.+)$/, (m, t) => `Confirmar ${t}`],
  [/^Sélectionner (.+)$/, (m, t) => `Seleccionar ${t}`],
  [/^Lier : (.+)$/, (m, t) => `Enlazar: ${t}`],
  [/^Retirer de la collection : (.+)$/, (m, t) => `Quitar de la colección: ${t}`],
  [/^Ajouter à la collection : (.+)$/, (m, t) => `Añadir a la colección: ${t}`],
  [/^Page (.+) liée à ce CC\.$/, (m, s) => `Página ${s} vinculada a este CC.`],
  [/^Pièce ajoutée à « (.+) »\.$/, (m, t) => `Pieza añadida a “${t}”.`],
  [/^Pièce retirée de « (.+) »\.$/, (m, t) => `Pieza quitada de “${t}”.`],
  [/^Collection « (.+) » créée\.$/, (m, t) => `Colección “${t}” creada.`],
  [/^Pièce ajoutée au panier : « (.+) »\.$/, (m, t) => `Pieza añadida al carrito: “${t}”.`],
  [/^Pièce retirée du panier : « (.+) »\.$/, (m, t) => `Pieza quitada del carrito: “${t}”.`],
  [/^Nom corrigé sur (\d+) fiche\(s\)\.$/, (m, n) => `Nombre corregido en ${n} ficha(s).`],
  [/^(Profil du créateur|Page du CC|Boutique du créateur|Téléchargements du créateur|Source de l’image|Collection d’origine|Source) : (.+)$/, (m, kind, site) => `${translate(kind, 'es') || kind}: ${site}`],
  [/^Nouveau mot de passe \((\d+) caractères minimum\)$/, (m, n) => `Nueva contraseña (${n} caracteres mínimo)`],
  [/^(.+) · Oobega$/, (m, title) => `${translate(title, 'es') || title} · Oobega`],
  [/^(.+) précédent$/, (m, label) => `Anterior ${translate(label, 'es') || label}`],
  [/^(.+) suivant$/, (m, label) => `Siguiente ${translate(label, 'es') || label}`],
  [/^Rien trouvé pour « (.+) »\.$/, (m, q) => `Ningún resultado para “${q}”.`],
  [/^(.+?) : (.+)$/, null],
];
RULES_ES.pop();

/* Règles coréen. */
const RULES_KO = [
  [/^([\d\u00a0\u202f ,.]+) pièces?$/, (m, n) => `${n.trim()} 아이템`],
  [/^([\d\u00a0\u202f ,.]+) créateurs?$/, (m, n) => `${n.trim()} 제작자`],
  [/^([\d\u00a0\u202f ,.]+) fichiers?$/, (m, n) => `${n.trim()} 파일`],
  [/^([\d\u00a0\u202f ,.]+) résultats?$/, (m, n) => `${n.trim()} 결과`],
  [/^([\d\u00a0\u202f ,.]+) téléchargements?$/, (m, n) => `${n.trim()} 다운로드`],
  [/^([\d\u00a0\u202f ,.]+) choix$/, (m, n) => `${n.trim()} 선택`],
  [/^([\d\u00a0\u202f ,.]+) dans ton jeu$/, (m, n) => `${n.trim()} 게임에`],
  [/^([\d\u00a0\u202f ,.]+) pièces? dans ton coffre$/, (m, n) => `${n.trim()} 아이템 보관함에`],
  [/^, ([\d\u00a0\u202f ,.]+) pièces? à télécharger\.$/, (m, n) => `, ${n.trim()} 아이템 다운로드.`],
  [/^Voir ([\d\u00a0\u202f ,.]+) de plus$/, (m, n) => `${n.trim()}개 더 보기`],
  [/^Filtrer et trier \((\d+)\)$/, (m, n) => `필터 및 정렬 (${n})`],
  [/^(.+?) résultats? pour « (.+) »$/, (m, n, q) => `${n.trim()} “${q}” 결과`],
  [/^Résultats proches de « (.+) » : (.+)$/, (m, q, rest) => `“${q}”에 가까운 결과: ${rest}`],
  [/^dans (.+)$/, (m, where) => `${where}에`],
  [/^Image : (.+)$/, (m, credit) => `이미지: ${credit}`],
  [/^(.+?) — aperçu officiel$/, (m, who) => `${who} — 공식 미리보기`],
  [/^Ouvrir le panier \(.+\)$/, () => '장바구니 열기'],
  [/^Ajouter aux favoris : (.+)$/, (m, t) => `즐겨찾기 추가: ${t}`],
  [/^Retirer des favoris : (.+)$/, (m, t) => `즐겨찾기 제거: ${t}`],
  [/^Ajouter au panier : (.+)$/, (m, t) => `장바구니에 추가: ${t}`],
  [/^Retirer du panier : (.+)$/, (m, t) => `장바구니에서 제거: ${t}`],
  [/^Ouvrir la fiche de (.+)$/, (m, t) => `${t} 상세 열기`],
  [/^Télécharger sur (.+)$/, (m, s) => `${s}에서 다운로드`],
  [/^Chercher sur (.+)$/, (m, s) => `${s}에서 검색`],
  [/^Chercher dans le catalogue(.+)?$/, () => '카탈로그에서 검색'],
  [/^Chercher ce CC chez (.+)$/, (m, c) => `${c}에서 이 CC 검색`],
  [/^Voir la page de (.+)$/, (m, c) => `${c} 페이지 보기`],
  [/^Télécharger (.+)$/, (m, t) => `${t} 다운로드`],
  [/^Retirer la page (.+) de ce CC$/, (m, s) => `이 CC에서 ${s} 페이지 제거`],
  [/^Retirer la page (.+) de ce créateur$/, (m, s) => `이 제작자에서 ${s} 페이지 제거`],
  [/^Retirer (.+) de Mods$/, (m, t) => `Mods에서 ${t} 제거`],
  [/^Retirer (.+) du coffre$/, (m, t) => `보관함에서 ${t} 제거`],
  [/^Retirer les liens sélectionnés de la collection$/, () => '컬렉션에서 선택한 링크 제거'],
  [/^Réactiver (.+)$/, (m, t) => `${t} 다시 활성화`],
  [/^Désactiver (.+)$/, (m, t) => `${t} 비활성화`],
  [/^Annuler : (.+)$/, (m, t) => `취소: ${t}`],
  [/^Confirmer (.+)$/, (m, t) => `확인: ${t}`],
  [/^Sélectionner (.+)$/, (m, t) => `${t} 선택`],
  [/^Lier : (.+)$/, (m, t) => `연결: ${t}`],
  [/^Retirer de la collection : (.+)$/, (m, t) => `컬렉션에서 제거: ${t}`],
  [/^Ajouter à la collection : (.+)$/, (m, t) => `컬렉션에 추가: ${t}`],
  [/^Page (.+) liée à ce CC\.$/, (m, s) => `${s} 페이지가 이 CC에 연결됨.`],
  [/^Pièce ajoutée à « (.+) »\.$/, (m, t) => `“${t}”에 아이템 추가됨.`],
  [/^Pièce retirée de « (.+) »\.$/, (m, t) => `“${t}”에서 아이템 제거됨.`],
  [/^Collection « (.+) » créée\.$/, (m, t) => `“${t}” 컬렉션 생성됨.`],
  [/^Pièce ajoutée au panier : « (.+) »\.$/, (m, t) => `장바구니에 아이템 추가: “${t}”.`],
  [/^Pièce retirée du panier : « (.+) »\.$/, (m, t) => `장바구니에서 아이템 제거: “${t}”.`],
  [/^Nom corrigé sur (\d+) fiche\(s\)\.$/, (m, n) => `${n}개 항목에서 이름 수정됨.`],
  [/^(Profil du créateur|Page du CC|Boutique du créateur|Téléchargements du créateur|Source de l’image|Collection d’origine|Source) : (.+)$/, (m, kind, site) => `${translate(kind, 'ko') || kind}: ${site}`],
  [/^Nouveau mot de passe \((\d+) caractères minimum\)$/, (m, n) => `새 비밀번호 (${n}자 이상)`],
  [/^(.+) · Oobega$/, (m, title) => `${translate(title, 'ko') || title} · Oobega`],
  [/^(.+) précédent$/, (m, label) => `이전 ${translate(label, 'ko') || label}`],
  [/^(.+) suivant$/, (m, label) => `다음 ${translate(label, 'ko') || label}`],
  [/^Rien trouvé pour « (.+) »\.$/, (m, q) => `“${q}”에 대한 결과 없음.`],
  [/^(.+?) : (.+)$/, null],
];
RULES_KO.pop();

/* Règles russe. */
const RULES_RU = [
  [/^([\d\u00a0\u202f ,.]+) pièces?$/, (m, n) => `${n.trim()} ${ruPlural(n)}`],
  [/^([\d\u00a0\u202f ,.]+) créateurs?$/, (m, n) => `${n.trim()} ${ruPlural3(n, 'создатель', 'создателя', 'создателей')}`],
  [/^([\d\u00a0\u202f ,.]+) fichiers?$/, (m, n) => `${n.trim()} ${ruPlural3(n, 'файл', 'файла', 'файлов')}`],
  [/^([\d\u00a0\u202f ,.]+) résultats?$/, (m, n) => `${n.trim()} ${ruPlural3(n, 'результат', 'результата', 'результатов')}`],
  [/^([\d\u00a0\u202f ,.]+) téléchargements?$/, (m, n) => `${n.trim()} ${ruPlural3(n, 'загрузка', 'загрузки', 'загрузок')}`],
  [/^([\d\u00a0\u202f ,.]+) choix$/, (m, n) => `${n.trim()} вариантов`],
  [/^([\d\u00a0\u202f ,.]+) dans ton jeu$/, (m, n) => `${n.trim()} в игре`],
  [/^([\d\u00a0\u202f ,.]+) pièces? dans ton coffre$/, (m, n) => `${n.trim()} ${ruPlural(n)} в сундуке`],
  [/^, ([\d\u00a0\u202f ,.]+) pièces? à télécharger\.$/, (m, n) => `, ${n.trim()} ${ruPlural(n)} для скачивания.`],
  [/^Voir ([\d\u00a0\u202f ,.]+) de plus$/, (m, n) => `Показать ещё ${n.trim()}`],
  [/^Filtrer et trier \((\d+)\)$/, (m, n) => `Фильтр и сортировка (${n})`],
  [/^(.+?) résultats? pour « (.+) »$/, (m, n, q) => `${n.trim()} результатов для “${q}”`],
  [/^Résultats proches de « (.+) » : (.+)$/, (m, q, rest) => `Результаты, близкие к “${q}”: ${rest}`],
  [/^dans (.+)$/, (m, where) => `в ${where}`],
  [/^Image : (.+)$/, (m, credit) => `Изображение: ${credit}`],
  [/^(.+?) — aperçu officiel$/, (m, who) => `${who} — официальное превью`],
  [/^Ouvrir le panier \(.+\)$/, () => 'Открыть корзину'],
  [/^Ajouter aux favoris : (.+)$/, (m, t) => `Добавить в избранное: ${t}`],
  [/^Retirer des favoris : (.+)$/, (m, t) => `Удалить из избранного: ${t}`],
  [/^Ajouter au panier : (.+)$/, (m, t) => `Добавить в корзину: ${t}`],
  [/^Retirer du panier : (.+)$/, (m, t) => `Удалить из корзины: ${t}`],
  [/^Ouvrir la fiche de (.+)$/, (m, t) => `Открыть карточку ${t}`],
  [/^Télécharger sur (.+)$/, (m, s) => `Скачать на ${s}`],
  [/^Chercher sur (.+)$/, (m, s) => `Искать на ${s}`],
  [/^Chercher dans le catalogue(.+)?$/, () => 'Искать в каталоге'],
  [/^Chercher ce CC chez (.+)$/, (m, c) => `Искать этот CC на ${c}`],
  [/^Voir la page de (.+)$/, (m, c) => `Посмотреть страницу ${c}`],
  [/^Télécharger (.+)$/, (m, t) => `Скачать ${t}`],
  [/^Retirer la page (.+) de ce CC$/, (m, s) => `Удалить страницу ${s} из этого CC`],
  [/^Retirer la page (.+) de ce créateur$/, (m, s) => `Удалить страницу ${s} у этого создателя`],
  [/^Retirer (.+) de Mods$/, (m, t) => `Удалить ${t} из Mods`],
  [/^Retirer (.+) du coffre$/, (m, t) => `Удалить ${t} из сундука`],
  [/^Retirer les liens sélectionnés de la collection$/, () => 'Удалить выбранные ссылки из коллекции'],
  [/^Réactiver (.+)$/, (m, t) => `Активировать ${t}`],
  [/^Désactiver (.+)$/, (m, t) => `Отключить ${t}`],
  [/^Annuler : (.+)$/, (m, t) => `Отменить: ${t}`],
  [/^Confirmer (.+)$/, (m, t) => `Подтвердить ${t}`],
  [/^Sélectionner (.+)$/, (m, t) => `Выбрать ${t}`],
  [/^Lier : (.+)$/, (m, t) => `Привязать: ${t}`],
  [/^Retirer de la collection : (.+)$/, (m, t) => `Удалить из коллекции: ${t}`],
  [/^Ajouter à la collection : (.+)$/, (m, t) => `Добавить в коллекцию: ${t}`],
  [/^Page (.+) liée à ce CC\.$/, (m, s) => `Страница ${s} привязана к этому CC.`],
  [/^Pièce ajoutée à « (.+) »\.$/, (m, t) => `Предмет добавлен в “${t}”.`],
  [/^Pièce retirée de « (.+) »\.$/, (m, t) => `Предмет удалён из “${t}”.`],
  [/^Collection « (.+) » créée\.$/, (m, t) => `Коллекция “${t}” создана.`],
  [/^Pièce ajoutée au panier : « (.+) »\.$/, (m, t) => `Предмет добавлен в корзину: “${t}”.`],
  [/^Pièce retirée du panier : « (.+) »\.$/, (m, t) => `Предмет удалён из корзины: “${t}”.`],
  [/^Nom corrigé sur (\d+) fiche\(s\)\.$/, (m, n) => `Имя исправлено в ${n} карточке(ах).`],
  [/^(Profil du créateur|Page du CC|Boutique du créateur|Téléchargements du créateur|Source de l’image|Collection d’origine|Source) : (.+)$/, (m, kind, site) => `${translate(kind, 'ru') || kind}: ${site}`],
  [/^Nouveau mot de passe \((\d+) caractères minimum\)$/, (m, n) => `Новый пароль (${n} символов минимум)`],
  [/^(.+) · Oobega$/, (m, title) => `${translate(title, 'ru') || title} · Oobega`],
  [/^(.+) précédent$/, (m, label) => `Предыдущий ${translate(label, 'ru') || label}`],
  [/^(.+) suivant$/, (m, label) => `Следующий ${translate(label, 'ru') || label}`],
  [/^Rien trouvé pour « (.+) »\.$/, (m, q) => `Нет результатов для “${q}”.`],
  [/^(.+?) : (.+)$/, null],
];
RULES_RU.pop();

/* Règles chinois. */
const RULES_ZH = [
  [/^([\d\u00a0\u202f ,.]+) pièces?$/, (m, n) => `${n.trim()} 个物品`],
  [/^([\d\u00a0\u202f ,.]+) créateurs?$/, (m, n) => `${n.trim()} 位创作者`],
  [/^([\d\u00a0\u202f ,.]+) fichiers?$/, (m, n) => `${n.trim()} 个文件`],
  [/^([\d\u00a0\u202f ,.]+) résultats?$/, (m, n) => `${n.trim()} 个结果`],
  [/^([\d\u00a0\u202f ,.]+) téléchargements?$/, (m, n) => `${n.trim()} 次下载`],
  [/^([\d\u00a0\u202f ,.]+) choix$/, (m, n) => `${n.trim()} 个选项`],
  [/^([\d\u00a0\u202f ,.]+) dans ton jeu$/, (m, n) => `${n.trim()} 在游戏中`],
  [/^([\d\u00a0\u202f ,.]+) pièces? dans ton coffre$/, (m, n) => `${n.trim()} 个物品在宝库中`],
  [/^, ([\d\u00a0\u202f ,.]+) pièces? à télécharger\.$/, (m, n) => `, ${n.trim()} 个物品待下载。`],
  [/^Voir ([\d\u00a0\u202f ,.]+) de plus$/, (m, n) => `查看更多 ${n.trim()} 个`],
  [/^Filtrer et trier \((\d+)\)$/, (m, n) => `筛选与排序 (${n})`],
  [/^(.+?) résultats? pour « (.+) »$/, (m, n, q) => `${n.trim()} 个“${q}”结果`],
  [/^Résultats proches de « (.+) » : (.+)$/, (m, q, rest) => `接近“${q}”的结果：${rest}`],
  [/^dans (.+)$/, (m, where) => `在${where}`],
  [/^Image : (.+)$/, (m, credit) => `图片：${credit}`],
  [/^(.+?) — aperçu officiel$/, (m, who) => `${who} — 官方预览`],
  [/^Ouvrir le panier \(.+\)$/, () => '打开购物车'],
  [/^Ajouter aux favoris : (.+)$/, (m, t) => `添加到收藏：${t}`],
  [/^Retirer des favoris : (.+)$/, (m, t) => `移除收藏：${t}`],
  [/^Ajouter au panier : (.+)$/, (m, t) => `加入购物车：${t}`],
  [/^Retirer du panier : (.+)$/, (m, t) => `移出购物车：${t}`],
  [/^Ouvrir la fiche de (.+)$/, (m, t) => `打开 ${t} 的详情`],
  [/^Télécharger sur (.+)$/, (m, s) => `在 ${s} 下载`],
  [/^Chercher sur (.+)$/, (m, s) => `在 ${s} 搜索`],
  [/^Chercher dans le catalogue(.+)?$/, () => '在目录中搜索'],
  [/^Chercher ce CC chez (.+)$/, (m, c) => `在 ${c} 搜索此 CC`],
  [/^Voir la page de (.+)$/, (m, c) => `查看 ${c} 的页面`],
  [/^Télécharger (.+)$/, (m, t) => `下载 ${t}`],
  [/^Retirer la page (.+) de ce CC$/, (m, s) => `从此 CC 移除 ${s} 页面`],
  [/^Retirer la page (.+) de ce créateur$/, (m, s) => `从此创作者移除 ${s} 页面`],
  [/^Retirer (.+) de Mods$/, (m, t) => `从 Mods 移除 ${t}`],
  [/^Retirer (.+) du coffre$/, (m, t) => `从宝库移除 ${t}`],
  [/^Retirer les liens sélectionnés de la collection$/, () => '从收藏中移除所选链接'],
  [/^Réactiver (.+)$/, (m, t) => `重新启用 ${t}`],
  [/^Désactiver (.+)$/, (m, t) => `禁用 ${t}`],
  [/^Annuler : (.+)$/, (m, t) => `取消：${t}`],
  [/^Confirmer (.+)$/, (m, t) => `确认 ${t}`],
  [/^Sélectionner (.+)$/, (m, t) => `选择 ${t}`],
  [/^Lier : (.+)$/, (m, t) => `链接：${t}`],
  [/^Retirer de la collection : (.+)$/, (m, t) => `从收藏移除：${t}`],
  [/^Ajouter à la collection : (.+)$/, (m, t) => `添加到收藏：${t}`],
  [/^Page (.+) liée à ce CC\.$/, (m, s) => `${s} 页面已链接到此 CC。`],
  [/^Pièce ajoutée à « (.+) »\.$/, (m, t) => `物品已添加到 “${t}”。`],
  [/^Pièce retirée de « (.+) »\.$/, (m, t) => `物品已从 “${t}” 移除。`],
  [/^Collection « (.+) » créée\.$/, (m, t) => `收藏 “${t}” 已创建。`],
  [/^Pièce ajoutée au panier : « (.+) »\.$/, (m, t) => `物品已加入购物车：“${t}”。`],
  [/^Pièce retirée du panier : « (.+) »\.$/, (m, t) => `物品已移出购物车：“${t}”。`],
  [/^Nom corrigé sur (\d+) fiche\(s\)\.$/, (m, n) => `已在 ${n} 个条目上修正名称。`],
  [/^(Profil du créateur|Page du CC|Boutique du créateur|Téléchargements du créateur|Source de l’image|Collection d’origine|Source) : (.+)$/, (m, kind, site) => `${translate(kind, 'zh') || kind}: ${site}`],
  [/^Nouveau mot de passe \((\d+) caractères minimum\)$/, (m, n) => `新密码 (${n} 个字符最少)`],
  [/^(.+) · Oobega$/, (m, title) => `${translate(title, 'zh') || title} · Oobega`],
  [/^(.+) précédent$/, (m, label) => `上一个 ${translate(label, 'zh') || label}`],
  [/^(.+) suivant$/, (m, label) => `下一个 ${translate(label, 'zh') || label}`],
  [/^Rien trouvé pour « (.+) »\.$/, (m, q) => `没有找到与“${q}”的结果.`],
  [/^(.+?) : (.+)$/, null],
];
RULES_ZH.pop();

RULES_EN.unshift([/^([\d\u00a0\u202f ,.]+) pièces?, dont ([\d\u00a0\u202f ,.]+) avec une page de téléchargement(?: · (\d+) dans ton jeu)?$/, (m, n, x, g) => `${plural(n, 'item', 'items')}, ${x.trim()} with a download page${g ? ` · ${g} in your game` : ''}`]);
RULES_ES.unshift([/^([\d\u00a0\u202f ,.]+) pièces?, dont ([\d\u00a0\u202f ,.]+) avec une page de téléchargement(?: · (\d+) dans ton jeu)?$/, (m, n, x, g) => `${plural(n, 'pieza', 'piezas')}, ${x.trim()} con página de descarga${g ? ` · ${g} en tu juego` : ''}`]);
RULES_KO.unshift([/^([\d\u00a0\u202f ,.]+) pièces?, dont ([\d\u00a0\u202f ,.]+) avec une page de téléchargement(?: · (\d+) dans ton jeu)?$/, (m, n, x, g) => `${n.trim()}개 아이템, ${x.trim()}개에 다운로드 페이지 있음${g ? ` · ${g}개 게임에 설치됨` : ''}`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) pièces?, dont ([\d\u00a0\u202f ,.]+) avec une page de téléchargement(?: · (\d+) dans ton jeu)?$/, (m, n, x, g) => `${ruPlural3(n, 'вещь', 'вещи', 'вещей') }, из них ${x.trim()} со страницей загрузки${g ? ` · ${g} в вашей игре` : ''}`]);
RULES_ZH.unshift([/^([\d\u00a0\u202f ,.]+) pièces?, dont ([\d\u00a0\u202f ,.]+) avec une page de téléchargement(?: · (\d+) dans ton jeu)?$/, (m, n, x, g) => `${n.trim()} 件单品，其中 ${x.trim()} 件有下载页面${g ? ` · ${g} 件在你的游戏中` : ''}`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) rayons?$/, (m, n) => `${n.trim()} ${ruPlural3(n, 'раздел', 'раздела', 'разделов')}`]);
RULES_EN.unshift([/^([\d\u00a0\u202f ,.]+) fichiers?, ([\d\u00a0\u202f ,.]+) reconnus?, ([\d\u00a0\u202f ,.]+) inconnus?$/, (m, a, b, c) => `${plural(a, 'file', 'files')}, ${plural(b, 'recognised', 'recognised')}, ${plural(c, 'unknown', 'unknown')}`]);
RULES_EN.unshift([/^Possédés · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Owned · ${plural(n, 'catalogue entry', 'catalogue entries')}`]);
RULES_EN.unshift([/^Manquants · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Missing · ${plural(n, 'catalogue entry', 'catalogue entries')}`]);
RULES_EN.unshift([/^Doublons entre fichiers · ([\d\u00a0\u202f ,.]+) groupes?$/, (m, n) => `Duplicates between files · ${plural(n, 'group', 'groups')}`]);
RULES_EN.unshift([/^Kits · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Kits · ${n.trim()}`]);
RULES_EN.unshift([/^Fichiers inconnus · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Unknown files · ${n.trim()}`]);
RULES_EN.unshift([/^([\d\u00a0\u202f ,.]+) copies? de (.+)$/, (m, n, name) => `${plural(n, 'copy', 'copies')} of ${name}`]);
RULES_EN.unshift([/^([\d\u00a0\u202f ,.]+) \/ ([\d\u00a0\u202f ,.]+) pièces?$/, (m, a, b) => `${a.trim()} / ${plural(b, 'item', 'items')}`]);
RULES_EN.unshift([/^([\d\u00a0\u202f ,.]+) noms? de fichiers? importés?\.$/, (m, n) => `${plural(n, 'file name', 'file names')} imported.`]);
RULES_ES.unshift([/^([\d\u00a0\u202f ,.]+) fichiers?, ([\d\u00a0\u202f ,.]+) reconnus?, ([\d\u00a0\u202f ,.]+) inconnus?$/, (m, a, b, c) => `${plural(a, 'archivo', 'archivos')}, ${plural(b, 'reconocido', 'reconocidos')}, ${plural(c, 'desconocido', 'desconocidos')}`]);
RULES_ES.unshift([/^Possédés · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Poseídas · ${plural(n, 'ficha del catálogo', 'fichas del catálogo')}`]);
RULES_ES.unshift([/^Manquants · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Faltan · ${plural(n, 'ficha del catálogo', 'fichas del catálogo')}`]);
RULES_ES.unshift([/^Doublons entre fichiers · ([\d\u00a0\u202f ,.]+) groupes?$/, (m, n) => `Duplicados entre archivos · ${plural(n, 'grupo', 'grupos')}`]);
RULES_ES.unshift([/^Kits · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Kits · ${n.trim()}`]);
RULES_ES.unshift([/^Fichiers inconnus · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Archivos desconocidos · ${n.trim()}`]);
RULES_ES.unshift([/^([\d\u00a0\u202f ,.]+) copies? de (.+)$/, (m, n, name) => `${plural(n, 'copia', 'copias')} de ${name}`]);
RULES_ES.unshift([/^([\d\u00a0\u202f ,.]+) \/ ([\d\u00a0\u202f ,.]+) pièces?$/, (m, a, b) => `${a.trim()} / ${plural(b, 'pieza', 'piezas')}`]);
RULES_ES.unshift([/^([\d\u00a0\u202f ,.]+) noms? de fichiers? importés?\.$/, (m, n) => `${plural(n, 'nombre de archivo importado', 'nombres de archivo importados')}.`]);
RULES_KO.unshift([/^([\d\u00a0\u202f ,.]+) fichiers?, ([\d\u00a0\u202f ,.]+) reconnus?, ([\d\u00a0\u202f ,.]+) inconnus?$/, (m, a, b, c) => `${a.trim()}개 파일, ${b.trim()}개 인식됨, ${c.trim()}개 알 수 없음`]);
RULES_KO.unshift([/^Possédés · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `보유 · 카탈로그 항목 ${n.trim()}개`]);
RULES_KO.unshift([/^Manquants · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `미보유 · 카탈로그 항목 ${n.trim()}개`]);
RULES_KO.unshift([/^Doublons entre fichiers · ([\d\u00a0\u202f ,.]+) groupes?$/, (m, n) => `파일 간 중복 · ${n.trim()}개 그룹`]);
RULES_KO.unshift([/^Kits · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `키트 · ${n.trim()}`]);
RULES_KO.unshift([/^Fichiers inconnus · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `알 수 없는 파일 · ${n.trim()}`]);
RULES_KO.unshift([/^([\d\u00a0\u202f ,.]+) copies? de (.+)$/, (m, n, name) => `${name} 복사본 ${n.trim()}개`]);
RULES_KO.unshift([/^([\d\u00a0\u202f ,.]+) \/ ([\d\u00a0\u202f ,.]+) pièces?$/, (m, a, b) => `${a.trim()} / ${b.trim()}개 아이템`]);
RULES_KO.unshift([/^([\d\u00a0\u202f ,.]+) noms? de fichiers? importés?\.$/, (m, n) => `파일 이름 ${n.trim()}개를 가져왔습니다.`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) fichiers?, ([\d\u00a0\u202f ,.]+) reconnus?, ([\d\u00a0\u202f ,.]+) inconnus?$/, (m, a, b, c) => `${a.trim()} ${ruPlural3(a, 'файл', 'файла', 'файлов')}, ${b.trim()} распознано, ${c.trim()} неизвестно`]);
RULES_RU.unshift([/^Possédés · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Есть · ${n.trim()} ${ruPlural3(n, 'карточка каталога', 'карточки каталога', 'карточек каталога')}`]);
RULES_RU.unshift([/^Manquants · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `Нет · ${n.trim()} ${ruPlural3(n, 'карточка каталога', 'карточки каталога', 'карточек каталога')}`]);
RULES_RU.unshift([/^Doublons entre fichiers · ([\d\u00a0\u202f ,.]+) groupes?$/, (m, n) => `Дубликаты между файлами · ${n.trim()} ${ruPlural3(n, 'группа', 'группы', 'групп')}`]);
RULES_RU.unshift([/^Kits · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Наборы · ${n.trim()}`]);
RULES_RU.unshift([/^Fichiers inconnus · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `Неизвестные файлы · ${n.trim()}`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) copies? de (.+)$/, (m, n, name) => `${n.trim()} ${ruPlural3(n, 'копия', 'копии', 'копий')} ${name}`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) \/ ([\d\u00a0\u202f ,.]+) pièces?$/, (m, a, b) => `${a.trim()} / ${b.trim()} ${ruPlural3(b, 'вещь', 'вещи', 'вещей')}`]);
RULES_RU.unshift([/^([\d\u00a0\u202f ,.]+) noms? de fichiers? importés?\.$/, (m, n) => `Импортировано имён файлов: ${n.trim()}.`]);
RULES_ZH.unshift([/^([\d\u00a0\u202f ,.]+) fichiers?, ([\d\u00a0\u202f ,.]+) reconnus?, ([\d\u00a0\u202f ,.]+) inconnus?$/, (m, a, b, c) => `${a.trim()} 个文件，${b.trim()} 个已识别，${c.trim()} 个未知`]);
RULES_ZH.unshift([/^Possédés · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `已拥有 · ${n.trim()} 个目录条目`]);
RULES_ZH.unshift([/^Manquants · ([\d\u00a0\u202f ,.]+) fiches? catalogue$/, (m, n) => `缺少 · ${n.trim()} 个目录条目`]);
RULES_ZH.unshift([/^Doublons entre fichiers · ([\d\u00a0\u202f ,.]+) groupes?$/, (m, n) => `文件间重复 · ${n.trim()} 组`]);
RULES_ZH.unshift([/^Kits · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `套装 · ${n.trim()}`]);
RULES_ZH.unshift([/^Fichiers inconnus · ([\d\u00a0\u202f ,.]+)$/, (m, n) => `未知文件 · ${n.trim()}`]);
RULES_ZH.unshift([/^([\d\u00a0\u202f ,.]+) copies? de (.+)$/, (m, n, name) => `${name} 的 ${n.trim()} 个副本`]);
RULES_ZH.unshift([/^([\d\u00a0\u202f ,.]+) \/ ([\d\u00a0\u202f ,.]+) pièces?$/, (m, a, b) => `${a.trim()} / ${b.trim()} 件单品`]);
RULES_ZH.unshift([/^([\d\u00a0\u202f ,.]+) noms? de fichiers? importés?\.$/, (m, n) => `已导入 ${n.trim()} 个文件名。`]);
RULES_EN.unshift(
  [/^([\d]+) notes? sur cette page$/, (m, n) => `${n} note${n === '1' ? '' : 's'} on this page`],
  [/^Supprimer la note (\d+)$/, (m, n) => `Delete note ${n}`],
  [/^Zone entourée : (.+)$/, (m, where) => `Circled area: ${where}`],
  [/^Pointe : (.+)$/, (m, where) => `Pointer: ${where}`],
  [/^Début du repère choisi\. Déplace le point puis appuie sur Entrée\.$/, () => 'Marker start selected. Move the point and press Enter.'],
);
RULES_ES.unshift(
  [/^([\d]+) notes? sur cette page$/, (m, n) => `${n} nota${n === '1' ? '' : 's'} en esta página`],
  [/^Supprimer la note (\d+)$/, (m, n) => `Eliminar la nota ${n}`],
  [/^Zone entourée : (.+)$/, (m, where) => `Zona rodeada: ${where}`],
  [/^Pointe : (.+)$/, (m, where) => `Señalado: ${where}`],
  [/^Début du repère choisi\. Déplace le point puis appuie sur Entrée\.$/, () => 'Inicio marcado. Mueve el punto y pulsa Intro.'],
);
RULES_KO.unshift(
  [/^([\d]+) notes? sur cette page$/, (m, n) => `이 페이지의 메모 ${n}개`],
  [/^Supprimer la note (\d+)$/, (m, n) => `메모 ${n} 삭제`],
  [/^Zone entourée : (.+)$/, (m, where) => `둘러 표시한 영역: ${where}`],
  [/^Pointe : (.+)$/, (m, where) => `가리킨 위치: ${where}`],
  [/^Début du repère choisi\. Déplace le point puis appuie sur Entrée\.$/, () => '시작점을 정했습니다. 점을 움직이고 Enter를 누르세요.'],
);
RULES_RU.unshift(
  [/^([\d]+) notes? sur cette page$/, (m, n) => `Заметок на странице: ${n}`],
  [/^Supprimer la note (\d+)$/, (m, n) => `Удалить заметку ${n}`],
  [/^Zone entourée : (.+)$/, (m, where) => `Обведённая область: ${where}`],
  [/^Pointe : (.+)$/, (m, where) => `Указатель: ${where}`],
  [/^Début du repère choisi\. Déplace le point puis appuie sur Entrée\.$/, () => 'Начало метки выбрано. Переместите точку и нажмите Enter.'],
);
RULES_ZH.unshift(
  [/^([\d]+) notes? sur cette page$/, (m, n) => `此页面备注：${n} 条`],
  [/^Supprimer la note (\d+)$/, (m, n) => `删除备注 ${n}`],
  [/^Zone entourée : (.+)$/, (m, where) => `圈选区域：${where}`],
  [/^Pointe : (.+)$/, (m, where) => `指向位置：${where}`],
  [/^Début du repère choisi\. Déplace le point puis appuie sur Entrée\.$/, () => '已选择标记起点。移动光标并按 Enter。'],
);const RULES_BY_LANG = { en: RULES_EN, es: RULES_ES, ko: RULES_KO, ru: RULES_RU, zh: RULES_ZH };

const normalize = (text) => String(text).replace(/\s+/g, ' ').trim();

/* Renvoie la traduction anglaise, ou null si le texte n’est pas connu. */
export function translate(text, target = lang) {
  const t = String(target || '').toLowerCase();
  if (t === 'fr' || !DICTS[t]) return null;
  const dict = DICTS[t];
  const rules = (typeof RULES_BY_LANG !== 'undefined' && RULES_BY_LANG[t]) || [];
  const core = normalize(text);
  if (!core) return null;
  if (Object.prototype.hasOwnProperty.call(dict, core)) return dict[core];
  for (const [re, out] of rules) {
    if (!re.test(core)) continue;
    const res = core.replace(re, out);
    if (typeof res === 'string' && res !== core) return res;
  }
  return null;
}

function skipped(el) {
  return !!(el && el.closest && el.closest(SKIP));
}

/* Traduction (en anglais) des textes courts. */
function localizeText(node) {
  const raw = node.nodeValue;
  let out = raw;
  if (lang !== 'fr' && !skipped(node.parentElement)) {
    const of = lang === 'ru' && node.parentElement?.previousElementSibling?.dataset?.count;
    const counted = of ? translate(`${of} ${raw.trim()}`) : null;
    const tr = counted ? counted.slice(counted.indexOf(' ') + 1) : translate(raw);
    if (tr != null) {
      const m = raw.match(/^(\s*)[\s\S]*?(\s*)$/);
      out = (m?.[1] || '') + tr + (m?.[2] || '');
    }
  }
  if (raw !== out) node.nodeValue = out;
}

function localizeAttr(el, name) {
  if (lang === 'fr' || !el.getAttribute || skipped(el.tagName === 'TEXTAREA' ? el.parentElement : el)) return;
  const value = el.getAttribute(name);
  const out = translate(value);
  if (out != null && out !== value) el.setAttribute(name, out);
}

function localizeNode(node) {
  if (node.nodeType === 1) localize(node);
  else if (node.nodeType === 3) localizeText(node);
}

export function localize(root = document) {
  if (lang === 'fr' || !root) return;
  if (root.nodeType === 3) { localizeNode(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9) return;
  if (root.nodeType === 1) {
    if (skipped(root)) return;
    for (const name of ATTRS) if (root.hasAttribute?.(name)) localizeAttr(root, name);
  }
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) localizeText(node);
  for (const el of root.querySelectorAll('[placeholder], [aria-label], [title], [alt]')) {
    for (const name of ATTRS) if (el.hasAttribute(name)) localizeAttr(el, name);
  }
}

function languageUi(win) {
  const doc = win.document;
  doc.documentElement.lang = lang;
  const options = [
    ['fr', 'Français'],
    ['en', 'English'],
    ['ko', '한국어'],
    ['ru', 'Русский'],
    ['zh', '中文'],
    ['es', 'Español'],
  ];
  const fill = (select) => {
    if (select.options.length !== options.length) {
      select.replaceChildren(...options.map(([value, label]) => {
        const option = doc.createElement('option');
        option.value = value;
        option.textContent = label;
        return option;
      }));
    }
    select.value = lang;
  };
  const selects = doc.querySelectorAll('#langSelect, [data-lang-select]');
  for (const select of selects) fill(select);
  if (!selects.length && !doc.addEventListener) return;
  doc.addEventListener('change', (event) => {
    const select = event.target?.closest?.('#langSelect, [data-lang-select]');
    if (!select) return;
    try { win.localStorage.setItem(STORAGE_KEY, select.value); } catch { /* navigation privée */ }
    win.location.reload();
  });
}

/* Démarre la traduction : langue du navigateur, choix enregistré ou ?lang=xx. */
export function startI18n(win = globalThis) {
  const nav = win.navigator || {};
  const query = new URLSearchParams(win.location?.search || '').get('lang');
  let stored = '';
  try { stored = win.localStorage?.getItem(STORAGE_KEY) || ''; } catch { /* navigation privée */ }
  // On garde la langue principale (« fr-FR » → « fr ») : le dictionnaire et le pluriel en ont besoin.
  const primary = (code) => String(code || '').toLowerCase().split('-')[0];
  const chosen = isSupported(query) ? primary(query) : isSupported(stored) ? primary(stored)
    : detectLanguage(nav.languages && nav.languages.length ? [...nav.languages] : [nav.language || '']);
  lang = chosen;
  if (!win.document) return lang;
  languageUi(win);
  // Le guetteur sert dans les deux langues : traduction en anglais, règle typographique toujours.
  if (lang === 'fr') return lang;
  localize(win.document);
  const observer = new win.MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') localizeNode(record.target);
      else if (record.type === 'attributes') localizeAttr(record.target, record.attributeName);
      else for (const node of record.addedNodes) localizeNode(node);
    }
  });
  observer.observe(win.document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS,
  });
  return lang;
}
