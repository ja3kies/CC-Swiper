# CC-Swiper Companion — TSR

Extension compagnon de CC-Swiper pour Chrome et Firefox. Elle relie les pages de créations de The Sims Resource à la boîte de réception locale de CC-Swiper.

## Parcours utilisateur

1. Lance CC-Swiper et active **Surveiller le presse-papiers** si tu veux détecter les URL copiées depuis n'importe quelle application (y compris la barre d'adresse).
2. Sur TSR, copie le lien d'une création, utilise le menu contextuel **Enregistrer dans CC-Swiper**, ou ouvre le popup et sélectionne **Ajouter cette création**.
3. La fiche est ajoutée à la boîte de réception avec son identifiant et, lorsque la page est disponible, son titre, son créateur, sa catégorie et sa miniature.
4. Depuis la boîte de réception CC-Swiper, clique sur **Télécharger dans CC-Swiper**. L'application ouvre la fiche TSR dans le navigateur avec une demande explicite de téléchargement.
5. L'extension demande un ticket à TSR, respecte le délai standard de 15 secondes utilisé par le downloader de référence, puis demande à TSR son URL de téléchargement.
6. Le navigateur télécharge le fichier. Quand le téléchargement est terminé, le host natif le copie dans `%APPDATA%\\CC-Swiper\\Downloads` et associe ce fichier à la fiche correspondante dans CC-Swiper.

## Références étudiées

- Xientraa, The Sims Resource Downloader (MIT): https://github.com/Xientraa/The-Sims-Resource-Downloader
- TSR Easy Download Button: https://greasyfork.org/en/scripts/452099-the-sims-resource-easy-download-button
- CreatorStudios0, The Sims Resource Downloader: https://github.com/creatorstudios0/The-Sims-Resource-Downloader

Le projet Xientraa est sous licence MIT. Cette extension réimplémente le parcours au niveau WebExtension et ne copie pas son code Python. Toute réutilisation future de code doit conserver les avis de licence requis.

## Build du host natif Windows

Depuis la racine du dépôt :

```powershell
cargo build --release --bin cc-swiper-native-host
```

Le binaire attendu est `target/release/cc-swiper-native-host.exe`.

### Chrome

1. Charge `extension/manifest.json` via `chrome://extensions` en mode développeur.
2. Copie l'identifiant affiché par Chrome.
3. En PowerShell :

```powershell
.\extension\install-native-host.ps1 -ExePath .\target\release\cc-swiper-native-host.exe -ChromeExtensionId "IDENTIFIANT_CHROME"
```

4. Redémarre Chrome.

### Firefox

Firefox utilise un manifeste MV3 adapté à son modèle d'arrière-plan.

1. Copie `extension/manifest.firefox.json` vers `extension/manifest.json` (garde une copie du manifeste Chrome).
2. Charge le dossier temporairement via `about:debugging#/runtime/this-firefox`.
3. Le script d'installation enregistre aussi le host Firefox avec l'identifiant Gecko `cc-swiper-companion@example.org`.
4. Redémarre Firefox.

Documentation Native Messaging :
- Chrome: https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging
- Firefox: https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions/Native_messaging

## Téléchargement et limites d'accès

Le téléchargement est déclenché par une action explicite de l'utilisateur. L'extension utilise la session normale du navigateur sur TSR et le flux de ticket du site, puis respecte le délai de 15 secondes. Elle ne contourne pas les CAPTCHA, la connexion, les contenus VIP, les paywalls ou les refus d'accès. Si TSR ne fournit pas de ticket ou refuse la requête, l'utilisateur doit terminer le parcours officiel dans le navigateur.

Les téléchargements sont initiés par le navigateur, puis copiés dans le dossier géré par CC-Swiper `%APPDATA%\\CC-Swiper\\Downloads`. Le fichier est donc présent localement dans l'application et lié à sa fiche catalogue. Le déplacement final vers le dossier Mods et l'extraction sécurisée des archives restent une étape d'import distincte.

## Permissions demandées

- `contextMenus`: entrée de menu sur TSR.
- `nativeMessaging`: communication locale avec CC-Swiper.
- `downloads`: association des téléchargements terminés.
- `activeTab`: accès à l'onglet courant après action de l'utilisateur.
- Accès à `thesimsresource.com`: lecture des métadonnées et interaction avec le flux de téléchargement du site.

L'extension ne collecte pas l'historique de navigation global et ne transmet pas les données à un serveur tiers.
