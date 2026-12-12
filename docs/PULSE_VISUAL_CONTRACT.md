# PULSE visual contract — homepage audit

**Date:** 7 December 2026.  
**Stage:** visual repair kit stage 00 only. No homepage code was changed.  
**Kit:** `design-reference/pulse-homepage/`.

The approved composite is 1637 × 961. Only the top 588 pixels are the public homepage. The five dashboard panels and the component strip underneath are style references for other routes. They must not be stacked under `/`.

Pink in the reference images is the old accent. The approved accent is light blue `#70C9F8`. Those tokens are already in `packages/ui/src/styles/tokens.css`.

## Reference files

| File | Role |
| --- | --- |
| `design-reference/pulse-homepage/references/01_ACTUAL_HOMEPAGE_ONLY.png` | Homepage, 1637 × 588 |
| `design-reference/pulse-homepage/references/12_NUMBERED_HOMEPAGE_MAP.png` | A navigation, B hero, C headline, D feature card, E thumbnails, F product column, G playback |
| `design-reference/pulse-homepage/references/04_MEDIA_SHAPE_DETAIL.png` | Irregular media edge |
| `design-reference/pulse-homepage/technical/HERO_CUTOUT_EXPLAINED.png` | Left and right notches |
| `design-reference/pulse-homepage/technical/HERO_CUTOUT_PATH.svg` | Shape, `viewBox="0 0 982 458"` |

The kit does not include `technical/HeroCutoutReference.tsx` or `technical/visual_compare.py`. The file supplied beside the kit as `HeroCutoutReference.tsx` is a diagram image, not React source. The SVG path is the geometry to implement later. Use `preserveAspectRatio="none"` only for the clip silhouette. Keep the photograph, controls, and cards as separate elements.

Approximate positions on a 1637 × 588 homepage, from `README_START_HERE.md`:

| Piece | X | Y | Width | Height |
| --- | ---: | ---: | ---: | ---: |
| Header | 57 | 16 | 1539 | 61 |
| Media stage | 96 | 92 | 982 | 458 |
| Headline card | 48 | 454 | 485 | 104 |
| Feature card | 930 | 420 | 303 | 140 |
| Thumbnail rail | 1098 | 98 | 114 | 313 |
| Product column | 1277 | 100 | 321 | 455 |
| Dots | 49 | 273 | 26 | 83 |
| Playback | 416 | 254 | 414 | 126 |

## Where the homepage lives

| Piece | File |
| --- | --- |
| Page | `apps/web/src/app/(public)/page.tsx` renders `HomeScreen` |
| Composition | `apps/web/src/components/home-screen.tsx` |
| Header | `apps/web/src/components/public-header.tsx` |
| Layout and shape | `apps/web/src/app/(public)/public.css` |
| Colour tokens | `packages/ui/src/styles/tokens.css` |
| Photos | `apps/web/public/home/*.jpg` |

`HomeScreen` already has a header, a hero, dots, play and seek buttons, a statement card, a feature card, pills, a thumbnail rail, and a right column. Those pieces can stay. The hero shape and the way the cards sit in it have to change. Dashboard routes do not need to be rebuilt for this repair.

## Current measurement

Captured at 1637 × 588, device scale factor 1, from `next start` on port 3107.

Screenshot: `apps/web/e2e/screenshots/home-audit-1637x588.png`.

| Check | Result |
| --- | --- |
| Document scroll | None. `scrollHeight` 588, `scrollWidth` 1637 |
| Hero box | x 12, y 72, width 1197, height 508 |
| Hero radius | `28px` |
| Hero clip | `none` |
| Hero overflow | `hidden` |

The reference media stage is about x 96, y 92, 982 × 458. The current hero is a wider, taller rounded rectangle.

## Ten mismatches

1. **The hero is a rounded rectangle.** `.home-hero` in `public.css` sets `border-radius: 28px` and `overflow: hidden`. There is no clip path. `home-screen.tsx` fills that box with `next/image`.
2. **Both concave notches are missing.** The SVG reserves a sculpted lower-left void and a lower-right inset. The current photo runs to a continuous rounded bottom edge.
3. **The cards sit on the photo instead of in the voids.** `.home-statement` and `.home-feature-card` are `position: absolute` inside the clipped hero, so the image shows behind them.
4. **The headline card is a plain rounded box.** Its radius is `26px 30px 20px 16px`. The reference card has a stepped top that locks into the left notch. Copy “Create. Schedule. Grow.” is present, with Schedule and Grow in blue.
5. **The feature card is the wrong shape and place.** It is inside the hero, about 230px wide, with the spark on the left. The reference card is wider, crosses under the thumbnails, and puts the spark on the right.
6. **The dots are inside the media.** `.home-dots` is `left: 14px` inside `.home-hero`. The reference places the three dots outside the left edge. Active blue and inactive dark are already correct.
7. **Playback does not match the control drawing.** The reference uses a large play button and two smaller circles with a 5-second rewind glyph. The current buttons are chevrons. Play opens a Preview dialog because there is no video. That honest behavior stays. The drawing is still wrong.
8. **The header menu is a separate square.** `PublicHeader` uses `IconButton` beside the black logo pill. The reference joins a pale rounded menu control to that pill. Center nav, black trial pill, and Log in are already in the right order from 1280px up.
9. **The hero is the wrong size at the comparison viewport.** Measured 1197 × 508 at x 12, y 72. The reference stage is 982 × 458 at about x 96, y 92. The thumbnail column is 92px in CSS. The reference rail is about 114px and starts near x 1098.
10. **Two indicators, not three, sit under the media.** `.home-pills` renders one pill per slide, so there are three. The reference shows two short pills centered under the photo.

## Copy that stays different on purpose

The reference says “Start Free Trial”, “No credit card required”, and “publish automatically”. The live page says “Join beta”, “Invite only • You approve before publish”, and that a person approves a post before it is scheduled or published. Signup is not open, and a person must approve a post. Later visual stages match the shapes and must not replace this copy with the mockup’s trial or autopublish claims.

The hero photographs are original stand-ins in `apps/web/public/home/`. The mockup photograph is not licensed for the product. Later stages clip those stills into the silhouette. They do not paste the design screenshot into the hero.

## Already matching

- Light blue tokens are in use. Active theme files do not contain the retired pink and plum hexes.
- The homepage is one screen at 1637 × 588. No dashboard row is under it.
- Home, Create, Schedule, Analytics, Settings, and Log in go to real routes.
- Thumbnails change the still. The selected thumb uses a blue outline.
- The right column has the waveform, the headline, four feature rows, and a blue gradient button.

## Files a later visual stage will change

- `apps/web/src/app/(public)/public.css` — hero clip, artboard size, card silhouette, dot and control placement.
- `apps/web/src/components/home-screen.tsx` — separate the photo clip from the cards and controls.
- `apps/web/src/components/public-header.tsx` — join the menu control to the logo pill.
- A new hero-clip component may wrap `design-reference/pulse-homepage/technical/HERO_CUTOUT_PATH.svg`.

Do not change database, auth, Meta, Stripe, billable AI, or the safety flags for this repair.

## Acceptance for the repair, not for this audit

- A 1637 × 588 screenshot shows both irregular negative spaces.
- The headline card and the feature card occupy those spaces and remain real HTML.
- Dots sit outside the media. Playback matches the reference drawing without pretending a video exists.
- The right column stays to the right of the thumbnails.
- Desktop does not scroll. Phone layouts keep the menu, the title, and the CTA usable.
- Trial and autopublish claims stay absent.

## How to recapture

Start the existing production build with `next start` on port 3107. Open `/` in Chromium at 1637 × 588 with device scale factor 1. Save `apps/web/e2e/screenshots/home-audit-1637x588.png`.

## Stage 01 layout

Implemented in `apps/web/src/app/(public)/public.css` and `apps/web/src/components/home-screen.tsx`. The hero is still a rounded rectangle. The cutout is Stage 02.

Measured at 1637 × 588 with no document scroll:

| Piece | Measured | Reference |
| --- | --- | --- |
| Hero | x 95, y 92, 983 × 458 | x 96, y 92, 982 × 458 |
| Dots | x 49 | x 49 |
| Thumbnail rail | x 1098, y 98, width 114 | x 1098, y 98, width 114 |
| Product heading | x 1277 | panel x 1277 |
| Headline card | x 46, y 454, 485 × 104 | x 48, y 454, 485 × 104 |
| Feature card | x 931, y 417, 303 × 140 | x 930, y 420, 303 × 140 |

Screenshots: `apps/web/e2e/screenshots/home-layout-1637x588.png` and `apps/web/e2e/screenshots/home-layout-1440x900.png`.

## Next step

Stop. The next visual prompt is `design-reference/pulse-homepage/cursor_prompts/02_HERO_SHAPE.md`. Do not start it in this pass.
