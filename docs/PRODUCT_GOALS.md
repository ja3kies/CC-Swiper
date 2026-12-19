# CC Swiper — Product Goals & Task List

## Product vision

Build an independent, mobile-first Sims 4 custom content (CC) manager. Users must be able to build, inspect, organize and maintain a CC library directly from Android, without keeping a computer running and without depending on S4MM.

The Android library is the app's primary source of truth. PC transfer is an optional delivery step for users who want to move selected content into their Sims 4 installation.

## Product principles

- **Local-first and offline-first:** core library management must work without an account, remote server or internet connection.
- **Mobile autonomy:** no always-on computer or desktop companion is required for browsing, importing, analyzing or organizing files stored on the phone.
- **No mandatory subscription:** essential library features remain available without a paid plan.
- **File safety:** preserve original files, make destructive actions explicit, and provide recovery where possible.
- **Transparent metadata:** distinguish verified information from inferred or unavailable metadata.
- **Scalable UX:** browsing and managing large libraries must remain fast and understandable.
- **Optional integrations:** online catalogs and PC transfer may extend the app but must not become requirements for local management.

## Big tasks

### 1. Research & competitive analysis

- [ ] Identify existing **mobile** Sims 4 CC managers on Android and iOS.
  - [ ] Search Google Play, Apple App Store, GitHub and reputable alternative app catalogs.
  - [ ] Include active, discontinued, archived and experimental projects.
  - [ ] Verify whether each app manages files locally or only acts as a companion to desktop software.
- [ ] Audit CC Swiper and CC Hub.
  - [ ] Document supported platforms, features, file access and desktop/server dependencies.
  - [ ] Separate advertised capabilities from capabilities confirmed in practice.
- [ ] Compare mobile competitors.
  - [ ] Library management, previews, metadata, downloads, collections, installation and backup.
  - [ ] Offline behavior, privacy, pricing and platform restrictions.
- [ ] Maintain a short competitive analysis with sources and the date each capability was checked.

### 2. Local library & file management

- [ ] Build a reliable local library explorer.
  - [ ] Browse folders and files using Android's Storage Access Framework.
  - [ ] Support user-selected folders and persist access permissions where Android allows it.
  - [ ] Provide search, sorting, filtering and multi-selection.
- [ ] Implement import.
  - [ ] Import individual files, folders and supported archives.
  - [ ] Support .package and .ts4script as primary Sims formats.
  - [ ] Support archive intake for .zip, .rar and .7z where a safe, compatible library is available.
  - [ ] Report unsupported, corrupt, incomplete and duplicate imports clearly.
- [ ] Implement file operations.
  - [ ] Rename, move, copy and delete.
  - [ ] Support batch operations with progress and per-file results.
  - [ ] Provide undo or recovery for operations where feasible.
- [ ] Preserve originals by default and never silently overwrite user files.

### 3. CC analysis & metadata

- [ ] Implement a defensive DBPF/Package analyzer.
  - [ ] Read and validate package headers and resource indexes.
  - [ ] Extract available resource metadata.
  - [ ] Detect thumbnails and generate cached previews.
  - [ ] Handle malformed, truncated and unusually large files safely.
- [ ] Classify content when evidence is sufficient.
  - [ ] CAS, Build/Buy, Mods, Overrides, Traits, Presets, Poses, Lots and other useful categories.
  - [ ] Keep unknown or mixed content in an explicit uncategorized state.
- [ ] Extract creator and source information only when present in reliable metadata.
- [ ] Detect library issues.
  - [ ] Exact duplicates using SHA-256.
  - [ ] Potential duplicates using names and metadata, clearly marked as candidates.
  - [ ] Resource conflicts where technically detectable.
  - [ ] Missing, corrupt or suspicious files.
- [ ] Explain the basis and confidence of automated classifications; never present guesses as facts.

### 4. Visual CC browser

- [ ] Create visual grid and list views with cached thumbnails.
- [ ] Provide a detail screen for each item.
  - [ ] Preview, filename, size, format, path, detected category and available metadata.
  - [ ] Show missing metadata instead of inventing it.
- [ ] Add practical filters.
  - [ ] Category, creator, file type, date added, favorites, tags and validation status.
- [ ] Add favorites, custom tags and user-defined collections.
- [ ] Add a swipe-based review flow.
  - [ ] Keep, skip, favorite, add to collection and undo.
  - [ ] Make swipe actions configurable and accessible through standard controls too.
- [ ] Keep browsing responsive on large libraries through pagination or incremental loading and thumbnail caching.

### 5. Downloads & installation preparation

- [ ] Support downloads from legitimate, permitted sources.
  - [ ] Integrate CurseForge where its API and terms allow.
  - [ ] Support direct downloads from sources that explicitly permit them.
  - [ ] Do not bypass access controls or download restrictions.
- [ ] Implement a download queue.
  - [ ] Progress, pause/resume where supported, cancellation and retry.
  - [ ] Handle network loss, storage exhaustion and failed responses.
- [ ] Prepare downloaded files.
  - [ ] Validate file type and archive contents.
  - [ ] Extract safely and prevent path traversal.
  - [ ] Detect duplicates before adding to the library.
  - [ ] Let users choose the destination collection or folder.
- [ ] Provide a clear export/transfer-ready state without implying that Android has installed content into a PC game.

### 6. Profiles & mod organization

- [ ] Create user-defined profiles for different saves, households or play styles.
- [ ] Let users associate collections and library items with profiles.
- [ ] Support profile-level enable/disable organization without silently moving or deleting originals.
- [ ] Compare profiles and identify differences.
- [ ] Back up and restore profile definitions.
- [ ] Keep organizational decisions separate from physical file operations unless the user explicitly requests a change.

### 7. PC transfer & optional synchronization

- [ ] Make the mobile library fully usable without a PC connection.
- [ ] Provide export packages.
  - [ ] Export selected files, collections or profiles.
  - [ ] Include a manifest with filenames, hashes and relevant metadata.
  - [ ] Preserve a predictable folder structure.
- [ ] Offer optional transfer methods when a PC is available.
  - [ ] Local Wi-Fi transfer with explicit pairing and authentication.
  - [ ] USB/manual export workflows where supported by Android.
  - [ ] Detect connection loss and resume or safely restart transfers.
- [ ] If a desktop companion is developed, make it optional.
  - [ ] Differential synchronization.
  - [ ] Conflict detection and confirmation before overwriting.
  - [ ] Transfer history and integrity verification.
- [ ] Clearly distinguish the phone's local library from the Sims 4 Mods folder on a computer. A powered-off or disconnected PC cannot receive file changes.

### 8. Backup, recovery & security

- [ ] Back up the local database, profiles, collections, tags and preferences.
- [ ] Restore backups with validation and clear conflict handling.
- [ ] Verify file integrity with hashes where appropriate.
- [ ] Protect archive extraction against path traversal, zip bombs and resource exhaustion.
- [ ] Apply file-size and processing limits to untrusted content.
- [ ] Never execute .ts4script files or other downloaded code inside the app.
- [ ] Request only the Android permissions needed for the action being performed.
- [ ] Keep user files private; do not upload library contents without explicit user action.
- [ ] Log important operations sufficiently to support recovery and troubleshooting.

### 9. UI/UX & design system

- [ ] Establish a distinctive, coherent visual identity for CC Swiper.
- [ ] Build with Kotlin, Jetpack Compose and Material 3, using a deliberate expressive visual direction rather than default component styling.
- [ ] Define navigation and screen responsibilities.
  - [ ] Home / Overview.
  - [ ] Discover (online sources, if enabled).
  - [ ] Library.
  - [ ] Collections.
  - [ ] Downloads.
  - [ ] Profiles.
  - [ ] Settings.
- [ ] Design complete loading, empty, permission-denied, offline, error and success states.
- [ ] Support light and dark themes.
- [ ] Provide accessible touch targets, semantics, contrast and text scaling.
- [ ] Use animations only when they clarify state or improve interaction.
- [ ] Optimize scrolling, thumbnail loading and large-library navigation.

### 10. Quality, testing & release

- [ ] Establish a test strategy before expanding feature scope.
  - [ ] Unit tests for domain logic and metadata parsing.
  - [ ] Tests for imports, archives, duplicates and install-status decisions.
  - [ ] Tests for backup/restore and interrupted operations.
  - [ ] Tests for Android storage permissions and persisted access.
  - [ ] UI tests for critical user journeys.
- [ ] Test realistic large libraries and low-storage conditions.
- [ ] Test malformed and adversarial files without crashing or corrupting the library.
- [ ] Track memory, CPU, storage and thumbnail-cache performance.
- [ ] Audit dependencies, licenses, privacy and source/API terms.
- [ ] Configure CI for builds, tests, lint and reproducible release artifacts.
- [ ] Validate release APKs on real Android devices before publishing.
- [ ] Keep release notes and known limitations accurate.

## Cross-cutting technical requirements

- Room is the local structured-data store; DataStore is for lightweight preferences.
- The local database is the source of truth for indexed library metadata, while the actual user files remain the source of truth for file contents.
- Index incrementally instead of rescanning the entire library after every change.
- Cache generated thumbnails and provide a way to rebuild the cache.
- Use background work for long-running imports, indexing, hashing and downloads; expose progress and cancellation where safe.
- Make long-running operations resilient to process death and device restarts.
- Keep domain logic independent from Compose UI and Android-specific file access where practical.
- Treat remote catalog data as untrusted input and validate it before use.

## Explicitly out of scope

- Running The Sims 4 on Android.
- Requiring a computer to remain powered on for mobile library management.
- Requiring S4MM for browsing, importing or organizing the phone's library.
- Requiring a self-hosted server.
- Requiring an account or subscription for essential local features.
- Modifying a disconnected PC's Mods folder.
- Silently modifying, replacing or deleting original user files.
- Automatically executing downloaded scripts or mods.

## Definition of done

A task is complete only when:

- The intended behavior is implemented, not merely represented in the UI.
- Loading, empty, success, failure and interruption states are handled.
- Data persists correctly across app restarts.
- Relevant automated tests pass without weakening existing assertions or test oracles.
- Existing functionality has been regression-checked.
- File operations preserve user data and report their actual outcome.
- The result has been validated on an Android device when device behavior is relevant.
- Documentation reflects the real implementation and its remaining limitations.

## Current architectural boundary

The app has two distinct environments:

1. **Android local library:** autonomous and available offline for importing, analyzing, previewing and organizing files stored on the device.
2. **PC Sims 4 installation:** separate from the phone. Content reaches it only through a deliberate transfer when the computer is available.

The product must never describe local organization on Android as direct installation into a PC game.
