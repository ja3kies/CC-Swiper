# BANK42n — UI & image integration research

Research date: 2026-12-26  
Target: https://bank42n.com/

## Scope and evidence

This is a black-box study of publicly visible pages and indexed page descriptions. It documents observable interface behavior and likely implementation requirements; it does not claim access to BANK42n's private source code, APIs, CMS, or backend.

Pages reviewed:
- Home: https://bank42n.com/
- BN catalogue: https://bank42n.com/bn
- BNX Accelerate product: https://bank42n.com/bnxAccelerate/
- BNX BBRF product: https://bank42n.com/bnxbbrf/

## Site information architecture

The home page is a creator storefront and content hub organized around creator labels/collections:
- BN — menswear
- BNX — underwear, activewear and swimwear
- BL — skin details and makeup
- BTTB 7 and BTTB 6 — body meshes, presets and skins
- Sims, Gallery, Blog and Free Downloads

The BN catalogue page uses a faceted listing pattern: search, game filter, year filter, result count and paginated product cards. Product cards expose year, creator line, title, HQ support and descriptive tags.

Product detail pages separate:
1. Product identity and taxonomy (brand, year, title, descriptive tags).
2. Item media gallery.
3. Edition/view navigation.
4. Thumbnail strip.
5. Download options, including external/Patreon early access and direct public download.
6. File details and compatibility metadata.
7. A dedicated image viewer.

## Image integration: observed behavior

The BANK42n product viewer is more than a static image carousel. Public page descriptions explicitly document:
- A thumbnail rail / thumbnail selection.
- Previous and next controls.
- Clicking the large image toggles between **Fit** and **Actual size**.
- Dragging pans the image when zoomed.
- Mouse-wheel and pinch gestures zoom.
- Keyboard shortcuts: `0` for Fit, `1` for Actual size, left/right arrow keys to browse.
- A visible position indicator such as `1 / 6 · Fit`.
- Product-specific image counts; examples observed include 6 images for BNX Accelerate and 8 for BNX BBRF / FDSH.
- Some media is marked NSFW and may be concealed by a SafeMode layer.

This suggests an image viewer with an explicit state model:
- `activeIndex`
- `scaleMode: fit | actual`
- `zoom`
- `panX / panY`
- `isDragging`
- `safeMode`
- `imageCount`

Recommended interaction contract:
- Thumbnail click selects an image and resets pan/zoom.
- Previous/next updates index, wraps only if that behavior is deliberately chosen, and resets pan/zoom.
- Click/tap on image toggles Fit / Actual size.
- Wheel/pinch adjusts zoom around the pointer/gesture centroid.
- Drag pans only when zoomed beyond fit.
- `0` returns to fit; `1` sets actual-size mode; arrows navigate.
- Show a clear index + mode indicator.
- Provide accessible buttons and keyboard focus; do not make gestures the only controls.
- Lazy-load non-active gallery images; preload adjacent images.
- Use responsive `srcset`/sizes and reserve aspect ratio to avoid layout shift.
- Keep original image URLs intact; use CDN transformations only when the source provider documents them.

## Design patterns worth adapting for Oobega

1. **Media-first detail view** — give the preview gallery a strong visual role, with metadata and download actions grouped nearby.
2. **Persistent thumbnail navigation** — make the available preview count and current selection obvious.
3. **Fit/actual-size inspection** — valuable for high-resolution texture maps, CAS thumbnails and creator screenshots.
4. **Pan/zoom controls** — essential when inspecting texture details; supplement gestures with visible controls.
5. **Explicit compatibility metadata** — keep game version, CAS category, swatches, texture size, HQ support and file type in a scannable details section.
6. **Access-state clarity** — distinguish public download, early access, external Patreon access and unavailable links without ambiguous buttons.
7. **Safe media handling** — allow sensitive previews to remain concealed until the user deliberately reveals them.

## Oobega implementation proposal

Build a reusable `MediaLightbox` component rather than coupling image logic to catalogue cards:
- Gallery grid/card preview opens the lightbox.
- Lightbox owns active image, zoom, pan, fit/actual state and keyboard navigation.
- A thumbnail strip stays visible on desktop and becomes a horizontally scrollable rail on mobile.
- Support Escape to close, arrows to navigate, 0/1 for fit/actual, and focus restoration to the opener.
- Respect reduced motion and provide touch-friendly controls.
- Use `object-fit: contain` for texture/preview inspection; use `cover` only for intentionally cropped catalogue cards.

## Limitations

The research is based on publicly indexed page descriptions and accessible search results. The live page could not be opened in the current inspection environment, so exact CSS values, font families, spacing, responsive breakpoints, DOM structure, image CDN parameters and network implementation remain unverified. Do not copy BANK42n branding or assets; adapt interaction patterns only.

## Sources

- https://bank42n.com/ — site structure and creator sections.
- https://bank42n.com/bn — catalogue search and facets.
- https://bank42n.com/bnxAccelerate/ — 6-image viewer behavior and product metadata.
- https://bank42n.com/bnxbbrf/ — product details, download access states and 8-image viewer.
- https://bank42n.com/bnxfdsh — multi-image product gallery and download details.
