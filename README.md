# CC Swiper

Native Android application for discovering and organizing The Sims 4 custom content.

The app is a single-module Android project written in Kotlin with Jetpack Compose
(Material 3). It is local-first: the catalogue and the user decisions are stored
in Room, preferences are stored with DataStore, and the app works offline.

The legacy Sling/Jkop prototype and Python companion services remain audit
references and are not part of the Android build.

## Features

- CC Sims 4 catalogue with cards, images (Coil), metadata and install status
  (installed / not installed / unknown).
- Swipe navigation: swiping right likes a CC, swiping left dislikes it.
- Likes, dislikes, favorites and basket are persisted locally (Room).
- Search, category filters and install-status filters.
- Import of `.package` (ZIP) and `.ts4script` files.
- CurseForge API integration through Retrofit/OkHttp (API key supplied by the
  user, transmitted only over HTTPS; it is never stored in the repository).
- Mod Manager connection on the local network (plain HTTP) with a connection
  test and basket push.
- Local install-status resolution.
- Loading, empty, error and offline states are rendered by the UI.

## Architecture

- `domain/model`: `CcItem`, `CcDecision`, `InstallStatus`.
- `data/local`: Room entities, DAO, database and the repository implementation.
- `data/remote`: CurseForge Retrofit service (Moshi for JSON) and mapping to domain.
- `data/modmanager`: local Mod Manager HTTP contract (OkHttp + Retrofit).
- `data/import`: `.package` (ZIP) and `.ts4script` parsers.
- `data/sync`: offline/idempotent catalogue synchronization.
- `data/install`: install status resolution.
- `ui`: Compose screens (Discover, Basket, Favorites, Settings), swipe gesture
  handling and shared state (`AppViewModel`).

## Build

Use Android Studio with JDK 17+ and the Android SDK, or run:

```bash
./gradlew :app:testDebugUnitTest :app:assembleDebug
```

The debug APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

## CI

GitHub Actions (`.github/workflows/android.yml`) runs the unit tests and
assembles the debug APK on pushes and pull requests.
