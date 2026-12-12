# PULSE — Homepage Visual Repair Kit

This kit is a **pixel-faithful breakdown** of the user-approved PULSE reference (`PULSE Facebook Content Hub Mockup.webp`, 1637 × 961). It is not a fresh design concept. The images in `/references` are original screenshot crops; the technical silhouette is an **approximate traced vector** based on that visual.

## Important: what is the public homepage?

The reference is a **composite**. Only the **top 588 pixels** represent the actual public homepage. The row of five dashboards at the bottom are separate product-screen examples, and the bottom horizontal strip is a design-system example. Never render either underneath the public homepage.

## Contents

- `VISUAL_BREAKDOWN_WITH_IMAGES.md` — **start here for each cropped image alongside an explanation**

- `references/01_ACTUAL_HOMEPAGE_ONLY.png` — isolated homepage (primary reference)
- `references/12_NUMBERED_HOMEPAGE_MAP.png` — section-by-section legend
- `references/02_HEADER_MENU_AND_LOGO.png` — full navigation
- `references/03_ALL_HERO_MEDIA_AND_NOTCHES.png` — media stage with cards and thumbnails
- `references/04_MEDIA_SHAPE_DETAIL.png` — actual irregular media boundary
- `references/05_LEFT_FLOATING_HEADLINE_CARD.png` — lower-left statement insert
- `references/06_RIGHT_FLOATING_INFO_CARD.png` — lower-right info insert
- `references/07_THUMBNAIL_RAIL.png` — right-hand 3-thumbnail media selector
- `references/08_RIGHT_PRODUCT_INFORMATION_COLUMN.png` — entire right marketing content
- `references/09_PLAYBACK_CONTROLS_AND_SIDE_DOTS.png` — play/seek controls and left indicators
- `references/10_BOTTOM_DASHBOARD_EXAMPLES_STYLE_ONLY.png` — app design reference, not homepage
- `references/11_DESIGN_COMPONENTS_STYLE_ONLY.png` — visual language reference, not homepage
- `technical/HERO_CUTOUT_EXPLAINED.png` — how the media notches work
- `technical/HERO_CUTOUT_PATH.svg` — scalable shape
- `technical/HeroCutoutReference.tsx` — React SVG clip implementation reference
- `technical/visual_compare.py` — visual overlay/difference checker
- `cursor_prompts/` — sequential, independently testable prompts

## The issue Cursor must fix

The hero media is **NOT** a rectangle with `border-radius`. It has:

1. A **bottom-left negative-space cutout** that leaves room for a layered, sculpted "YOUR FACEBOOK CONTENT HUB / CREATE. SCHEDULE. GROW." headline card.
2. A **bottom-right negative-space cutout** that leaves room for the rounded "ORIGINAL CONTENT IN MINUTES" info card.
3. Play/seek buttons above the image, a separate three-thumbnail selector to its right, and a vertical three-dot selector outside its left edge.

Implement these as independent responsive components. The card shapes are **not** to be baked into the source media; keep them accessible and editable. Use the SVG path as an accurate starting geometry; adjust with screenshots rather than simplifying it to a rectangle.

## Position reference

Reference screenshot (1637 × 961), upper homepage 0..588 only. Approximate desktop coordinates:

| Component | X start | Y start | Width | Height |
| --- | ---: | ---: | ---: | ---: |
| Header row | 57 | 16 | 1539 | 61 |
| Main media stage | 96 | 92 | 982 | 458 |
| Left headline insert | 48 | 454 | 485 | 104 |
| Right feature insert | 930 | 420 | 303 | 140 |
| Three-image rail | 1098 | 98 | 114 | 313 |
| Right product panel | 1277 | 100 | 321 | 455 |
| Left vertical dots | 49 | 273 | 26 | 83 |
| Player buttons | 416 | 254 | 414 | 126 |

These coordinates are approximate due to the source being a raster composite. Use ratios and alignment for responsive layouts. For high-resolution comparison, capture at **1637 × 588**, device scale factor 1. At taller desktop sizes, keep the same component relationships without introducing a stacked landing page.

## Existing colours vs approved new colours

The screenshot contains **pink** accents from the earlier visual direction. The user's current instruction overrides these: preserve shapes/layout exactly, but change accent colours to **light blue** everywhere.

| Token | Hex |
| --- | --- |
| Primary accent | `#70C9F8` |
| Hover/darker accent | `#398FD1` |
| Soft accent | `#DDF4FF` |
| Pale surface | `#EDF8FF` |
| Page background | `#FAFCFE` |
| Ink | `#17191E` |
| Dark sidebar (dashboard) | `#191A21` |
| Base surface | `#FFFFFF` |

Keep the black logo pill, dark video controls, white cards, typography hierarchy and photoreal media style. Retheme the pink details only.

## Recommended Cursor sequence

1. Copy the entire kit into `<repo>/design-reference/pulse-homepage/`.
2. Attach `references/01_ACTUAL_HOMEPAGE_ONLY.png` to the Cursor chat.
3. Paste `cursor_prompts/00_READ_FIRST.md` and have Cursor inspect the reference and existing implementation.
4. Run **only one numbered prompt at a time**, inspect its screenshot and approve the stage before moving on.
5. Start with `01_LAYOUT_SHELL` and `02_HERO_SHAPE` before smaller design details.
6. Finish with `08_VISUAL_QA_AND_LOCK` and commit visual screenshot baselines.

The public landing page remains **one screen with no intentional document scroll** at standard desktop viewports. Allow accessibility fallback for small/zoomed screens rather than clipping crucial controls.

## Production safety

This is **frontend visual work only**. Do not change DB, OAuth, publishing workers, RLS, Stripe, or paid AI settings. Keep live Facebook posting and billable AI disabled until their separately approved release stages.
