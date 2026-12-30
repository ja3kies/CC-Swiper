# Aperçus Tumblr — spec et audit des profils

Ce document rassemble la spec de repli et l’audit des profils Tumblr (28/12/2026). Il remplace `docs/SPEC-APERCUS-TUMBLR.md` et `docs/OOBEGA-TUMBLR-AUDIT.md`.

## Spec : aperçu de repli depuis le Tumblr du créateur

**Quand** : au build (GitHub Actions), jamais dans le navigateur.
**Entrée** : fiches sans `previewUrl` dont un lien `creator-profile` est un blog Tumblr.
**Traitement** : lire les posts originaux du blog (pas les reblogs), si `robots.txt` l’autorise ; chercher le nom du CC en mots entiers dans titre, slug et tags.
**Sortie** : première image du post → `previewUrl`, crédit, lien `preview-source`, entrée dans `preview-index.ndjson`.
**Sécurité** : aucun aperçu existant remplacé ; aucune correspondance, aucune image ; résultat proposé en PR, jamais poussé sur `main`.

## Audit des profils Tumblr des créateurs — 28/12/2026

**Date de l'audit :** 28 décembre 2026  
**Catalogue examiné :** 5 084 fiches, 137 noms de créateurs distincts.

### Résultat

- **81 créateurs** disposent maintenant d'au moins un lien Tumblr dans le catalogue.
- **56 créateurs** n'ont pas encore de Tumblr vérifié dans cette passe de recherche. Cela ne signifie pas qu'ils n'en possèdent pas : certains pseudonymes sont ambigus, les pages peuvent être privées/supprimées, ou les moteurs ne remontent pas leur profil.
- Les liens ont été centralisés dans `scripts/creator-profiles.json` et propagés dans les entrées `assets/catalogue-*.ndjson`.

### Créateurs avec Tumblr trouvé ou déjà renseigné

- **148DAZED** — https://148dazed.tumblr.com/
- **adrienpastel** — https://its-adrienpastel.tumblr.com/
- **AggressiveKitty** — https://aggressivekitty.tumblr.com/
- **AH00B** — https://aharris00britney.tumblr.com/
- **AlisaSour** — https://alisasour.tumblr.com/
- **ALRII** — https://cafe-alerii.tumblr.com/
- **Andirz** — https://andirz-mods.tumblr.com/
- **arethabee** — https://arethabee.tumblr.com/
- **AZHARMOONN X SENSASIMS** — https://azharmoonn.tumblr.com/
- **Belaloallure** — https://belaloallure3.tumblr.com/
- **bloodmoon** — https://bloodmooncc.tumblr.com/
- **butterflytrait** — https://buttterflytrait.tumblr.com/
- **CAMUFLAJE** — https://camuflajesims.tumblr.com/
- **CeceSimsXO** — https://cecesimsxo.tumblr.com/
- **CHARONLEE** — https://charonlee.tumblr.com/
- **cosimetic** — https://cosimetic.tumblr.com/
- **crypticsim** — https://crypticsim.tumblr.com/
- **dem0nyo** — https://dem0nyo.tumblr.com/
- **dogsill** — https://dogsill.tumblr.com/
- **DONOTDOUBT** — https://donotdoubt.tumblr.com/
- **FenixFox** — https://fenixfoxsims.tumblr.com/
- **FenixFoxSims** — https://fenixfoxsims.tumblr.com/
- **Frxsk0** — https://frxsk0.tumblr.com/
- **FRZRBUNNY** — https://frzrbunny.tumblr.com/
- **GegeSims** — https://gegesimmer.tumblr.com/
- **Gorilla Gorilla Gorilla** — https://gorillax3-cc.tumblr.com/
- **greenllamas** — https://greenllamas.tumblr.com/
- **HARDSWAE** — https://hardswae.tumblr.com/
- **heartquake ♡** — https://heartquakie.tumblr.com/
- **helgatisha** — https://helgatisha.tumblr.com/
- **Hongzo** — https://hongz0.tumblr.com/
- **imvikai** — https://imvikai.tumblr.com/
- **Jius** — https://jius-sims.tumblr.com/
- **JNY** — https://jny-sims.tumblr.com/
- **jo_se_oh** — https://joshseoh.tumblr.com/
- **JOSH JO_SE_OH** — https://joshseoh.tumblr.com/
- **Khadijah551** — https://khadijah551.tumblr.com/
- **khlia** — https://khliaart.tumblr.com/
- **kyrzwrld** — https://kyrzwrld.tumblr.com/
- **LightDeficient** — https://lightdeficient.tumblr.com/
- **LIZTHACREATOR** — https://lizthacreator.tumblr.com/
- **LVAN** — https://www.tumblr.com/sims4lvan
- **Madlen** — https://madlensims.tumblr.com/
- **magbay** — https://magbay.tumblr.com/
- **Mama-Llama** — https://mamallamamods.tumblr.com/
- **Maoni_cat** — https://maonii-cat.tumblr.com/
- **MoonstrucK** — https://moonstruck-3d.tumblr.com/
- **Nany Design** — https://nany-design.tumblr.com/
- **NervousKiki** — https://nervouskiki.tumblr.com/
- **NICKNAME** — https://nickname-sims4.tumblr.com/
- **Northern Siberia Winds** — https://northernsiberiawinds.tumblr.com/
- **oakiyo** — https://oakiyo.tumblr.com/
- **oito** — https://oito-cc.tumblr.com/
- **OPPA** — https://oppasims.tumblr.com/
- **PlatinumLuxeSims** — https://platinumluxesims.tumblr.com/
- **PolySphere** — https://polysphere57.tumblr.com/
- **RIMINGS** — https://rimings.tumblr.com/
- **scandisim** — https://scandisim.tumblr.com/
- **SEOULSOUL** — https://seoulsoul-sims.tumblr.com/
- **Simmerxo** — https://iamsimmerxo.tumblr.com/
- **sims3melancholic** — https://sims3melancholic.tumblr.com/
- **SIMSTEFANI** — https://simstefani.tumblr.com/
- **simsxen** — https://simsxen.tumblr.com/
- **SNOOTYSIMS** — https://officialsnootysims.tumblr.com/
- **Stamsim** — https://stamsim.tumblr.com/
- **SUNBERRY** — https://sunberry-sims4.tumblr.com/
- **TAUVE** — https://tauvesims.tumblr.com/
- **thatonegreenleaf** — https://thatonegreenleaf.tumblr.com/
- **THE_KUNSTWOLLEN** — https://thekunstwollen.tumblr.com/
- **THISISTHEM** — https://thisisthem.tumblr.com/
- **TINA-SIMS** — https://tina-sims.tumblr.com/
- **topanga999** — https://topanga999.tumblr.com/
- **Uh0htaj** — https://uh0htaj.tumblr.com/
- **vegantrait** — https://vegantrait.tumblr.com/
- **vellesa** — https://vellesa-vell.tumblr.com/
- **VYXEN** — https://theevyxen.tumblr.com/
- **WAEKEY** — https://waekey.tumblr.com/
- **WightSpider** — https://wightspider07.tumblr.com/
- **Wisteria** — https://theashleydevine.tumblr.com/
- **wotunciba** — https://wotunciba.tumblr.com/
- **XiaoFuuu** — https://xiaofuuu.tumblr.com/

### Créateurs sans Tumblr vérifié à ce stade

- 317wounds
- 77SUSHI
- alexaarr
- ALGU
- as
- ASOTA OFFICIAL
- AxA
- Baby Cakes
- BBSims
- BLACK
- BR
- BRO
- BYDIV_STUDIOS
- charon&roqiqi
- d r e a m g i r l
- D1
- dhream
- DOGANGJE SGLY 大侠周
- dreamlike
- EPY
- finistudio
- FOfo
- Gabymelove Sims
- Hezeh
- JJJ
- KAT
- kii
- Kijiko
- MagicHand
- MB
- michau
- MIRO
- MODCOxTHISISTHEM
- MURPHY
- natabear
- NOCTIS
- PacoSims
- PEACHYFAERIE
- pearlean
- poyo
- POYOPOYO
- RONA
- S
- SENSASIMS x AZHARMOONN
- SGLY大侠周DogangJe
- SIMSIBOY
- sls
- TAUE
- ValleyTulya
- VHSync
- WS
- Y
- YAKFARM
- 三宫六院大侠周
- 三宫六院大侠周DogangJe
- 大侠周DogangJe

### Règles de vérification et limites

- Priorité aux profils Tumblr directs, aux pages officielles de créateurs (TSR/Patreon/Linktree) qui citent explicitement Tumblr, et aux blogs Tumblr où le créateur publie lui-même du CC Sims 4.
- Les pseudonymes ambigus, homonymes et collaborations n'ont pas été reliés par simple ressemblance de nom.
- Les profils supprimés ou explicitement désactivés ne sont pas ajoutés comme profils actifs. Cas relevés pendant la recherche : Peachyfaerie a annoncé sa retraite et la suppression de ses comptes ; 317wounds semble avoir désactivé son Tumblr ; Magbay a annoncé l'inactivité de son ancien blog et le déplacement de ses publications.
- Les noms génériques (ex. « S », « KAT », « MB ») et les variantes linguistiques/collaboratives doivent être rapprochés d'un identifiant de créateur avant d'ajouter un compte.
- Cet inventaire est un état de recherche, pas une preuve d'absence. Une deuxième passe manuelle est nécessaire pour les 56 créateurs non confirmés.

### Références publiques consultées

- The Sims Resource — Camuflaje : https://www.thesimsresource.com/members/Camuflaje
- The Sims Resource — KatVerseCC : https://www.thesimsresource.com/members/KatVerseCC/
- CurseForge — LVAN : https://www.curseforge.com/sims4/create-a-sim/lvan-collection-1
- The Sims Resource — ALRII : https://www.thesimsresource.com/downloads/1439527
- Patreon — Do Not Doubt : https://www.patreon.com/cw/donotdoubt
- Tumlook — Hongzo : https://www.tumlook.com/hongz0
- Tumlook — FRZRBUNNY : https://www.tumlook.com/frzrbunny
- Tumlook — OITO : https://www.tumlook.com/oito-cc
- Tumlook — Scandisim : https://www.tumlook.com/scandisim
- Tumlook — thatonegreenleaf : https://www.tumlook.com/thatonegreenleaf
- Tumgik — vegantrait : https://www.tumgik.com/vegantrait
- Tumlook — SEOULSOUL : https://www.tumgik.com/seoulsoul-sims
- Tumlook — Josh / jo_se_oh : https://www.tumlook.com/joshseoh
- Tumlook — Khlia : https://www.tumlook.com/khliaart
- Tumgik — Wisteria : https://www.tumgik.com/simsofwisteria
- Tumgik — Frxsk0 : https://www.tumgik.com/frxsk0simsccfinds

### Fichiers modifiés

- `scripts/creator-profiles.json`
- `assets/catalogue-01.ndjson` à `assets/catalogue-06.ndjson`
- `assets/catalogue-manifest.json`


### Deuxième passe — vérification par correspondance de publications (28 décembre 2026)

La méthode a été renforcée : recherche du créateur sur le web, repérage de pages Tumblr candidates, examen des publications et comparaison des titres des CC avec le catalogue Oobega.

### Profils confirmés dans cette passe

- **Baby Cakes → https://thebbycakes.tumblr.com/**. Le Tumblr publie « Another Basic Nail Set », qui correspond exactement à l'entrée Oobega « Another Basic Nail Set ». La page Tumblr est identifiée comme un compte de créatrice Sims 4 et les publications portent la signature Baby Cakes. Références : https://www.tumgik.com/thebbycakes et https://www.curseforge.com/sims4/create-a-sim/baby-cakes-another-basic-nail-set.
- **BYDIV_STUDIOS → https://byxdiv.tumblr.com/**. Le blog BYDIV publie « DAISY SKIN » et « NAOMI SHARON SKIN », deux titres présents dans le catalogue. Le profil Patreon BYDIV confirme la même identité de créatrice. Références : https://www.tumgag.com/byxdiv et https://www.patreon.com/cw/bydiv.

Ces deux profils ont été ajoutés à scripts/creator-profiles.json puis propagés dans les fiches du catalogue qui portent le même nom de créateur.

### Candidats examinés mais non promus

- **Hezeh** : site officiel et Patreon retrouvés, mais aucune preuve de Tumblr officiel sur le site officiel consulté ; les blogs trouvés sont des comptes de retexture/CC finds ou des mentions du créateur. Pas d'ajout.
- **77SUSHI** : nombreuses fiches CurseForge et pages de publications, mais pas de Tumblr propre confirmé par correspondance de publications. Pas d'ajout.
- **MagicHand** : page TSR correspondant à « Jimena Eyebrows N117 », mais pas de Tumblr officiel retrouvé. Pas d'ajout.
- **POYOPOYO** : site officiel Wix avec une icône Tumblr, mais l'URL de destination n'a pas pu être extraite/confirmée. Des blogs de CC finds relaient ses créations ; ce n'est pas une preuve d'un compte officiel. Pas d'ajout.
- **317wounds** : des reblogs Tumblr mentionnent ce créateur, mais les éléments trouvés concernent des conversions Sims 2 et ne correspondent pas aux fiches piercing du catalogue. Pas d'ajout.
- **PEACHYFAERIE** : une ancienne présence Tumblr est documentée, mais des sources communautaires signalent la désactivation de ses comptes et son retrait de la création de CC. Ne pas enregistrer comme profil actif sans preuve nouvelle.

### Statut de couverture

Les 137 noms distincts du catalogue restent la population à examiner. La couverture actuelle est de 92 créateurs avec au moins un lien Tumblr dans le catalogue (45 sans correspondance encore confirmée). Cette deuxième passe ajoute deux correspondances documentées ; elle ne permet pas encore de conclure que les autres créateurs n'ont pas de Tumblr.


### Troisième passe — nouveaux profils recoupés (28 décembre 2026)

### Ajouts validés

- **77SUSHI → https://www.tumblr.com/sushi--77**. La page Patreon officielle de SUSHI77 nomme explicitement « Tumblr: @sushi--77 ». Le blog Tumblr agrégé affiche le nom SUSHI77, le lien Patreon `patreon.com/SUSHI77` et des publications originales de CC. Les fiches Oobega S240, S382 et S405 sont cohérentes avec la série de créations de ce compte. Sources : https://www.patreon.com/cw/SUSHI77 ; https://www.tumgag.com/sushi--77 ; https://www.curseforge.com/sims4/create-a-sim/sushi77-s240-sweet-layered-hairstyle-diagonal.
- **POYOPOYO → https://www.tumblr.com/poyopoyosim**. Le Patreon officiel de Poyo annonce explicitement un lien « TUMBLR ». Les publications originales signées `poyopoyosim` sur Tumblr incluent « SKYE HAIR » et « SATIN EYES | EYES N21 », qui correspondent aux titres et contenus de la base Oobega. L'identité est aussi reliée au Patreon officiel `poyopoyosim`. Sources : https://www.patreon.com/cw/poyopoyosim ; https://www.tumlook.com/tag/sims%204%20cc ; https://www.curseforge.com/sims4/create-a-sim/skye-hair-36-swatches.

Les deux URL ont été ajoutées à scripts/creator-profiles.json puis propagées dans les fiches catalogue correspondantes.

### Recherches qui n'ont pas encore permis une validation

- **Hezeh** : CurseForge confirme qu'un Tumblr existe et renvoie vers un lien « Tumblr », mais le lien cible n'a pas été résolu dans cette passe. Le site officiel actuel ne liste que Patreon, Instagram et Pinterest. Ne pas deviner l'URL.
- **MagicHand** : le compte `magichandcc` est confirmé sur TSR/Patreon et les publications Tumblr trouvées sont des reblogs par des comptes de CC finds ou des spots éditoriaux TSR, pas une preuve d'un blog personnel du créateur.
- **ASOTA OFFICIAL** : Patreon et SimsFinds confirment l'identité, mais aucune publication Tumblr attribuable au compte officiel n'a été validée.
- **317wounds** : des publications de reblogs mentionnent ses conversions et ses créations, mais pas de blog officiel correspondant au compte créateur n'a été confirmé.



### Mise à jour du décompte après la troisième passe

Le recalcul des six fichiers NDJSON donne **5 084 fiches**, **137 noms distincts de créateurs**, **92 créateurs avec au moins un Tumblr**, **45 créateurs restant à examiner** et **1 634 occurrences de liens Tumblr** dans les fiches. Les occurrences sont supérieures au nombre de profils car un même Tumblr est répété sur chaque CC du créateur.
