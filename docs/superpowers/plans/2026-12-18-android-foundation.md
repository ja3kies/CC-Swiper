# CC Swiper Android Foundation Implementation Plan

> **For agentic workers:** Execute task-by-task. Keep each change independently reviewable.

**Goal:** Replace the broken prototype with a buildable native Android foundation that persists CC catalogue entries and user decisions locally.

**Architecture:** Start from Google's official HelloAndroid Compose starter, then replace its sample identity and UI. Keep the first release as a single Android app module with Compose presentation and a Room-backed local data source; defer remote integrations until their contracts are audited.

**Tech Stack:** Kotlin 2.5.0, Android Gradle Plugin 9.5.3, Gradle 9.9.4, Jetpack Compose BOM 2026.12.00, Material 3, Room, DataStore only when preferences are introduced, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-18-android-native-rebuild-design.md`

## Global Constraints

- Never modify `main`; work only on `rebuild/android-compose-foundation`.
- Use the official Android `HelloAndroid` starter as the project base; retain its Apache-2.0 attribution where starter code is retained.
- Package identity: `com.ja3kies.ccswiper`.
- No credentials, real user data, fake catalogue items, or unverified API assumptions in source control.
- Preserve the old Sling/Jkop/Python files outside this new app; do not port them into the Android build.
- CI is the build authority while the local Android SDK is unavailable; a successful YAML edit is not build evidence.
- Resolve and pin stable dependencies from the official starter/registry; do not use alpha or beta dependencies.

## Review Focus

- Duplicate catalogue imports must not duplicate records: enforce a stable source-qualified identifier.
- Like, dislike, favorite and basket are independent user decisions and must survive app restarts.
- Missing install metadata must remain unknown, not be displayed as not installed.
- An empty catalogue must render a real empty state, never invented CC cards.
- Database upgrades must preserve existing decisions; migrations must be tested before schema changes ship.

---

### Task 1: Establish the Android project

**Files:**
- Create: root Gradle settings/build files, version catalog, app module, manifest, theme resources, launcher resources and wrapper.
- Modify: project identity, namespace, application ID and app label.
- Source: Google's official `android/studio-projects/HelloAndroid` starter.

**Interfaces:**
- Produces: an Android application module named `:app`, package `com.ja3kies.ccswiper`, with a valid launcher activity.

- [ ] Import the official starter files and replace only sample identity/content.
- [ ] Verify Gradle wrapper, plugin and SDK compatibility from official source versions.
- [ ] Run `./gradlew :app:assembleDebug` in CI; do not claim a build until the workflow succeeds.

### Task 2: Create the application shell

**Files:**
- Create: `app/src/main/kotlin/com/ja3kies/ccswiper/MainActivity.kt`, `ui/App.kt`, `ui/theme/*`.
- Test: Compose UI tests for initial navigation and empty catalogue state.

**Interfaces:**
- Produces: a single app entry point with destinations for Discover, Basket, Favorites and Settings; only Discover needs content in this milestone.

- [ ] Replace the HelloAndroid screen with the CC Swiper shell.
- [ ] Add navigation and an explicit empty state with no sample data.
- [ ] Test that destinations render and navigation changes the selected destination.

### Task 3: Define and persist catalogue/user state

**Files:**
- Create: `data/local/CcEntity.kt`, `data/local/CcDao.kt`, `data/local/CcDatabase.kt`, `domain/model/CcItem.kt`, `domain/model/CcDecision.kt`, repository implementation and unit tests.

**Interfaces:**
- `CcItem`: stable source-qualified ID, name, optional creator/category/size, source and optional install status.
- `CcDecision`: independent like/dislike/favorite/basket state associated with a CC ID.
- Repository: observe catalogue, upsert imported entries, and update one user decision without overwriting the others.

- [ ] Write DAO/repository tests for upsert idempotency and independent decision updates.
- [ ] Implement Room entities, DAO and database with explicit converters only when required.
- [ ] Verify persistence across database reopen and ensure missing install state remains unknown.

### Task 4: Add reproducible CI and quality checks

**Files:**
- Create: `.github/workflows/android.yml`.
- Modify: Gradle configuration only when required by actual CI output.

**Interfaces:**
- CI runs unit tests and assembles the debug APK on pushes and pull requests.

- [ ] Add workflow using the checked-in Gradle wrapper and Android SDK setup.
- [ ] Run `:app:testDebugUnitTest` and `:app:assembleDebug`.
- [ ] Inspect workflow logs and artifact metadata; report exact status and APK artifact link if produced.

### Task 5: Review the foundation

- [ ] Inspect the complete diff, dependency versions, permissions and manifest.
- [ ] Verify no secrets, placeholder content or legacy Sling/Jkop code entered the Android module.
- [ ] Confirm the old source files remain untouched.
- [ ] Report build/test evidence and remaining integration blockers; do not merge automatically.
