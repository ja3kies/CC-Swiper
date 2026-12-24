# Oobega — Design system

> Version 1.0 · Palette and visual foundations · Décembre 2026  
> Source of truth for interface colors, usage rules and reusable visual decisions.

Oobega is a friendly, expressive Sims 4 CC catalogue. Its interface must feel playful and recognisable without sacrificing legibility while people search, filter and inspect a large collection.

This document defines the **interface palette**, not just the logo colors. Components should consume semantic tokens rather than inventing local hex values.

---

## 1. Direction

### Brand idea: playful precision

Oobega combines three distinctive brand accents:

- **Turquoise** — the primary interface color: clear, fresh, useful for actions and navigation.
- **Bright pink** — the expressive counterpoint: favorites, selected details and moments worth noticing.
- **Plumbob lime** — the recognizable spark: tiny highlights, not a general-purpose text or surface color.

A deep ink color anchors the system. Quiet, lightly tinted surfaces let catalogue content and creator artwork remain the visual focus.

The logo may use a more vivid turquoise-to-pink gradient. The product UI should not turn that gradient into a repeated background treatment.

### What the research does — and does not — say

There is no scientifically established “best converting color” that works for every audience and product. Color preference is contextual.

- A 2025 systematic review covering 132 studies, 42,266 participants and 64 countries found recurring color–emotion associations, but also many-to-many relationships. The authors explicitly note that abstract associations do not automatically prove an effect on feelings or behavior in a specific design context.
- Palmer and Schloss's ecological valence theory proposes that preferences are shaped in part by the objects and experiences people associate with a color. It argues against treating a hue as universally liked or disliked.
- A study of e-commerce interfaces (blue versus grey) found more than one route of influence: interface color affected how participants considered product attributes and, in some cases, aesthetic judgments and product choices. It does not show that one hue universally increases conversion.
- Research on color combinations in a product-customization task supported a small-palette principle: related colors usually work coherently, with a contrasting color used selectively to highlight a signature component.
- A 2023 palette-preference study found higher lightness and lower chroma were preferred in its tested sample; hue preference showed no clear universal consistency. This is a useful design clue, not a universal law.

**Oobega's decision:** keep most of the interface light and restrained, use teal consistently for the main action, and reserve pink and lime for deliberate emphasis. The distinctive hues come from the brand; their placement comes from the interface's job.

---

## 2. Core palette

### Brand colors

| Token | Hex | Role | Use |
|---|---:|---|---|
| `--oobega-teal` | `#087A78` | Primary | Primary buttons, active filters, links, focus rings |
| `--oobega-teal-hover` | `#076B69` | Primary hover/pressed | Hover and pressed states |
| `--oobega-teal-bright` | `#16CFC3` | Vivid turquoise | Logo, large decorative marks, non-text accents |
| `--oobega-teal-soft` | `#E3F7F5` | Teal tint | Quiet selected surfaces, icon wells, soft highlights |
| `--oobega-pink` | `#F23D9C` | Bright pink | Logo, large decorative marks, favorite icon accents |
| `--oobega-pink-strong` | `#B91F72` | Accessible pink | Pink buttons, favorite states, compact pink labels |
| `--oobega-pink-soft` | `#FCE8F2` | Pink tint | Favorite surfaces, secondary highlights |
| `--oobega-lime` | `#C6F226` | Plumbob lime | Tiny sparks, progress highlights, decorative details |
| `--oobega-lime-soft` | `#F4FADD` | Lime tint | Small decorative or selected surfaces |

### Neutral and surface colors

| Token | Hex | Role |
|---|---:|---|
| `--oobega-ink` | `#17243A` | Main text, titles, dark surfaces |
| `--oobega-muted` | `#596B7C` | Secondary text |
| `--oobega-muted-subtle` | `#738592` | Tertiary metadata; not for critical small text |
| `--oobega-page` | `#F2F9F8` | Page background |
| `--oobega-surface` | `#FFFFFF` | Cards, dialogs, controls |
| `--oobega-surface-soft` | `#F7FAFA` | Subtle alternate surface |
| `--oobega-border` | `#D7E5E3` | Quiet dividers and card edges |
| `--oobega-border-strong` | `#768C98` | Form-control boundaries and meaningful outlines |

### Semantic colors

Semantic colors communicate state, not brand personality. Keep their meaning stable.

| State | Foreground | Background | Usage |
|---|---:|---:|---|
| Success / confirmed | `#1D6A4D` | `#E7F5EC` | Completed scan, confirmed match |
| Warning / lead | `#8A5A10` | `#FFF3D6` | Unconfirmed lead, needs attention |
| Error | `#B4233A` | `#FDECEF` | Import or validation error |
| Info | `#155F83` | `#E5F3F8` | Neutral informational state |
| Needs review | `#894768` | `#FCE8F2` | Unknown metadata, requires review |

Do not communicate these states with color alone: retain a visible word, icon or other non-color cue.

---

## 3. Color hierarchy and usage

Use color to create hierarchy, not decoration.

1. **Surfaces first.** Most of the screen stays white or near-white. The catalogue contains creator imagery and metadata; the interface should not compete with it.
2. **Teal owns interaction.** A user should be able to predict that teal means an available primary action, active filter, link or focus state.
3. **Pink is the expressive accent.** Use it for favorites and one or two secondary moments. Do not make every card, badge or button pink.
4. **Lime is a spark, not a workhorse.** Use it in the logo and small highlights. Avoid lime body text or lime icons on white.
5. **Ink carries information.** Titles and body text use dark ink; muted text is reserved for supporting information.
6. **Keep one dominant accent per component.** A button should not contain teal, pink and lime simultaneously.

A practical starting point is roughly 70–80% quiet surfaces, 15–25% ink/neutral structure and a small remainder of brand accents. This is a composition heuristic, not a measured conversion formula.

### Do

- Use `#087A78` with white text for primary actions.
- Use `#B91F72` with white text for a deliberate secondary pink action.
- Use `#C6F226` against dark ink, or as a decorative mark.
- Give selected states both a color and a shape/weight/border change.
- Keep creator thumbnails and user-provided artwork unfiltered.

### Do not

- Use bright turquoise or lime for small text on white.
- Put white text on bright turquoise or lime.
- Use the logo gradient as the background for whole sections, cards or buttons.
- Use pink and lime as competing accents in every component.
- Depend on red/green or any other hue pair as the only way to distinguish states.
- Add glow, glass, neon outlines or gradients unless they communicate a real hierarchy.

---

## 4. Contrast and accessibility

Target **WCAG 2.2 AA** for normal text and meaningful controls:

- Normal text: at least **4.5:1**.
- Large text: at least **3:1**.
- Meaningful UI boundaries and graphical indicators: at least **3:1** against adjacent colors.
- Do not use color as the only visual signal.

Selected palette pairings, calculated using the WCAG relative-luminance contrast formula:

| Foreground | Background | Ratio | Result |
|---|---|---:|---|
| Ink `#17243A` | White `#FFFFFF` | 15.56:1 | AAA |
| Muted `#596B7C` | White `#FFFFFF` | 5.50:1 | AA |
| Teal `#087A78` | White `#FFFFFF` | 5.17:1 | AA |
| Teal hover `#076B69` | White `#FFFFFF` | 6.33:1 | AA |
| Pink strong `#B91F72` | White `#FFFFFF` | 6.00:1 | AA |
| Ink `#17243A` | Teal soft `#E3F7F5` | 13.99:1 | AAA |
| Teal `#087A78` | Teal soft `#E3F7F5` | 4.65:1 | AA |
| Pink strong `#B91F72` | Pink soft `#FCE8F2` | 5.13:1 | AA |
| Lime `#C6F226` | Ink `#17243A` | 11.95:1 | AAA |
| Strong border `#768C98` | White `#FFFFFF` | 3.51:1 | Non-text AA |
| Success `#1D6A4D` | `#E7F5EC` | 5.80:1 | AA |
| Warning `#8A5A10` | `#FFF3D6` | 5.36:1 | AA |
| Error `#B4233A` | `#FDECEF` | 5.68:1 | AA |
| Info `#155F83` | `#E5F3F8` | 6.18:1 | AA |

Important exceptions:

- Bright turquoise `#16CFC3` on white is only **1.95:1**.
- Lime `#C6F226` on white is only **1.30:1**.
- Bright pink `#F23D9C` on white is **3.55:1**; use it for sufficiently large non-text graphics, not normal text.
- Bright pink `#F23D9C` on ink is **4.39:1**, below the 4.5:1 normal-text threshold. Use the darker pink `#B91F72` for text.

These are checks of the named color pairs, not a claim that every existing component has been audited. Recheck any new pairing and every state that changes a component's appearance.

Focus indicators should be visibly distinct, preferably a 3px solid teal outline with a small offset. Keep keyboard focus visible on buttons, links, inputs, selects and dialogs.

---

## 5. Interface mapping

| Component | Default | Hover / active | Notes |
|---|---|---|---|
| Primary button | Teal + white | Darker teal | Main action only |
| Secondary button | White + teal text/border | Teal-soft surface | Quiet action |
| Pink action | Pink-strong + white | Darker pink | Secondary emphasis, use sparingly |
| Search / select | White surface + strong border | Teal border | Focus also gets visible outline |
| Active filter chip | Teal + white | Darker teal | Keep count and label visible |
| Favorite | Neutral control | Pink-strong active state | Filled heart/icon plus state label for assistive tech |
| Card | White on page surface | Slightly stronger border/shadow | Do not tint whole cards by category |
| Setup banner | Deep teal | — | White text only |
| Progress | Teal fill | — | Include numeric progress text |
| Success state | Semantic success pair | — | Also show text/icon |
| Warning / review | Semantic warning/review pair | — | Also show text/icon |
| Error toast | Dark ink or semantic error pair | — | Do not rely on color alone |

### Image and content surfaces

- Keep externally sourced creator previews unaltered.
- Use neutral/mint placeholders so colorful thumbnails remain the focal point.
- Use category-specific icons or text labels, not a rainbow of category card backgrounds.
- A missing preview is a neutral empty state, not an error unless the user needs to act.

---

## 6. CSS design tokens

The live source of truth is `assets/styles.css`. Components should use the variables below rather than adding new hard-coded colors.

```css
:root {
  /* Brand */
  --oobega-teal: #087A78;
  --oobega-teal-hover: #076B69;
  --oobega-teal-bright: #16CFC3;
  --oobega-teal-soft: #E3F7F5;
  --oobega-pink: #F23D9C;
  --oobega-pink-strong: #B91F72;
  --oobega-pink-soft: #FCE8F2;
  --oobega-lime: #C6F226;
  --oobega-lime-soft: #F4FADD;

  /* Neutral */
  --oobega-ink: #17243A;
  --oobega-muted: #596B7C;
  --oobega-page: #F2F9F8;
  --oobega-surface: #FFFFFF;
  --oobega-surface-soft: #F7FAFA;
  --oobega-border: #D7E5E3;
  --oobega-border-strong: #768C98;

  /* Semantic */
  --oobega-success: #1D6A4D;
  --oobega-success-soft: #E7F5EC;
  --oobega-warning: #8A5A10;
  --oobega-warning-soft: #FFF3D6;
  --oobega-danger: #B4233A;
  --oobega-danger-soft: #FDECEF;
  --oobega-info: #155F83;
  --oobega-info-soft: #E5F3F8;
}
```

Legacy variables (`--ink`, `--muted`, `--line`, `--paper`, `--panel`, `--navy`, `--blue`, `--blue-deep`, `--blue-soft`, `--plumbob`, `--plumbob-dark`, `--plumbob-soft`, `--peach`, `--red`) may remain temporarily as aliases while the stylesheet is migrated. Do not introduce new dependencies on those legacy names.

---

## 7. Other visual foundations

These foundations keep the interface coherent while color evolves.

### Typography

- Main UI family: `Nunito`, with system rounded sans-serif fallbacks.
- Display headings may use the existing `Trebuchet MS` / system rounded stack.
- Use strong, compact headings and comfortable body copy; avoid using uppercase tracking for long text.
- Metadata may be smaller, but never sacrifice legibility for density.

### Shape

- Small controls: 8–11px radius.
- Cards and inner panels: 14–16px radius.
- Large dialogs and feature panels: 18–20px radius.
- Chips and status pills: fully rounded.

### Space

Use a 4px base rhythm: 4, 8, 12, 16, 24, 32, 40px. Keep dense catalogue metadata grouped, but preserve comfortable separation between major sections.

### Elevation

Prefer one soft shadow and a clear surface boundary. Do not stack multiple glowing shadows. Hover states should be subtle and should not make cards jump or resize.

### Motion

Use short, restrained transitions (roughly 120–180ms) for hover, focus and selected states. Respect `prefers-reduced-motion`.

---

## 8. Brand expression without visual noise

Oobega should feel playful because of its own shapes, wording, iconography and controlled color contrasts—not because every surface is decorated.

- Keep the turquoise/pink gradient primarily in the logo or a single hero moment.
- Use the lime Plumbob accent sparingly.
- Avoid repeated sparkles, random blobs, glowing pills, excessive glass blur and gradients on every control.
- Preserve generous whitespace and let creator artwork supply much of the visual variety.
- Prefer one memorable signature detail over a collection of generic decorative effects.

---

## 9. Change checklist

Before adding or changing a color:

- [ ] Does this color have a named semantic role?
- [ ] Is there already a token for this job?
- [ ] Does normal text meet 4.5:1, or large text 3:1?
- [ ] Do meaningful controls and graphical states meet 3:1 against adjacent colors?
- [ ] Is state also communicated through text, icon, shape or position?
- [ ] Does the change preserve the hierarchy: teal for primary, pink for selective expression, lime for sparks?
- [ ] Has the component been checked in default, hover, active, focus, disabled and error/success states as relevant?
- [ ] Does it still work with creator images, narrow screens and reduced motion?

---

## 10. Research references

1. **Jonauskaite, D. & Mohr, C. (2025).** “Do we feel colours? A systematic review of 128 years of psychological research linking colours and emotions.” *Psychonomic Bulletin & Review*, 32, 1457–1486.  
   https://doi.org/10.3758/s13423-024-02615-z

2. **Palmer, S. E. & Schloss, K. B. (2010).** “An ecological valence theory of human color preference.” *PNAS*.  
   https://pmc.ncbi.nlm.nih.gov/articles/PMC2889342/

3. **Westerman, S. J. et al. (2012).** “Ecommerce interface colour and consumer decision making: Two routes of influence.” *Color Research & Application*.  
   https://doi.org/10.1002/col.20690

4. **Deng, X., Hui, S. K. & Hutchinson, J. W. (2010).** “Consumer preferences for color combinations: An empirical analysis of similarity-based color relationships.” *Journal of Consumer Psychology*, 20(4), 476–484.  
   https://doi.org/10.1016/j.jcps.2010.07.005

5. **Analyzing and predicting colour preference of colour palettes (2023).** Psychophysical palette-preference experiments.  
   https://pmc.ncbi.nlm.nih.gov/articles/PMC10011186/

6. **W3C.** *Web Content Accessibility Guidelines (WCAG) 2.2* — contrast, non-text contrast and use of color.  
   https://www.w3.org/TR/WCAG22/  
   https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum  
   https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast  
   https://www.w3.org/WAI/WCAG22/Understanding/use-of-color

7. **Material Design 3.** Color roles and semantic color mapping.  
   https://m3.material.io/styles/color/roles

8. **Shopify Polaris.** Color roles, variants and accessibility principles.  
   https://polaris.shopify.com/design/colors

---

*This is a product-specific design decision informed by research and accessibility standards, not a universal recipe for persuasion. Validate future changes with real Oobega users where possible.*
