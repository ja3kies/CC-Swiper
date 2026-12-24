# Oobega — Product, UX, visual design & technical research

**Research snapshot:** 24 December 2026  
**Project:** Oobega — public Sims 4 CC catalogue with browser-local collection tools  
**Purpose:** evidence base for product decisions, UI redesign, metadata enrichment and agent implementation.  
**Important:** this is a curated benchmark, not an endorsement of every tool or an instruction to copy their interface/code.

---

## 1. Executive synthesis

Oobega should not try to become another full desktop Mods-folder manager. The strongest product opportunity is to combine:

1. **A discovery-first visual catalogue** — creator-aware content pages, consistent previews, category context and useful search.
2. **Local-first collection intelligence** — the user's own cache, Mods scan, favorites, notes and file matches remain on-device.
3. **Reliable source enrichment** — recover public item imagery and creator metadata from the linked creator page, record provenance and confidence, and leave ambiguous cases for review.
4. **A distinctive brand and interaction language** — the approved Oobega logo, turquoise/pink/lime brand palette, a disciplined Hugeicons icon set, and a bespoke catalogue experience instead of a generic SaaS dashboard.

The market already contains capable tools for installing, enabling/disabling, merging, editing and conflict-checking Mods. Oobega's strongest differentiation is the bridge between a public catalogue, creator provenance, visual discovery and a user's local library.

### Key technical discovery: package files are not enough for every preview

The Sims Resource's own CC Manager documentation says Sims custom-content files do not contain their display images and describes using names, images and descriptions from its website to identify downloads. This strongly supports an explicit public-source image-enrichment layer rather than assuming every .package can yield a useful product image.  
Source: [TSR — What is the TSR CC Manager?](https://thesimsresource.zendesk.com/hc/en-us/articles/31392710304531-What-is-the-TSR-CC-Manager)

### Key architecture constraint: GitHub Pages is static

The browser cannot reliably fetch and parse arbitrary third-party creator HTML. Cross-origin JavaScript requests are subject to CORS; a page can display a remote image with an ordinary image element in many cases, but reading that page's HTML or image bytes is a different operation. Use a controlled build-time enrichment pipeline (GitHub Actions or a similarly authorized process) to parse public HTML and publish a static preview index. Do not solve this with a public CORS proxy or a hidden scraping backend.  
Sources: [MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS), [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Open Graph](https://ogp.me/).

---

## 2. Sims 4 product benchmark

### 2.1 Mod managers and CC managers

| Product / source | What it offers or demonstrates | What Oobega should study | Caveat |
|---|---|---|---|
| [Sims 4 Mod Manager — GameTimeDev](https://s4mm.gametimedev.de/) | Mods-folder file manager; view, move, rename, delete, activate/deactivate, subfolders, tools and CurseForge integration. | Information density, file/folder navigation, thumbnail use, filtering, tool discoverability and how a file manager makes bulk work legible. | Desktop manager, not a public discovery catalogue; do not copy its structure wholesale. |
| [GameTimeDev on Overwolf](https://www.overwolf.com/app/gametimedev-sims_4_mod_manager) | Search/filter, thumbnails, duplicate detection, ID conflicts, CurseForge downloads and updates. | How advanced utilities are grouped and how an app separates everyday browsing from specialist tools. | Feature availability and platform support may vary by version. |
| [TSR CC Manager](https://www.thesimsresource.com/ccmanager/) | Site-connected download/install workflow; categories, temporary enable/disable, updates, required items, basket, favorites and download history. | The value of source-linked metadata, creator imagery, dependencies and re-download history. | Site-specific; it manages TSR downloads and has VIP-dependent capabilities. |
| [TSR support — CC Manager explanation](https://thesimsresource.zendesk.com/hc/en-us/articles/31392710304531-What-is-the-TSR-CC-Manager) | States that CC files do not contain display images and explains why its own manager uses names, images and descriptions from its website. | Strong evidence for a metadata/preview enrichment system keyed by the original creator page. | The documented manager only knows files it manages through TSR; Oobega must support multiple public sources and existing catalogue records. |
| [Sims 4 CC Manager — 268268268/sims4cc](https://github.com/268268268/sims4cc) | Open-source desktop application; local scanning; DBPF STBL localization; package thumbnail extraction; CAS/Build-Buy/Tuning categories; enable/disable; archive extraction; profiles; Tray routing; cleaning. | DBPF metadata, category taxonomy, profiles, scan feedback, reversibility and the relation between package metadata and previews. | Separate desktop product with Go/Wails/React; its architecture is not a reason to migrate Oobega away from vanilla web technologies. |
| [Sims 4 Mod Assistant — EgorBlagov](https://github.com/EgorBlagov/sims-mod-assistant) | Duplicate and probable-conflict detection across catalog/definition, skintone, CAS and sliders; conflict grouping; quick open in Sims 4 Studio; batch selection and folder operations. | How to explain relationships between potentially conflicting files and how bulk actions can stay understandable. | Older Electron project; inspect the code and current maintenance status before using implementation ideas. |
| [Sims 4 Mod Conflict Finder — mulieris](https://github.com/mulieris/sims4-mod-conflicts) | Detects byte-identical duplicates using SHA-256 and resource conflicts by DBPF Type/Group/Instance; warns about unreadable files. | Separate exact duplicates from resource conflicts; never silently skip unreadable packages; show evidence and affected files. | A small Python CLI, not a complete manager. Treat its DBPF assumptions as implementation-specific. |
| [The Sims 4 Mod Manager TS4MM — TrollingDEAD](https://github.com/TrollingDEAD/The-Sims-4-Mod-Manager-TS4MM) | Resource/module conflict detection, severity grouping and suggested resolutions; recognizes duplicate files, old versions, HQ/non-HQ variants and merged packages. | Explain conflict severity and propose reversible next steps instead of presenting a raw list of IDs. | Read the repository's current README and code before trusting any resolution heuristic. |
| [PlumMod — Lomeli12](https://github.com/Lomeli12/PlumMod) | Sims 4 Mod Manager inspired by the GameTimeDev manager. | An additional comparison point for the conventions users already encounter in mod managers. | Small/older public repository; not evidence of a current feature-complete product. |
| [Sims4Modmanager — GiraffeSummer](https://github.com/GiraffeSummer/Sims4Modmanager) | Older desktop manager with basic organization, categories and browser extensions. | Historical expectations around categories and simple organization. | Legacy project; use as historical context, not as a current implementation target. |
| [Sims-4-Mod-Scanner — madb3](https://github.com/madb3/Sims-4-Mod-Scanner) | Scans Mods files for criteria associated with outdated or broken content. | Clear warnings, explainable detection criteria and narrow diagnostics. | Its stated future plans and detection scope are not proven production guarantees. |
| [mod_management_tools — mf-rl](https://github.com/mf-rl/mod_management_tools) | Utilities for DBPF package extraction/merging and SimFileShare folder/direct-download handling. | Safe file-processing boundaries, dry-run behavior, retries, partial downloads and filename sanitization. | Destructive file workflows require backups and must not be copied into Oobega's local-first browser model without explicit design. |
| [stark-studio-labs/sims4-mod-manager](https://github.com/stark-studio-labs/sims4-mod-manager) | Public DBPF v2 parser example with known resource-type mappings for tuning, SimData, STBL, CAS parts, geometry and images. | Read-only parser concepts and type mapping as a secondary technical reference. | Community implementation, not an authoritative specification. Validate against real package fixtures and known-good tools. |
| [sbox-ts4m — Sims4Reader](https://github.com/IdentityGames/sbox-ts4m) | Read-only DBPF reader, resource lookup by TGI and high-performance indexing. | Resource-index model, streaming and memory discipline for local scans. | A separate project; inspect its license, maturity and target runtime before reusing code. |

### 2.2 Package format and modding infrastructure

| Project | Relevance to Oobega | Source |
|---|---|---|
| **Sims4Tools / s4pe / s4pi** | Long-running open-source Sims 4 package editor and resource-interface ecosystem. Useful for understanding DBPF resources and legacy wrappers. | [s4ptacle/Sims4Tools](https://github.com/s4ptacle/Sims4Tools) |
| **s4pi-reforged** | Rust tool for package merge/unmerge, thumbnail extraction from merged and unmerged packages, compression and conflict detection. | [HrBingR/s4pi-reforged](https://github.com/HrBingR/s4pi-reforged) |
| **TrayTrim** | Reads Tray household/lot/room resources and extracts only the CC resources actually needed, showing the impact of removing a package. | [stixez/TrayTrim](https://github.com/stixez/TrayTrim) |
| **Sims4CommunityLibrary** | Open-source framework/API for Sims 4 mod developers; useful as ecosystem context, not as a CC manager. | [DeviantGameMods/Sims4CommunityLibrary](https://github.com/DeviantGameMods/Sims4CommunityLibrary) |
| **Sims 4 Studio** | Official community editor for CAS, Build/Buy, mesh/texture/swatch/tuning workflows, batch fixes, package tools and My CC browsing. | [Sims 4 Studio](https://www.sims4studio.org/) |

**Technical rule:** package parsing, resource extraction and conflict detection must remain evidence-based. Do not label two items as conflicting merely because filenames or category labels look similar. Preserve Type/Group/Instance identifiers, explain the reason, mark unreadable/unsupported files, and never describe an unverified heuristic as a definitive result.

### 2.3 Tray, creator and discovery workflows

| Product / source | User need revealed | Oobega opportunity |
|---|---|---|
| [Sims 4 Tray Importer — LuniverSims](https://luniversims.fr/files/file/73-sims-4-tray-importer/) | Lists CC associated with Sims, lots and rooms in the Tray library; supports importing/exporting Tray content and changing presentation images. | Connect local file identity to an understandable item preview and source. |
| [Reddit — identifying CC on a saved Sim](https://www.reddit.com/r/Sims4/comments/p1sd6o/is_there_any_way_to_see_exactly_what_cc_a_sim_is_wearing/) | Users create a test Sim, save it to the library, then use Tray Importer to identify the associated CC. | A guided “find this CC” workflow can be valuable, but Oobega should explain the required user steps rather than pretend to scan a live game session. |
| [Reddit — Tray Importer guide for broken CC](https://www.reddit.com/r/sims4cc/comments/1hdogyx/how_to_download_and_use_sims_tray_importer/) | Community tutorial describes isolating broken CAS/Build-Buy CC on a Sim or lot and identifying it through Tray. | Design help around the user's actual goal and distinguish CAS versus Build/Buy steps. |
| [Reddit — cleaning a Mods folder](https://www.reddit.com/r/Sims4/comments/vfvdk8/easiest_way_to_clean_up_my_mods_folder/) | Users value visual identification, exact file location and safe removal/disable workflows. | Show file path and exact filename beside a preview; prefer reversible actions and explicit confirmation. |
| [Reddit — Sims 4 CC Manager 2.0](https://www.reddit.com/r/ModTheSims4/comments/1x9bq2y/sims_4_cc_manager_20/) | Community announcement for a newer open-source CC manager with package parsing and local management. | Watch for emerging feature expectations; user-authored launch posts are not independent validation. |

Community posts are anecdotal. Use them to discover user problems and vocabulary, not to infer broad market statistics.

### 2.4 Discovery platforms and creator sources

- [CurseForge — Sims 4 projects](https://www.curseforge.com/sims4): discovery catalogue with project categories, creator pages, images and moderation.
- [CurseForge desktop app](https://www.curseforge.com/download/app): library management, add-on discovery, one-click installs and updates.
- [The Sims Resource](https://www.thesimsresource.com/): creator and item pages, categories, item images, favorites and download history.
- [Mod The Sims](https://modthesims.info/): creator downloads, descriptions, categories and discussion.
- [Tumblr](https://www.tumblr.com/): public creator blogs and CC release posts; page structure and media availability vary by theme and post type.
- [Patreon](https://www.patreon.com/): creator pages and public posts; some media/content is account-gated.
- [SimFileShare](https://simfileshare.net/): file-hosting and download pages; not necessarily a source of useful item imagery.
- [LuniverSims](https://luniversims.fr/): French-language Sims discovery, tutorials and utility listings.

Do not assume all of these are technically scrapeable or that all content is publicly reusable. Build domain adapters only for source types actually present in Oobega's catalogue and permitted by the relevant terms/robots guidance.

---

## 3. Image discovery and source metadata

### 3.1 Evidence and standards

| Reference | What it establishes | Implementation consequence |
|---|---|---|
| [TSR — CC Manager explanation](https://thesimsresource.zendesk.com/hc/en-us/articles/31392710304531-What-is-the-TSR-CC-Manager) | CC files do not necessarily contain the images shown in a manager; source-site names/images/descriptions can be essential. | Treat website metadata as a first-class preview source, separate from local package thumbnails. |
| [Open Graph protocol](https://ogp.me/) | Pages can publish canonical metadata including og:title, og:type, og:image and og:url. | Parse og:image and related metadata when building a creator-page preview record. |
| [Google Search Central — image best practices](https://developers.google.com/search/docs/appearance/google-images) | Image context, discovery, page text and descriptive alt text matter. | Store useful alt text and source context; avoid keyword stuffing and generic filenames. |
| [Google — image licence metadata](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata) | Image creator, credit and licence information can be represented as metadata. | Store attribution and licensing/source notes where available; do not imply Oobega owns third-party artwork. |
| [MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) | Browser script fetches are restricted across origins unless the remote server grants access with CORS headers. | Do not implement arbitrary creator-page scraping with client-side fetch. Use build-time ingestion or an explicitly authorized server-side source. |
| [RFC 9309 — Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309.html) | Defines robots.txt conventions for automated crawlers. | Respect site crawling policies, rate limits and terms; robots rules do not replace legal/terms review. |
| [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) | GitHub Pages can publish static output from a branch or Actions artifact. | A scheduled/manual GitHub Actions enrichment step can publish static preview metadata without adding a permanent server. |
| [actions/deploy-pages](https://github.com/actions/deploy-pages) | Official Pages deployment action consumes a built artifact. | Keep preview-index generation as a deterministic build stage and publish only validated files. |

### 3.2 Recommended preview pipeline

A creator-page image feature should be designed as a **metadata enrichment pipeline**, not as a client-side HTML scraper.

**Preferred source order**

1. Valid thumbnail already extracted locally from the user's cache/package.
2. Verified public item image already present in the catalogue.
3. Item-specific public image recovered from the linked creator/download page.
4. Domain-specific public feed or metadata adapter (only when supported and permitted).
5. Manual-review candidate or neutral placeholder.

**Candidate extraction priority**

1. Item-specific structured data (for example Schema.org Product/CreativeWork and its image property).
2. Open Graph og:image and image alt metadata, provided og:title/canonical URL match the CC item page.
3. Twitter/X image metadata if page-specific.
4. Main-content image elements and responsive srcset/data-src values, excluding avatars, site logos, banners, unrelated recommendations and trackers.
5. Tumblr public post images or RSS/API metadata only when the exact public post and terms allow access.

**Candidate scoring and review**

- Match candidate title/alt/context to the CC title, creator and page URL.
- Reject obvious logos, avatars, tracking pixels, placeholder graphics, tiny images and unrelated recommendation tiles.
- Prefer sharp item images with a reasonable resolution; retain the original aspect ratio and use controlled CSS object-fit.
- Deduplicate identical source URLs and image hashes where feasible.
- If multiple candidates have similar confidence, do not silently pick one. Mark it for review.
- Store provenance: item id, canonical source page URL, resolved image URL, source domain, extraction method, alt/title, creator credit, confidence, review status, fetched timestamp and last error.
- Keep the original page link accessible from the detail view.
- Do not download or rehost creator images unless permission/licence explicitly allows it. Prefer permitted direct image URLs and proper credit.
- Never bypass login gates, paywalls, anti-bot controls, DRM or access restrictions.

**Static-site-compatible architecture**

- Run extraction from a local script or a controlled GitHub Actions workflow, not from end-user browsers.
- Read only catalogue rows with known public item/creator URLs and missing/expired previews.
- Start with a small representative pilot (for example 20–30 URLs across source domains) before any broad run.
- Cache per canonical page URL; use conditional requests (ETag/Last-Modified) when available, conservative concurrency, bounded retries, exponential backoff and a per-domain delay.
- Support manual workflow dispatch and an optional low-frequency schedule. Do not trigger an expensive crawl on every UI commit.
- Persist results in a separate static index (for example an NDJSON/JSON preview manifest) so the original catalogue metadata and user-local IndexedDB schema remain untouched.
- Keep failed/blocked/ambiguous results visible in a report. A failure is not a broken CC.
- Validate URLs (http/https only), reject localhost/private-network destinations and malformed redirect chains, and cap response size/time.
- Never add a generic public CORS proxy, runtime scraping endpoint or secret API key to the public frontend.

**Do not assume the source page contains one obvious image.** A page may expose a site logo as og:image, a creator avatar, a full set preview, an ad, or several swatches. The pipeline needs item-level validation and a review path.

---

## 4. UI, design-system and accessibility references

| Reference | Relevant guidance | How to apply to Oobega |
|---|---|---|
| [Nielsen Norman Group — 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | System status, real-world language, user control, consistency, error prevention, recognition, efficiency, minimalism, recovery and help. | Every scan, filter, empty state, dialog, save and failure should communicate what happened and what the user can do next. |
| [Apple Human Interface Guidelines — Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | Responsive layout, visual hierarchy and clear spatial relationships. | Let catalogue content define breakpoints; preserve hierarchy on narrow screens instead of shrinking desktop controls. |
| [Atlassian Design — spacing](https://atlassian.design/foundations/spacing/) | Group related elements consistently; proximity communicates relationships. | Use a coherent spacing scale and group search, filters, cards and metadata semantically. |
| [Atlassian — design tokens](https://atlassian.design/foundations/design-tokens) | Named tokens create a single source of truth for color, spacing, elevation and typography. | Use semantic tokens instead of ad-hoc hex values; support a theme change through one place. |
| [Material Design 3 — color roles](https://m3.material.io/styles/color/roles) | Semantic color roles and consistent state mapping. | Map Oobega turquoise, pink and lime into functional roles; do not use brand accents indiscriminately. |
| [Radix — accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility) | Semantics, keyboard navigation, focus management and WAI-ARIA behavior. | Use native HTML controls first; custom dialogs/menus must provide keyboard, focus and screen-reader behavior. |
| [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Contrast, focus appearance, target size, keyboard access and use of color. | Meet AA contrast for normal text; keep visible focus; do not encode state by hue alone; use sufficiently large hit areas. |
| [Google — image best practices](https://developers.google.com/search/docs/appearance/google-images) | Contextual images and informative alt text. | Alt text should identify the actual CC, not repeat search keywords or say “image”. |

### Practical Oobega UI principles

- The catalogue is a visual browsing tool: preview, title, creator, category and status should form an immediately scannable unit.
- Keep cards visually quiet enough that creator artwork remains the focal point.
- Show a real preview whenever available; otherwise use a deliberate neutral placeholder that identifies the category, never a repeated generic letter or a fake image.
- Keep aspect ratio stable; avoid cropping the defining part of hair, clothing, furniture, room or Sim previews.
- Provide search, useful category/source/status filters, sorting, active-filter visibility and one-click reset.
- Make the detail view reveal complete source, filename, creator, attribution, local match state and notes without losing the browsing context.
- Prefer a compact, responsive filter bar and a useful mobile layout over a desktop toolbar squeezed to fit.
- Include visible loading, success, empty, offline, error and unresolved-metadata states.
- Every state-changing action needs feedback; long scans need progress and cancellation/recovery where technically safe.
- Support keyboard navigation, focus visibility, semantic controls, reduced motion and clear accessible names.

---

## 5. Brand and visual distinctiveness

### Oobega source of truth

- Brand: **Oobega**.
- Approved uploaded logo reference: **Oobega Purple Lime Logo.webp** (the latest image supplied by the user in this project).
- Current palette and role definitions: [DESIGN-SYSTEM.md](../DESIGN-SYSTEM.md).
- Current visual/product rules: [RULES.md](../RULES.md).

The agent must locate and use the exact approved logo. Do not substitute the previous Plumbob/gem icon or regenerate an approximate logo. If the uploaded source file is not present in the OpenCode workspace, report the missing asset and request that the user copy it to the agreed asset path before silently inventing a replacement.

### Anti-vibecoding / anti-AI-slop checklist

Avoid:
- generic dashboard templates with a sidebar, a row of identical stat cards and a grid of interchangeable rounded rectangles;
- glassmorphism, blurred translucent panels, gradient backgrounds on every section, neon glows and excessive shadows;
- random sparkles, decorative blobs, floating badges and icon confetti;
- meaningless metric counters, fake activity, fake loading/progress and decorative charts;
- emoji or Unicode symbols used as production icons;
- inconsistent icon families, arbitrary stroke weights and mixed solid/outline icon styles;
- oversaturated card backgrounds that compete with CC artwork;
- identical cards where every item has the same visual treatment regardless of the information hierarchy;
- large empty hero sections that push actual catalogue content below the fold;
- placeholder text used as the only form label;
- excessive border radii and nested cards/panels without a clear hierarchy;
- motion that does not clarify state or orientation;
- invented product features or fake integrations.

Prefer:
- a recognisable and intentionally composed brand signature;
- one or two distinctive interaction patterns that are specific to Oobega;
- a disciplined palette, typography, spacing and shape system;
- genuine content hierarchy and useful density;
- creator images as the primary color and personality source;
- precise iconography and meaningful micro-interactions;
- a restrained interface that still feels expressive and Sims-adjacent.

This checklist is a rejection filter, not an invitation to add more decoration.

---

## 6. Hugeicons reference and licensing

- [Hugeicons official docs](https://hugeicons.com/docs)
- [Hugeicons free icons](https://hugeicons.com/free-icons)
- [Hugeicons GitHub monorepo](https://github.com/hugeicons/hugeicons)

The free set is described as 6,000+ **Stroke Rounded** icons on a 24px grid and MIT-licensed. Keep the included copyright/licence notice when copying icon source files. Pro icon packs use a separate licence.

**Oobega implementation recommendation:** the project is vanilla HTML/CSS/JavaScript. Use only the free Hugeicons SVG sources, vendor only the small set actually used into the project, preserve the MIT notice, and render them as accessible inline SVG or local SVG assets. Do not introduce React solely to use an icon renderer. Do not load an icon CDN at runtime. Pick one family/weight and keep a central icon-name map. Use text labels or accessible names where an icon alone is ambiguous.

---

## 7. AI coding-agent workflow references

| Reference | Practical guidance | Oobega application |
|---|---|---|
| [OpenCode — Instructions](https://opencode.ai/docs/instructions/) | Keep persistent repository guidance in AGENTS.md; scope it; commit it; avoid repeating all project context in each task. | Read RULES.md, DESIGN-SYSTEM.md and this research file once; add only durable rules to AGENTS.md if needed. |
| [OpenCode — Agents](https://opencode.ai/docs/agents/) | Use narrow agents with explicit permissions and bounded steps. | At most one read-only research agent and one read-only reviewer; no swarm of parallel coding agents. |
| [OpenCode — Skills](https://opencode.ai/docs/skills/) | Skills package reusable task workflows and supporting references, loaded when relevant. | Use an existing skill if it already covers the workflow; do not create a new skill just to store a long prompt. |
| [OpenAI — Codex best practices](https://learn.chatgpt.com/guides/best-practices) | Give agents the goal, context, constraints and definition of done; store stable project knowledge in AGENTS.md. | Use explicit phases and acceptance criteria; avoid dumping the whole repository into the prompt. |
| [OpenAI — Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) | Instructions and repository context should be clear, scoped and discoverable. | Use precise files, commands and tests; update durable instructions when repeated failures show a gap. |
| [Anthropic — Claude Code best practices](https://www.anthropic.com/research/claude-code-best-practices) | Explore, plan, implement, verify; use specialized agents when they preserve the main context. | Delegate only independent read-only audits; implementation remains coordinated by one main agent. |
| [Claude Code — subagents](https://code.claude.com/docs/en/sub-agents) | Subagents reduce context flooding for side tasks, but still consume usage. | Limit parallel agents and ask each to return concise findings, not raw dumps. |

### Quota-efficient working agreement

- One lead agent owns the plan, code changes and final verification.
- Maximum two subagents, only for independent read-only work (benchmark audit and final code/UX review); do not launch multiple agents to edit the same files.
- Read the reference document instead of repeating broad web searches. Search again only for a precise unresolved fact or updated dependency/API.
- Inspect source files selectively with search/ranges. Do not read all 5,084 catalogue records or dump the complete CSS/JS into context.
- Use small shell summaries (counts, schemas, matches, diffs) instead of long command output.
- Never run unbounded crawls, repeated full catalogue passes or redundant browser searches.
- Keep a concise execution plan and a short decision log. Do not create multiple redundant planning documents.
- Work in measurable increments; after each coherent increment run the narrowest relevant tests.
- No "done" claim without actual verification. Separate tests run, manual observations and remaining uncertainty.

---

## 8. Suggested product opportunities (ranked)

### P0 — Foundation / quality
- Use the approved Oobega logo in the header, favicon, manifest and social/share assets.
- Replace legacy iconography with a consistent free Hugeicons Stroke Rounded set.
- Finish the visual audit for responsive layout, focus, contrast, keyboard behavior, empty/loading/error states and catalogue-card hierarchy.
- Create/keep a single source of truth for palette, type, spacing, shape, elevation, icon and motion tokens.

### P1 — Preview intelligence
- Add the static preview metadata pipeline described in section 3.
- Store source page, preview URL, attribution, extraction method, confidence, verification status and date.
- Add a small review queue for ambiguous, missing or broken previews.
- Keep local cache/package thumbnail previews as a distinct source and preserve user-local privacy.

### P2 — Discovery / collection experience
- Creator profile/filter and source-domain filter, if data quality supports them.
- Similar/related CC grouping based on trustworthy metadata, not visual guesswork alone.
- Saved collections or lightweight user-defined lists, only if they fit the existing IndexedDB model safely.
- Better sort choices that match actual catalogue data (recently added only if a trustworthy date exists).
- A detail view with a clear creator/source link and “open original page” action.

### Not a default scope
Do not add destructive Mods-folder management, a full installer/downloader, a full DBPF editor, package merging, or a complex conflict-resolution engine just because competitors offer them. Such scope changes the product and risk profile. Any such capability must be justified by user value, browser permissions, reversibility and a separate technical proposal.

---

## 9. Research limitations and how to use this document

- Repository READMEs and marketing pages describe claimed features; verify code, release activity and behavior before treating a feature as proven.
- Old or small repositories are useful for historical patterns and implementation ideas, but not necessarily for current UX standards.
- Reddit comments are individual experiences, not representative research.
- Creator websites change their HTML and terms. Every adapter needs a domain-specific test and failure path.
- OpenGraph metadata can point to a brand banner or profile image rather than the CC itself. Item-level matching and review remain necessary.
- Do not reuse competitor branding, layouts, images or source code. Learn from capabilities and interaction patterns; design an original Oobega solution.

**Last reviewed:** 24 December 2026.

---

## 10. Source-platform authorization matrix (verified 24 December 2026)

The fact that a creator page is publicly viewable does **not** automatically authorize an automated crawler, a metadata mirror, hotlinking or republication of its media. These decisions are separate from technical reachability.

| Platform | Verified rule / limitation | Oobega default |
|---|---|---|
| **Tumblr** | The developer agreement prohibits page scraping, requires attribution to the posting blog and original source when supplied, requires notified content changes/removals/visibility changes to be reflected within 24 hours, and caps content storage/cache at 3 days. Official documentation lists default limits of 1,000 calls/hour and 5,000/day per consumer key. | **Official API only.** No HTML crawler. Keep disabled until credentials, agreement and a reliable refresh/deletion lifecycle exist. [Developer resources](https://help.tumblr.com/knowledge-base/developer-resources/) · [API/developer agreement](https://github.com/tumblr/policy/) |
| **Patreon** | Patreon Security Policy prohibits crawling, scraping or indexing information on Patreon unless Patreon has first approved the use. | **Link-out only** unless written permission and an authorized integration are obtained. Do not scrape public creator pages. [Security Policy](https://www.patreon.com/policy/security) |
| **The Sims Resource (TSR)** | TSR Terms prohibit data mining, robots and similar data-gathering or extraction methods. | **Link-out only** unless TSR gives explicit written authorization or an applicable approved data route. [Terms](https://www.thesimsresource.com/terms/) |
| **CurseForge** | CurseForge offers an API, but the 3rd-party API terms surfaced in this review restrict caching API data and using API data to build directly or indirectly competing services. Oobega must not assume a catalogue cache is permitted. | **No unofficial crawler.** Do not persist API results or images unless the current terms and a written approval explicitly permit Oobega's exact purpose. [3rd-party API terms](https://support.curseforge.com/support/solutions/articles/9000207405-curseforge-3rd-party-api-terms-and-conditions) · [API information](https://support.curseforge.com/support/solutions/articles/9000208346-about-the-curseforge-api-and-how-to-apply-for-a-key) |
| **SimFileShare** | Its FAQ explains that it is a file host, not a browsable public catalogue; users cannot list all hosted files. | **Creator-provided direct link only.** Do not build a site-wide crawler or infer filenames. [FAQ](https://simfileshare.net/support/faq/) · [Terms](https://www.simfileshare.net/tou/) |
| **Mod The Sims** | This review did not establish an explicit site-wide permission for automated item-page extraction. Individual creators publish their own usage terms. | **Link-out only until site rules/robots and creator-specific conditions are checked and documented.** [Site](https://modthesims.info/) |
| **CC Sims / SEOULSOUL / other creator blogs** | A reachable page or successful pilot request is not proof of crawler permission or image reuse rights. Each domain's terms, robots, rate limits and media rights must be reviewed separately. | **Per-domain adapter only after review.** Store the dated authorization rationale and attribution rules with the adapter. |

### What this means for Tumblr and other creator channels

- Tumblr posts may be discovered through the official API only when Oobega has suitable credentials and the app use complies with Tumblr's developer agreement. Do not parse Tumblr HTML as a shortcut.
- Do not use the official Tumblr API as a way to evade an unavailable API feature or a stated platform limitation.
- Patreon and TSR are not part of the automatic extraction allowlist by default.
- SimFileShare is best represented as the creator's download destination attached to a creator post, not as an item-discovery source.
- For creator sites without an approved API or clear permission, keep a human-facing link and allow manual metadata entry instead of automated extraction.
- Recheck terms before enabling an adapter; platform rules can change. Record the date and source of every policy review.

### Security references

- [OWASP Top 10](https://owasp.org/www-project-top-ten/) — common web application risks.
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) — practical defensive implementation guidance.
- [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) — network egress and SSRF controls.
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) — safe DOM and untrusted content handling.
- [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) — size, type and file processing controls.
- [OWASP Software Supply Chain Security](https://owasp.org/www-project-software-component-verification-standard/) — dependency and provenance risk.
- [GitHub Actions security hardening](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions) — workflow permissions, token scope and third-party actions.
- [Tumblr API/developer policy](https://github.com/tumblr/policy/) — API restrictions including prohibition on page scraping.
- [Patreon Security Policy](https://www.patreon.com/policy/security) — crawling/scraping/indexing restriction.
- [The Sims Resource Terms](https://www.thesimsresource.com/terms/) — prohibition on data mining and automated collection.
- [CurseForge 3rd-party API Terms](https://support.curseforge.com/support/solutions/articles/9000207405-curseforge-3rd-party-api-terms-and-conditions) — API restrictions on caching and competing services.



### Catalogue source-link audit (main branch, 24 December 2026)

A machine-readable count was made across all six catalogue chunks (5,084 records). These are link references, not proof of permission to crawl or reuse images:

| Source family | Records referencing the source | Distinct profile/page URLs or hosts | Current policy / implementation status |
|---|---:|---:|---|
| Tumblr creator profiles | 190 | 11 blog hosts | No HTML scraping. Official API only, disabled until credentials and the refresh/deletion requirements can be met. |
| Patreon | 746 | 12 URLs | Link out only unless prior approval and a documented authorized integration exist. |
| CurseForge | 426 | Multiple project/profile pages | No unofficial scraping; API terms require a separate legal/product review before use. |
| CC Sims preview source | 88 | Existing preview host | Existing catalogue image references are not new crawler permission. Review current source terms before adding extraction. |
| SEOULSOUL preview source | 2 | Existing preview host | Existing references only; review current source terms before automated enrichment. |

**Important distinction:** the catalogue's 190 Tumblr references currently point to creator-profile URLs. They are not 190 identified Tumblr item posts. A future API adapter would need to discover candidate posts from each creator blog, match them conservatively against item titles and creators, preserve attribution, expire data within the contract window and remove content when the API indicates it is no longer available. A profile link alone must never be treated as an item-specific preview.

---

## 12. Design references — Refactoring UI, Apple HIG, open EPUBs and micro-interactions

### Refactoring UI skill

[edisonmbli/refactoring-ui-skill](https://github.com/edisonmbli/refactoring-ui-skill) was reviewed at repository level. It is an **unofficial, independent skill**. Its [ATTRIBUTION.md](https://github.com/edisonmbli/refactoring-ui-skill/blob/main/ATTRIBUTION.md) says it does not reproduce the book's text or 284 illustrations; the repository MIT licence does not grant rights to the separate commercial book [Refactoring UI](https://www.refactoringui.com) by Adam Wathan and Steve Schoger.

References reviewed include:
- the skill entry file, with stack/token detection, twelve design laws and build/refine/audit workflows;
- hierarchy: text tiers, label/value treatment and action ranking;
- layout and spacing: spacing scales, group relationships, width and responsive behavior;
- typography: type scale, line length, baseline alignment and line-height;
- color: color ramps, saturation, hue and contrast;
- depth: light source, elevation and shadow systems;
- images: image quality, frame sizing and user-supplied media;
- finishing touches: empty states, accent treatment and fewer borders;
- design tokens, component recipes, audit rubric, antipatterns and extensions beyond the book.

The skill itself distinguishes principles attributed to the book from later additions such as focus, reduced motion, dark-mode depth and target sizing. Oobega should preserve that attribution distinction; this document is an original synthesis, not a reproduction.

### Apple Human Interface Guidelines

Official pages reviewed:
- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles): Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft and Delight.
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion): motion should clarify, remain brief and respect user preferences.
- [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback): feedback should be current, proportional, contextual and recoverable.
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons): clear function and label, adequate hit area, meaningful press state and restrained prominent actions.
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars): group controls and avoid overcrowding; lower-priority actions can move to overflow on smaller screens.
- [Searching](https://developer.apple.com/design/human-interface-guidelines/searching): prominent search, clear scope and useful suggestions/recent terms when relevant.
- [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus): concise item-specific commands, common actions first and destructive actions last.

These are Apple-platform guidelines. Oobega adopts their underlying experience principles but implements web-appropriate semantic HTML, keyboard behavior and responsive controls rather than copying platform-specific widgets.

### Open EPUB titles and companion editions reviewed

The publisher pages list EPUB download formats. The binary EPUB archives were not unpacked in this environment; the review used the official HTML companion editions and their published chapters.

| Book | Publisher/author | Licence | Topics reviewed |
|---|---|---|---|
| [Designing for the Web](https://designingfortheweb.co.uk/) | Mark Boulton | CC BY-NC-ND 4.0 | design process, research, typography, colour, layout, grid systems and art direction. |
| [Graphic Design and Print Production Fundamentals](https://opentextbc.ca/graphicdesign/) | Graphic Communications Open Textbook Collective | CC BY 4.0 except noted | negative space, figure/ground, contrast, hierarchy, scale, proximity, Gestalt, alignment, symmetry, rhythm and repetition. |
| [Web Design Primer](https://pressbooks.library.torontomu.ca/webdesign/) | Richard Adams and Ahmed Sagarwala | CC BY 4.0 except noted | semantic HTML, progressive enhancement, responsive design, image optimization and web animation. |
| [Web Accessibility for Developers](https://pressbooks.library.torontomu.ca/wafd/) | Digital Education Strategies, The Chang School | CC BY-SA 4.0 except noted | roles/states/properties, keyboard, landmarks, live regions, toggle buttons, suggestions, tooltips, progress bars, accordions, tabs and carousels. |

**Applied synthesis:**
- *Designing for the Web*: choose type and colour for audience and purpose; establish a grid and use intentional breaks for emphasis; use image framing and looking-room to direct the eye.
- *Graphic Design and Print Production Fundamentals*: use negative space actively; separate focal points; use contrast, scale, proximity, similarity, continuity, repetition and alignment to create readable relationships.
- *Web Design Primer*: content and semantic HTML precede visual styling; accessibility and device diversity belong in the brief; deliver images at appropriate sizes; historical Flash/jQuery examples are not modern implementation guidance.
- *Web Accessibility for Developers*: native semantics first, ARIA as a supplement; roles describe control type while states describe current status; keyboard and screen-reader behavior need explicit tests; progressive enhancement keeps the base content useful.

### Micro-interaction and motion references

- [NN/G — Microinteractions in User Experience](https://www.nngroup.com/articles/microinteractions/): micro-interactions are trigger/feedback pairs with one purpose and a contextual response; useful for system status, error prevention and brand character.
- [NN/G — The Role of Animation and Motion in UX](https://www.nngroup.com/articles/animation-purpose-ux/): animation should be brief and subtle; use it for feedback, state changes and navigation cues, not as entertainment.
- [NN/G — Executing UX Animations](https://www.nngroup.com/articles/animation-duration/): define trigger, transformation, duration and easing; frequently repeated motion should be increasingly unobtrusive.
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion): support reduced motion and provide equivalent non-motion feedback.

Detailed Oobega-specific motion tokens, suggested interactions (favourites, copy, collections, filters, card-to-detail, local scans, image loading and import/export) and anti-patterns are documented in [docs/UI-DESIGN-PLAYBOOK.md](./UI-DESIGN-PLAYBOOK.md).
