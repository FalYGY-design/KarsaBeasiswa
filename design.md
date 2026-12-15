# Design System Specification (`design.md`)

> Generated directly from measured visual/DOM evidence (`antislop-pixel`). Unmeasured values are omitted rather than guessed.

## 1. Source & Canvas
- **Mode:** Link capture
- **Source:** `https://andreas.vision/?ref=lapaninja`
- **Viewport:** 1520x848 CSS px @ dsf 1.25 (full 1520x848 CSS px)

## 2. CSS Tokens (`:root`)
Ready-to-use custom properties derived strictly from the measured evidence below (unmeasured categories are omitted):

```css
:root {
  --color-bg: #f8f8f8;
  --color-surface-1: #9b9b9b;
  --color-surface-2: #ffffff;
  --color-surface-3: rgba(0, 0, 0, 0.05);
  --color-surface-4: color(srgb 0.09 0.09 0.09);
  --color-surface-5: color(srgb 0.14 0.14 0.14);
  --color-text: #000000;
  --color-text-2: #646464;
  --color-text-3: #9b9b9b;
  --color-text-4: color(srgb 0.64 0.64 0.64);
  --color-border: #44cc88;
  --color-border-2: rgba(0, 0, 0, 0.03);
  --color-border-3: color(srgb 0.376667 0.83 0.603333);
  --color-accent: #00aaff;
  --font-body: "Geist Variable", -apple-system, system-ui, sans-serif;
  --font-display: "TRJN DaVinci", "Newsreader Variable", Georgia, serif;
  --font-mono: -apple-system, BlinkMacSystemFont, "Inter Variable", Inter, system-ui, sans-serif;
  --text-h1: 132px;
  --text-h2: 32px;
  --text-body: 14px;
  --leading-body: 21px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 16px;
  --radius-pill: 999px;
  --space-gap-1: 2px;
  --space-gap-2: 2.05px;
  --space-gap-3: 2.46px;
  --space-gap-4: 4px;
  --space-gap-5: 5px;
  --shadow-1: rgba(0, 0, 0, 0.03) 0px 0px 0px 1px;
  --shadow-2: rgba(0, 0, 0, 0.05) 0px 0px 0px 0.5px;
  --shadow-3: rgba(0, 0, 0, 0.03) 0px 1px 0px 0px inset;
}
```

## 3. Color Palette (Measured)
| Token / Hex | Role / Occurrence | Value |
|---|---|---|
| Surface / Fill | observed (25) | `#9b9b9b` |
| Surface / Fill | observed (23) | `#ffffff` |
| Surface / Fill | observed (17) | `rgba(0, 0, 0, 0.05)` |
| Surface / Fill | observed (16) | `color(srgb 0.09 0.09 0.09)` |
| Surface / Fill | observed (15) | `color(srgb 0.14 0.14 0.14)` |
| Surface / Fill | observed (12) | `#f8f8f8` |
| Surface / Fill | observed (7) | `#000000` |
| Surface / Fill | observed (5) | `#44cc88` |
| Surface / Fill | observed (4) | `rgba(0, 0, 0, 0.03)` |
| Surface / Fill | observed (3) | `color(srgb 0.266667 0.8 0.533333 / 0.14)` |
| Surface / Fill | observed (2) | `color(srgb 0.912 0.976 0.944)` |
| Surface / Fill | observed (1) | `#00aaff` |
| Ink / Text | observed (65) | `#000000` |
| Ink / Text | observed (62) | `#646464` |
| Ink / Text | observed (55) | `#9b9b9b` |
| Ink / Text | observed (31) | `color(srgb 0.64 0.64 0.64)` |
| Ink / Text | observed (29) | `#ffffff` |
| Ink / Text | observed (25) | `color(srgb 0.96 0.96 0.96)` |
| Ink / Text | observed (4) | `color(srgb 0.42 0.42 0.42)` |
| Ink / Text | observed (3) | `color(srgb 0 0 0 / 0.52)` |
| Border | observed (17) | `#44cc88` |
| Border | observed (10) | `rgba(0, 0, 0, 0.03)` |
| Border | observed (1) | `color(srgb 0.376667 0.83 0.603333)` |
| Border | observed (1) | `#ff4433` |

## 4. Typography
**Loaded / Detected Fonts:** `TRJN DaVinci (400 italic)`, `Inter Variable (100 900 normal)`, `Geist Variable (100 900 normal)`

| Element | Font Size | Weight | Line Height | Letter Spacing | Count |
|---|---|---|---|---|---|
| `<span>` | `4.1px` | `400` | `5.74px` | `normal` | 49 |
| `<span>` | `3.28px` | `400` | `4.592px` | `normal` | 35 |
| `<span>` | `3.69px` | `400` | `5.166px` | `normal` | 35 |
| `<span>` | `132px` | `400` | `147.84px` | `-5.28px` | 10 |
| `<span>` | `12px` | `500` | `21px` | `normal` | 9 |
| `<span>` | `12px` | `400` | `16.2px` | `normal` | 9 |
| `<span>` | `13px` | `400` | `18.2px` | `normal` | 8 |
| `<span>` | `12px` | `500` | `16.2px` | `normal` | 8 |
| `<span>` | `16px` | `600` | `21.6px` | `normal` | 7 |
| `<b>` | `4.51px` | `500` | `6.314px` | `normal` | 5 |
| `<dt>` | `12px` | `500` | `16.2px` | `normal` | 5 |
| `<small>` | `12px` | `500` | `12px` | `normal` | 5 |
| `<small>` | `13.2px` | `500` | `13.2px` | `normal` | 5 |
| `<text>` | `10px` | `600` | `13.5px` | `normal` | 5 |

## 5. Layout, Radii, Elevation & Rhythm
- **Border Radii:** `10px` (64x), `8px` (39x), `999px` (39x), `16px` (35x), `4px` (16x), `9999px` (10x), `50%` (4x), `28px` (3x)
- **Flex/Grid Gaps:** `6px` (41x), `0px 2.87px` (35x), `8px` (22x), `2.05px` (20x), `4px` (16x), `2px` (12x), `5px` (10x), `2.46px` (5x)
- **Box Shadows:**
  - (26x) `rgba(0, 0, 0, 0.03) 0px 0px 0px 1px`
  - (7x) `rgba(0, 0, 0, 0.05) 0px 0px 0px 0.5px`
  - (1x) `rgba(0, 0, 0, 0.03) 0px 1px 0px 0px inset`
  - (1x) `color(srgb 0 0 0 / 0.08) 0px 0px 0px 0.5px, color(srgb 0 0 0 / 0.1) 0px 1px 1px -1px, color(srgb 0 0 0 / 0.05) 0px 1px 2px 0px`
  - (1x) `color(srgb 1 1 1 / 0.06) 1px -1.2px 2.3px 0px inset`

## 6. Capture Limits
- The live capture measured a 1520x848 CSS-pixel page and produced one full-page screenshot.
- No linked stylesheets were captured. The listed values come from computed styles on the rendered DOM, not a published token stylesheet.
- The frequency tables include nested interface elements and sub-pixel values. They are evidence of observed styles, not a spacing scale or a recommendation to reuse every value.
- No interaction states or motion timings were captured. No claims about those states are inferred here.

## 7. Adaptation for KarsaBeasiswa
These are implementation decisions for KarsaBeasiswa, not measurements from the reference:

| Area | Adaptation |
|---|---|
| Surface and text | Keep the white canvas and near-black typography. |
| Brand color | Keep KarsaBeasiswa blue `#2b4c9b`; do not replace the product palette with the reference's cyan `#00aaff`. |
| Display type | Use an italic system serif for the landing headline. Do not reuse the reference's detected `TRJN DaVinci` font. Keep Inter for readable interface text. |
| Signature motif | Recast the reference's blue checker fragments in KarsaBeasiswa blue, framing a real scholarship preview. Use CSS only; no external image asset is needed. |
| Closing section | Keep the checker as a small echo of the brand motif so the account action, not the pattern, stays primary. |
| Product content | Use the existing, clearly labelled simulated scholarship data. Keep the disclaimer visible and link to the working demo catalog. |
| Structure | Keep KarsaBeasiswa navigation, account flows, privacy page, and actual product features. Do not copy the portfolio navigation, content, logo, or layout. |
| Interaction | Keep motion to hover, active, and keyboard focus states. No scroll-linked effects or continuous animation. |

**Design read:** software landing page for students preparing scholarship applications, in an editorial visual language. **ENERGY 2 / RHYTHM 2 / MOTION 1.**
