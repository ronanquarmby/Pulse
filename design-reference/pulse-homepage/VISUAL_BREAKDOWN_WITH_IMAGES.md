# PULSE Homepage: component-by-component visual reconstruction

**Approval reference:** `references/01_ACTUAL_HOMEPAGE_ONLY.png` — a 1637 × 588 crop of the *top* of the approved 1637 × 961 design composite. Preserve the geometry and text. Replace pink/purple accents with the approved light-blue tokens in `README_START_HERE.md`.

## 0. Public homepage — entire upper design

![Homepage only](references/01_ACTUAL_HOMEPAGE_ONLY.png)

- This is the only design that belongs on the public homepage. No sections below, and no generic dashboard hero.
- The lower dashboard mockups in the original composite are *separate logged-in screens*, not sections to scroll to.

## 1. Header and navigation

![Header](references/02_HEADER_MENU_AND_LOGO.png)

- Left edge: pale pill hamburger attached to black PULSE-logo pill; waveform should be blue instead of pink.
- Middle: compact nav items Home (pale blue active pill), Create chevron, Schedule, Analytics, Settings. Right: black rounded Start Free Trial and Login with icon.
- Keep this arrangement; do not change to a generic SaaS navbar.

## 2. Irregular hero media — highest-priority correction

![Hero source](references/04_MEDIA_SHAPE_DETAIL.png)

![Hero vector anatomy](technical/HERO_CUTOUT_EXPLAINED.png)

- Media spans most of the available space and has **two concave voids** at the bottom: a sculpted left inset and a rounded/stepped right inset.
- A normal rectangular `<img>` or simple `border-radius` cannot reproduce it. Use `technical/HERO_CUTOUT_PATH.svg` or the SVG clipping example in `technical/HeroCutoutReference.tsx`.
- The image is one media layer. Floating cards, text and playback buttons are separate elements positioned over/in the cutouts, not a flattened screenshot.

## 3. Lower-left headline card

![Left headline card](references/05_LEFT_FLOATING_HEADLINE_CARD.png)

- The white card *interlocks* with the left media void and has a sculpted stepped top edge, not a plain box.
- Two lines: small `YOUR FACEBOOK CONTENT HUB`, large `CREATE. SCHEDULE. GROW.`; keep CREATE dark and switch accent words to blue.
- The typography is bolder than normal body text and the card overlaps the lower-left edge.

## 4. Lower-right feature card

![Right feature card](references/06_RIGHT_FLOATING_INFO_CARD.png)

- This separate white rounded card fits the media's right notch and extends rightwards beneath the thumbnails.
- Keep heading `ORIGINAL CONTENT IN MINUTES`, description and circular sparkle icon (switch pink to light blue).
- The card is NOT part of the right-hand marketing copy column.

## 5. Thumbnail rail

![Thumbnail rail](references/07_THUMBNAIL_RAIL.png)

- Three vertical, narrow, consistently rounded media thumbnails immediately to the right of the main media.
- Selected item gets a thin light-blue stroke; click changes hero media selection.
- Do not place the rail at the far right of the page, above the hero, or in a generic carousel row.

## 6. Playback and left-side dots

![Media controls](references/09_PLAYBACK_CONTROLS_AND_SIDE_DOTS.png)

- Large central play button, smaller dark circular backward-5s and forward-5s controls.
- Three small vertical black dots sit *outside* the left of the media; the top active dot is blue.
- The controls are actual buttons, not text/icons baked into the media image.

## 7. Right marketing copy, checklist and CTA

![Right info](references/08_RIGHT_PRODUCT_INFORMATION_COLUMN.png)

- Blue waveform + widely spaced PULSE, bold two-line title, short supporting paragraph, 4 left-icon/right-check benefit rows, long rounded gradient CTA, and tiny helper line.
- Preserve compact width and spacing; do not wrap it into a big bordered card or stretch it to the full page.
- The new blue palette replaces pink/purple only.

## 8. Entire image-and-card relationship

![Hero whole](references/03_ALL_HERO_MEDIA_AND_NOTCHES.png)

- Use this overlap screenshot to align the hero shape, floating cards, thumbnails, small bottom indicators and controls *as one system*.
- Inspect negative space first, then fine-tune each overlay's scale and z-index.

## 9. Dashboard examples — NOT part of homepage

![Dashboard strip](references/10_BOTTOM_DASHBOARD_EXAMPLES_STYLE_ONLY.png)

- The five thumbnails are separate app-route *style direction*, not a row to reproduce under Home.
- Dark sidebar, small card radii, compact metrics, and soft blue highlights must carry over after homepage approval.

## 10. Components strip — NOT part of homepage

![Component strip](references/11_DESIGN_COMPONENTS_STYLE_ONLY.png)

- Buttons, chips, inputs, select, icon style and status states should be unified through shared tokens.
- Do not add a demo design-system strip to the production homepage.

## Visual acceptance checklist

- [ ] Desktop screenshot at 1637 × 588 shows irregular media cutout, not a rectangle.
- [ ] Main media fills the left/centre, not a little square.
- [ ] Header and thumbnails closely match the reference, with correct placement.
- [ ] Left sculpted headline and right feature card clearly sit in negative spaces.
- [ ] Right panel is located to the right of the thumbnails, not below the media.
- [ ] Light-blue tokens replaced all previous active pink/purple accents.
- [ ] No app dashboard panels below the homepage.
- [ ] All real controls work, with legitimate fallback for missing video.
- [ ] No unwanted desktop page scroll; mobile fallbacks remain usable.
- [ ] No changes to Meta live publish, database migrations, paid API or Stripe settings.
