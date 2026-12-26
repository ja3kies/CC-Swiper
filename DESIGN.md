# CC-Swiper — DESIGN.md
Version 1.0 · Recolor Studio · Desktop Windows / Tauri · Interface française

## 1. Visual theme & atmosphere
**Creator boutique meets precision studio.** Une interface chaleureuse inspirée de l'écosystème créateur Sims 4, mais structurée comme un outil professionnel. Papier ivoire, vert plumbob, rose doux, typographie éditoriale et données techniques monospace. Le produit doit sembler accueillant sans devenir enfantin, précis sans devenir froid. Priorité à la tâche : ouvrir un package, inspecter ses swatches, choisir une couleur, exporter une copie.
Principes : local-first explicite, hiérarchie visuelle forte, densité modérée, surfaces calmes, aucune décoration qui gêne l'édition. Ce document adopte la profondeur de description et les sections de la collection VoltAgent Awesome DESIGN.md et le format DESIGN.md de Google Stitch; il définit une identité originale CC-Swiper et ne reproduit pas une marque tierce.

## 2. Color palette & roles
| Token | Hex | Rôle |
|---|---|---|
| Background | #F7F5F0 | Fond ivoire |
| Surface | #FFFEFC | Panneaux et cartes |
| Ink | #25251F | Texte principal |
| Muted | #77776D | Texte secondaire |
| Border | #E8E4DA | Séparateurs |
| Plumbob | #4D8A35 | Action primaire / identité |
| Plumbob deep | #356A27 | Hover |
| Plumbob wash | #EAF3E4 | Sélection / fond positif |
| Pink | #E98AA9 | Accent décoratif |
| Pink wash | #FBEAF0 | Accent secondaire |
| Lime | #D5ED83 | Détail graphique uniquement |

Règles : vert = action primaire; rose = accent, jamais action destructive ou primaire; lime ne porte jamais de texte fin; couleurs de swatches proviennent des données. Erreur = rouge sémantique; succès = vert foncé. Contraste WCAG 2.2 AA : 4.5:1 texte normal, 3:1 grand texte et composants graphiques. Ne jamais coder une information uniquement par couleur.

## 3. Typography
- UI : DM Sans, fallback system sans.
- Display : Playfair Display, fallback Georgia; usage rare pour les grands titres.
- Technique : DM Mono, fallback monospace pour hex, IDs, labels techniques.
| Role | Size | Weight |
|---|---:|---:|
| H1 | 42–66px | 700 |
| H2 | 22–28px | 600–700 |
| H3 | 15–20px | 600 |
| Body | 13–16px | 400–500 |
| Labels | 10–12px | 500 |
| Metadata | 9–11px | 400 |
Ne pas placer une information indispensable à l'action sous 11px. Les identifiants longs peuvent être tronqués visuellement, jamais perdus.

## 4. Component styling
### Primary button
Vert plumbob, texte blanc, rayon 10px, hauteur cible 44–48px. Hover vert profond. Focus 3px visible. Disabled clairement identifiable, aucune action fictive.
### Secondary button
Fond transparent, bordure neutre, texte secondaire. Même hauteur et même comportement clavier que le primaire.
### Import dropzone
Bordure pointillée neutre; hover/drop en vert doux. Utilisable au clavier avec Entrée/Espace. Valider le contenu DBPF dans Rust même si l'extension est .package.
### Swatch row
Bouton sémantique pleine largeur, pastille de couleur, nom humain, identifiant technique en seconde ligne. Sélection : fond vert pâle + bordure. Ne pas injecter les valeurs de fichier dans innerHTML.
### Color editor
Afficher sélection, couleur actuelle, valeur hex et origine détectée. Color picker et champ hex synchronisés. Validation stricte #RRGGBB. Reset restaure la couleur initiale détectée.
### Status
role=status + aria-live=polite. États obligatoires : idle, loading, success, error, empty, disabled. Ne pas annoncer le succès avant la fin de l'opération et de l'export.

## 5. Layout principles
Échelle d'espacement : 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px. Shell max 1240px; header 76px; panneaux padding 20–30px; grille de travail 0.85fr / 1.4fr. Basculer en une colonne sous 760px. Rayon 10–18px. Aucun scroll horizontal dans une fenêtre de 760px ou plus.

## 6. Depth & elevation
Fond plat ivoire avec halo décoratif extrêmement léger. Panneaux blancs ivoire, bordure 1px et ombre douce 0 12px 32px rgba(48,53,35,.07). Pas de glassmorphism lourd, néon, ombres multiples ou gradients saturés dans la zone de travail. Sélection par fond tonal et bordure, pas par ombre seule.

## 7. Iconography & motion
Plumbob géométrique = signature. Icônes simples et cohérentes. Aucun emoji comme seul libellé d'action. Transitions 150–200ms pour hover/focus uniquement. Respecter prefers-reduced-motion; aucune animation ne doit être nécessaire à la compréhension.

## 8. Responsive behavior
Desktop : liste de swatches à gauche, éditeur à droite. Fenêtre étroite : panneaux empilés, actions pleine largeur, navigation compacte. Contrôles tactiles visés à 40×40px minimum. Les identifiants longs sont tronqués avec accès à la valeur complète.

## 9. Accessibility
WCAG 2.2 AA. HTML sémantique; boutons pour actions, liens pour navigation. Tous les contrôles nommés; focus visible; ordre clavier logique; zone de dépôt clavier accessible; status annoncé aux lecteurs d'écran. Contraste vérifié. Les états ne reposent jamais sur la seule couleur. Tester zoom 200%, réduction des animations et fenêtre étroite.

## 10. Product trust & safety
Traitement local uniquement; pas d'upload, analytics ou télémétrie sans accord explicite. Le fichier source n'est jamais modifié; créer un nouveau package. Tout octet DBPF est non fiable : contrôler magic, index, offsets, tailles, compression et limites en Rust. Ne pas exposer d'accès filesystem générique au frontend. Ne pas injecter de nom de fichier ou donnée package comme HTML.

## 11. Do / Don't
**Do:** hiérarchie claire; couleur plumbob pour actions; états complets; sélection explicite; export séparé; erreurs compréhensibles.
**Don't:** liens Tumblr/Patreon génériques présentés comme profils créateurs; métadonnées inventées; TODO dans l'interface; boutons sans action; couleurs criardes; classe CSS sans correspondance DOM; modification destructive du fichier original.

## 12. Agent prompt
Lire ce fichier avant toute modification UI. Respecter palette, rôles, typographie, espacement, composants, états et accessibilité. Toute interaction nouvelle doit être réelle et testée. Prompt court : « Implémente cette interface dans l'identité CC-Swiper Recolor Studio selon DESIGN.md, sans dévier des tokens ni inventer d'interactions. »
