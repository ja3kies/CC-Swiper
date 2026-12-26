# CC Vault — DESIGN.md
Version 2.0 · Product direction · Windows desktop / Tauri · Interface française

## 1. Product world

**Editorial CC boutique meets local creator library.** CC Vault doit ressembler à un lieu où l'on découvre des créations Sims 4 avec plaisir, puis où l'on peut les retrouver, les collectionner et les gérer avec précision.

Le catalogue est image-led et éditorial ; la bibliothèque locale est plus dense, organisée et opérationnelle. Le même item relie les deux : sa source, son créateur, ses aperçus, ses fichiers et son état local doivent rester cohérents.

Le produit est chaleureux et expressif, jamais enfantin. Il évoque l'univers Sims par un système chromatique et quelques détails de marque, sans reproduire l'identité visuelle d'EA, d'un site tiers ou d'un gestionnaire existant.

## 2. Palette and roles

| Token | Hex | Role |
|---|---|---|
| Background | #F7F5F0 | Fond général ivoire |
| Surface | #FFFEFC | Panneaux et surfaces principales |
| Ink | #25251F | Texte principal |
| Muted | #77776D | Texte secondaire |
| Border | #E8E4DA | Séparateurs et limites |
| Plumbob | #4D8A35 | Action primaire / identité |
| Plumbob deep | #356A27 | Hover et emphase |
| Plumbob wash | #EAF3E4 | Sélection / fond positif |
| Pink | #E98AA9 | Accent expressif / favoris |
| Pink wash | #FBEAF0 | Fond d'accent |
| Lime | #D5ED83 | Détail graphique rare |
| Blue | #3C83C7 | Information / catégorie si nécessaire |
| Purple | #8A68B7 | Catégorie / source si nécessaire |
| Orange | #D98542 | Avertissement non critique |
| Danger | #B4233A | Suppression / erreur |
| Success | #1D6A4D | Opération confirmée |

Ne pas appliquer toutes les couleurs simultanément. Les couleurs de statut restent sémantiques ; les accents de marque ne doivent jamais masquer les erreurs. Contraste WCAG 2.2 AA : 4.5:1 texte normal, 3:1 grand texte et composants graphiques. Une information ne doit jamais être portée uniquement par la couleur.

## 3. Typography

- UI : DM Sans, fallback system sans.
- Display : Playfair Display, fallback Georgia ; usage éditorial limité aux titres de collection.
- Technical metadata : DM Mono, fallback monospace pour hashes, IDs DBPF, extensions et chemins.
- Les textes d'interface doivent rester lisibles ; aucune information indispensable sous 11px.
- Les titres de cartes ne doivent pas être tronqués si cela empêche de distinguer deux contenus.

## 4. Layout grammar

- **Discover:** grille éditoriale, grandes images, rangées de collections, créateurs mis en avant, filtres visibles et résultats denses mais respirants.
- **My Vault:** bibliothèque visuelle personnalisable, collections, favoris et historique.
- **My Mods:** vue opérationnelle plus dense, filtres, chemins, états, sélection multiple et actions contextuelles.
- **Item detail:** aperçu principal, titre/créateur, provenance, tags, fichiers liés, état local et actions source.
- **Studio:** espace d'outils spécialisé ; Recolor Studio conserve son flux de recoloration.
- **Connections:** état de chaque service, permissions et dernière synchronisation.

Ne pas forcer une grille de cartes identique à tous les espaces. Le layout découle de la tâche.

## 5. Component principles

- CC preview : image dominante, ratio cohérent, fallback utile, crédit/provenance disponible.
- Metadata : catégories, style, source et état en libellés courts.
- Tag : interactif uniquement s'il applique réellement un filtre.
- Creator identity : séparer créateur original, catalogue de découverte et hébergeur.
- File list : format, taille, état local et chemin exact lorsqu'il est disponible.
- Bulk actions : barre contextuelle affichée uniquement après sélection.
- Destructive actions : distinctes, explicites, jamais confondues avec désactiver.
- Search/filter : filtres combinables, état actif visible, reset accessible.
- Dialogs : confirmation uniquement pour les opérations à risque ; éviter les confirmations superflues.

## 6. Interaction and motion

- Réponse immédiate à chaque action, sans succès annoncé avant la fin réelle.
- Conserver le contexte de recherche, filtres et scroll lors de l'ouverture/fermeture d'une fiche.
- Les opérations longues affichent progression, annulation si possible et résultat final.
- Les opérations de fichiers sont réversibles lorsque possible.
- Transitions de 150–200 ms ; pas d'animation décorative persistante.
- Respecter `prefers-reduced-motion`.

## 7. Accessibility

WCAG 2.2 AA ; HTML sémantique ; contrôles nommés ; focus visible ; navigation clavier ; ordre logique ; états annoncés ; zoom 200 % ; tailles de cible adaptées ; contraste vérifié ; pas d'information reposant uniquement sur la couleur.

## 8. Trust, provenance and local-first

- Les données locales restent sur l'appareil par défaut.
- Toute image distante porte une provenance et un crédit lorsqu'ils sont requis.
- Toute donnée inconnue reste inconnue ; ne pas inventer créateur, style, taille, compatibilité ou statut.
- Les actions de fichiers passent par des commandes Rust étroites et typées.
- Les packages et archives sont non fiables ; valider avant lecture ou extraction.
- Ne jamais modifier le fichier source en place.
- Les intégrations réseau utilisent des adaptateurs isolés, des permissions explicites et des API officielles lorsque disponibles.

## 9. Do / Don't

**Do:** images de CC au premier plan ; boutique éditoriale pour découvrir ; vue dense pour gérer ; créateurs et sources clairement attribués ; statuts réels ; sauvegarde et actions réversibles.

**Don't:** dashboard SaaS générique ; copie de SnootySims ; faux contenus ou compteurs ; badges pour toutes les métadonnées ; scraping de contournement ; actions de suppression implicites ; fausses intégrations ; boutons sans action.

## 10. Agent instruction

Lire ce document et `docs/CC-VAULT-PRODUCT-BRIEF.md` avant tout travail UI. Le produit est CC Vault ; Recolor Studio est un module existant à préserver. Toute nouvelle interaction doit être fonctionnelle, accessible et testée. Les choix visuels doivent découler du rôle de l'écran et rester cohérents avec cette grammaire.
